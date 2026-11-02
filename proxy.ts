import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";

const PROTECTED_PATHS = ["/library"];
const isProd = process.env.NODE_ENV === "production";

/** Max request body per API route (bytes). Anything larger is rejected early. */
const BODY_LIMITS: { prefix: string; bytes: number }[] = [
  { prefix: "/api/library/migrate", bytes: 8 * 1024 * 1024 },
  { prefix: "/api/", bytes: 1024 * 1024 },
];

const SAFE_METHODS = new Set(["GET", "HEAD", "OPTIONS"]);

function json(status: number, error: string) {
  return NextResponse.json({ error }, { status });
}

/**
 * Is this request coming from our own pages? Browsers always send
 * Sec-Fetch-Site and/or Origin on cross-site requests, so a mismatch here means
 * another website is driving the user's browser (CSRF) or using our endpoints.
 * Requests with neither header come from non-browser clients, which can't ride
 * a victim's cookies and are covered by auth + rate limits instead.
 */
function isCrossSite(request: NextRequest): boolean {
  const site = request.headers.get("sec-fetch-site");
  if (site) return site !== "same-origin" && site !== "none";
  const origin = request.headers.get("origin");
  if (!origin) return false;
  try {
    return new URL(origin).host !== request.nextUrl.host;
  } catch {
    return true;
  }
}

function guardApi(request: NextRequest): NextResponse | null {
  const { pathname } = request.nextUrl;

  // better-auth runs its own origin/CSRF checks for the OAuth flow.
  if (pathname.startsWith("/api/auth/")) return null;

  if (!SAFE_METHODS.has(request.method)) {
    if (isCrossSite(request)) return json(403, "Cross-site request blocked.");

    const length = Number(request.headers.get("content-length") ?? 0);
    const limit =
      BODY_LIMITS.find((l) => pathname.startsWith(l.prefix))?.bytes ?? 0;
    if (length > limit) return json(413, "Request body too large.");
  }

  // The OpenAlex proxy spends our API quota: don't let other sites use it
  // through their visitors' browsers.
  if (pathname.startsWith("/api/openalex/") && isCrossSite(request)) {
    return json(403, "Cross-site request blocked.");
  }

  return null;
}

function buildCsp(nonce: string): string {
  return [
    "default-src 'self'",
    // Nonce + strict-dynamic: only scripts we emitted (and what they load, e.g.
    // Google Sign-In) can run; injected inline scripts can't.
    `script-src 'self' 'nonce-${nonce}' 'strict-dynamic' https://accounts.google.com/gsi/client${isProd ? "" : " 'unsafe-eval'"}`,
    "style-src 'self' 'unsafe-inline' https://accounts.google.com/gsi/style",
    "img-src 'self' data: blob: https://*.googleusercontent.com",
    "font-src 'self' data:",
    `connect-src 'self' https://accounts.google.com/gsi/${isProd ? "" : " ws: wss:"}`,
    "frame-src https://accounts.google.com/gsi/ https://accounts.google.com",
    "frame-ancestors 'none'",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self' https://accounts.google.com",
    ...(isProd ? ["upgrade-insecure-requests"] : []),
  ].join("; ");
}

export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  if (pathname.startsWith("/api/")) {
    return guardApi(request) ?? NextResponse.next();
  }

  // Auth guard — better-auth cookie may be prefixed with __Secure- in production.
  // This is only a UX redirect; every API route checks the session itself.
  const isProtected = PROTECTED_PATHS.some(
    (p) => pathname === p || pathname.startsWith(`${p}/`),
  );
  if (isProtected) {
    const hasSession = request.cookies
      .getAll()
      .some((c) => c.name.includes("better-auth"));
    if (!hasSession) {
      const url = request.nextUrl.clone();
      url.pathname = "/";
      url.search = "";
      url.searchParams.set("signin", "1");
      return NextResponse.redirect(url);
    }
  }

  const nonce = btoa(crypto.randomUUID());
  const csp = buildCsp(nonce);

  // Next.js reads the nonce from the request's CSP header and applies it to the
  // scripts it renders; the layout reads x-nonce for our own inline script.
  const requestHeaders = new Headers(request.headers);
  requestHeaders.set("x-nonce", nonce);
  requestHeaders.set("Content-Security-Policy", csp);

  const response = NextResponse.next({ request: { headers: requestHeaders } });
  response.headers.set("Content-Security-Policy", csp);

  if (isProd) {
    response.headers.set(
      "Strict-Transport-Security",
      "max-age=63072000; includeSubDomains; preload",
    );
  }
  response.headers.set("X-Frame-Options", "DENY");
  response.headers.set("X-Content-Type-Options", "nosniff");
  response.headers.set("Referrer-Policy", "strict-origin-when-cross-origin");
  response.headers.set(
    "Permissions-Policy",
    "camera=(), microphone=(), geolocation=(), payment=(), usb=(), interest-cohort=()",
  );
  return response;
}

export const config = {
  matcher: [
    /*
     * Pages and API routes. Skip static assets (no CSP needed, and keeps them
     * fast): _next/static, _next/image, icons, robots, sitemap, images.
     */
    "/((?!_next/static|_next/image|favicon\\.ico|favicon\\.svg|icon\\.svg|robots\\.txt|sitemap\\.xml|.*\\.(?:png|jpg|jpeg|gif|webp|svg|ico)$).*)",
  ],
};
