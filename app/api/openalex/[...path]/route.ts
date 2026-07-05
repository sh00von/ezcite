import type { NextRequest } from "next/server";

const BASE = "https://api.openalex.org";
const EMAIL = "hello@ezcite.app";
// Server-only credential — NOT exposed to the browser.
const API_KEY = process.env.OPENALEX_API_KEY;

export const dynamic = "force-dynamic";

/**
 * Thin proxy to the OpenAlex API. The client calls `/api/openalex/<path>?<query>`
 * and this route forwards to OpenAlex, injecting the API key server-side so it
 * never reaches the browser, request URLs, or Referer/access logs.
 */
export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ path: string[] }> },
) {
  const { path } = await params;
  const search = new URLSearchParams(req.nextUrl.search);

  if (API_KEY) search.set("api_key", API_KEY);
  else search.set("mailto", EMAIL);

  const target = `${BASE}/${path.map(encodeURIComponent).join("/")}?${search.toString()}`;

  try {
    const res = await fetch(target, {
      headers: { Accept: "application/json" },
    });
    const body = await res.text();
    return new Response(body, {
      status: res.status,
      headers: {
        "content-type": res.headers.get("content-type") ?? "application/json",
      },
    });
  } catch {
    return new Response(JSON.stringify({ error: "upstream_unreachable" }), {
      status: 502,
      headers: { "content-type": "application/json" },
    });
  }
}
