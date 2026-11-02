import { type NextRequest, NextResponse } from "next/server";
import { enforceLimits, getClientIp, HOUR, MINUTE } from "@/lib/rate-limit";

const BASE = "https://api.openalex.org";
const EMAIL = "hello@ezcite.app";
// Server-only credential — NOT exposed to the browser.
const API_KEY = process.env.OPENALEX_API_KEY;

export const dynamic = "force-dynamic";

/**
 * Only the endpoints the app actually uses. Anything else is refused so the
 * route can't be used as a general-purpose proxy on our API key.
 *   /works, /works/W123, /authors/A123, /autocomplete/works, /concepts
 */
const ALLOWED_PATHS: RegExp[] = [
  /^works$/,
  /^works\/W\d{1,15}$/i,
  /^authors\/A\d{1,15}$/i,
  /^autocomplete\/works$/,
  /^concepts$/,
];

/** Query parameters the app sends; everything else (incl. api_key) is dropped. */
const ALLOWED_PARAMS = new Set([
  "search",
  "filter",
  "sort",
  "page",
  "per-page",
  "select",
  "group_by",
  "q",
]);

const MAX_QUERY_LENGTH = 2_000;
const MAX_PER_PAGE = 100;
const MAX_PAGE = 500;
const UPSTREAM_TIMEOUT_MS = 10_000;
const MAX_RESPONSE_BYTES = 5 * 1024 * 1024;

function bad(status: number, error: string) {
  return NextResponse.json({ error }, { status });
}

/**
 * Thin, allow-listed proxy to the OpenAlex API. The client calls
 * `/api/openalex/<path>?<query>`; this route validates the request, injects the
 * API key server-side (never exposed to the browser), and forwards it.
 */
export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ path: string[] }> },
) {
  const ip = getClientIp(req);
  const limited = await enforceLimits([
    {
      key: `openalex_${ip}`,
      limit: 120,
      windowMs: MINUTE,
      message: "Too many academic requests. Please slow down.",
    },
    {
      key: `openalex_h_${ip}`,
      limit: 2_000,
      windowMs: HOUR,
      message: "Hourly search limit reached. Try again later.",
    },
  ]);
  if (limited) return limited;

  const { path } = await params;
  const joined = path.join("/");
  if (!ALLOWED_PATHS.some((re) => re.test(joined)))
    return bad(404, "Unsupported endpoint.");

  const incoming = req.nextUrl.searchParams;
  if (req.nextUrl.search.length > MAX_QUERY_LENGTH)
    return bad(414, "Query too long.");

  const search = new URLSearchParams();
  for (const [key, value] of incoming) {
    if (!ALLOWED_PARAMS.has(key) || search.has(key)) continue;
    search.set(key, value);
  }
  // Cap paging so a single call can't pull huge result sets.
  const perPage = Number(search.get("per-page") ?? 25);
  if (!Number.isInteger(perPage) || perPage < 1 || perPage > MAX_PER_PAGE) {
    return bad(400, `per-page must be between 1 and ${MAX_PER_PAGE}.`);
  }
  const page = Number(search.get("page") ?? 1);
  if (!Number.isInteger(page) || page < 1 || page > MAX_PAGE)
    return bad(400, "Invalid page.");

  if (API_KEY) search.set("api_key", API_KEY);
  else search.set("mailto", EMAIL);

  const target = `${BASE}/${path.map(encodeURIComponent).join("/")}?${search.toString()}`;

  try {
    const res = await fetch(target, {
      headers: { Accept: "application/json" },
      signal: AbortSignal.timeout(UPSTREAM_TIMEOUT_MS),
      redirect: "error",
    });
    const body = await res.text();
    if (body.length > MAX_RESPONSE_BYTES)
      return bad(502, "Upstream response too large.");

    const headers: Record<string, string> = {
      "content-type": "application/json; charset=utf-8",
      "X-Content-Type-Options": "nosniff",
    };
    if (res.ok) {
      // OpenAlex data updates daily, so a short shared cache is safe.
      headers["Cache-Control"] =
        "public, max-age=300, stale-while-revalidate=3600";
    }
    // Don't relay upstream error bodies verbatim (they can echo our query/key).
    if (!res.ok) {
      const status =
        res.status === 404 || res.status === 429 ? res.status : 502;
      return bad(status, "Upstream request failed.");
    }
    return new Response(body, { status: res.status, headers });
  } catch {
    return bad(502, "upstream_unreachable");
  }
}
