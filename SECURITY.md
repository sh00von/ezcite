# Security

Report vulnerabilities privately to **authryai@gmail.com** (see `/.well-known/security.txt`).

## How the app is protected

| Layer | Where | What it does |
|---|---|---|
| Authentication | `lib/auth/server.ts` (better-auth, Google OAuth) | Signed, httpOnly session cookies. Every API route calls `getUser()` itself; the `/library` redirect in `proxy.ts` is UX only. |
| Authorization | `services/collection.ts`, API routes | Every read/write filters by `userId`, so users can't touch other users' collections or papers (no IDOR). Bulk import always generates server-side IDs. |
| Admin | `isAdminUser()` | Only a signed-in user whose **verified** email equals `ADMIN_EMAIL`. Fails closed when unset. |
| CSRF | `proxy.ts` → `guardApi` | State-changing `/api` requests from another site (`Sec-Fetch-Site` / `Origin`) get 403. Session cookies are also `SameSite=Lax`. |
| Request size | `proxy.ts` | 1 MB body cap on API routes (8 MB for library import); Zod schemas cap every array and string. |
| Rate limits | `lib/rate-limit.ts` (`enforceLimits`) | Atomic Postgres counters per user and per client IP on every API route that writes or spends money. |
| AI cost | `lib/ai/index.ts` | Server-only module; per-user daily quotas reserved atomically (`reserveDailyQuota`), burst limits, and an output-token cap on every call. |
| Abuse caps | `services/collection.ts` | Max 200 collections and 20,000 papers per account. |
| OpenAlex proxy | `app/api/openalex/[...path]/route.ts` | Allow-listed endpoints and query parameters only, `per-page` ≤ 100, upstream timeout, no cross-site use. The API key never reaches the browser. |
| XSS | `proxy.ts` | Nonce-based CSP with `'strict-dynamic'` (no inline scripts without the per-request nonce), `object-src 'none'`, `frame-ancestors 'none'`, `base-uri 'self'`. AI output is rendered with `react-markdown`, which doesn't render raw HTML. |
| Transport & headers | `proxy.ts`, `next.config.ts` | HSTS (2 years, preload), `nosniff`, `X-Frame-Options: DENY`, strict referrer policy, Permissions-Policy, no `X-Powered-By`. |

## Deployment requirements

- **Client IP for rate limits.** `getClientIp` trusts `x-vercel-forwarded-for` / `x-real-ip`, which Vercel's edge overwrites so clients can't forge them. If you self-host, put the app behind a proxy that **overwrites** `X-Real-IP` (or `X-Forwarded-For`); otherwise per-IP limits can be bypassed. Per-user limits still apply.
- **Required secrets:** `BETTER_AUTH_SECRET` (≥ 32 random characters), `BETTER_AUTH_URL`, `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET`, `DATABASE_URL`, `ADMIN_EMAIL`, plus `GEMINI_API_KEY` or the Azure OpenAI keys. Never prefix secrets with `NEXT_PUBLIC_`.
- **Keep dependencies patched.** Run `bun audit` regularly. `next`, `better-auth` and `zod` are security-critical.

## Rules for new code

- Never add `"use server"` to a module of helpers. Every export becomes a public endpoint. Put server actions in a dedicated file that checks auth and rate limits first, like `lib/ai/actions.ts`.
- Every new API route: check the session, validate input with Zod, scope queries by `userId`, and add `enforceLimits` if it writes data or calls a paid API.
- Inline `<script>` tags need the `nonce` from the `x-nonce` request header (see `components/layout/theme-script.tsx`).
