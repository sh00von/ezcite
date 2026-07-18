import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

const PROTECTED_PATHS = ["/settings", "/library"];

export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // Auth guard — better-auth cookie may be prefixed with __Secure- in production
  const isProtected = PROTECTED_PATHS.some(
    (p) => pathname === p || pathname.startsWith(p + "/"),
  );
  if (isProtected) {
    const hasSession = request.cookies
      .getAll()
      .some((c) => c.name.includes("better-auth"));
    if (!hasSession) {
      const url = request.nextUrl.clone();
      url.pathname = "/";
      url.searchParams.set("signin", "1");
      return NextResponse.redirect(url);
    }
  }

  // Let the request continue to the target page
  const response = NextResponse.next();

  // 1. Content Security Policy (CSP)
  // Restricts loading resources only from 'self' (the app's own origin).
  // Next.js development requires 'unsafe-eval' for Hot Module Replacement (HMR).
  // Style-src allows 'unsafe-inline' to accommodate styled-components / Tailwind dynamic utility styles.
  const scriptSource = process.env.NODE_ENV === "production"
    ? "script-src 'self' 'unsafe-inline'"
    : "script-src 'self' 'unsafe-inline' 'unsafe-eval'";
  const cspHeader = [
    "default-src 'self'",
    scriptSource,
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data: blob:",
    "font-src 'self'",
    "connect-src 'self' https://accounts.google.com https://accounts.googleusercontent.com",
    "frame-src https://accounts.google.com",
    "frame-ancestors 'none'",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
  ].join("; ");

  response.headers.set("Content-Security-Policy", cspHeader);

  // 2. Strict-Transport-Security (HSTS)
  // Forces all connections to the site to use HTTPS for 1 year (only applies in production).
  if (process.env.NODE_ENV === "production") {
    response.headers.set(
      "Strict-Transport-Security",
      "max-age=31536000; includeSubDomains; preload",
    );
  }

  // 3. X-Frame-Options
  // Prevents the site from being embedded in iframes on other domains (prevents clickjacking).
  response.headers.set("X-Frame-Options", "DENY");

  // 4. X-Content-Type-Options
  // Prevents the browser from MIME-sniffing the response content type.
  response.headers.set("X-Content-Type-Options", "nosniff");

  // 5. Referrer-Policy
  // Protects user privacy by only sending the referrer header to same-origin requests,
  // or sending origin-only information when going to cross-origin HTTPS sites.
  response.headers.set("Referrer-Policy", "strict-origin-when-cross-origin");

  // 6. Permissions-Policy
  // Disables access to sensitive browser features (e.g. camera, geolocation) that this app doesn't use.
  const permissionsPolicy = [
    "camera=()",
    "microphone=()",
    "geolocation=()",
    "interest-cohort=()",
  ].join(", ");
  response.headers.set("Permissions-Policy", permissionsPolicy);

  return response;
}

export const config = {
  matcher: [
    /*
     * Run only on page requests — skip:
     * - /api/* (API routes — no CSP headers needed, avoids overhead)
     * - _next/static, _next/image (static assets)
     * - favicon, robots, sitemap, images
     */
    "/((?!api/|_next/static|_next/image|favicon\\.ico|favicon\\.svg|robots\\.txt|sitemap\\.xml|.*\\.(?:png|jpg|jpeg|gif|webp|svg)$).*)",
  ],
};
