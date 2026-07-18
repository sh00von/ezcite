import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { jwtVerify, SignJWT } from "jose";
import { db } from "@/lib/db";
import * as schema from "@/lib/db/schema";

const appUrl = process.env.BETTER_AUTH_URL || process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";

if (process.env.NODE_ENV === "production") {
  if (!process.env.BETTER_AUTH_SECRET || process.env.BETTER_AUTH_SECRET.length < 32) {
    throw new Error("CRITICAL: BETTER_AUTH_SECRET must be set to at least 32 characters in production.");
  }
  if (!process.env.BETTER_AUTH_URL && !process.env.NEXT_PUBLIC_APP_URL) {
    throw new Error("CRITICAL: BETTER_AUTH_URL or NEXT_PUBLIC_APP_URL must be set in production.");
  }
}

// ── Better Auth (user auth) ───────────────────────────────────────────────────

export const auth = betterAuth({
  secret: process.env.BETTER_AUTH_SECRET,
  baseURL: appUrl,
  database: drizzleAdapter(db, {
    provider: "pg",
    schema: {
      user: schema.user,
      session: schema.session,
      account: schema.account,
      verification: schema.verification,
    },
  }),
  socialProviders: {
    google: {
      clientId: process.env.GOOGLE_CLIENT_ID as string,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET as string,
    },
  },
  trustedOrigins: [appUrl],
  session: {
    cookieCache: {
      enabled: true,
      maxAge: 60 * 5,
    },
  },
});

export type Session = typeof auth.$Infer.Session;

// ── Admin JWT (password-protected admin panel) ────────────────────────────────

function getAdminSecretKey() {
  const isProd = process.env.NODE_ENV === "production";
  const adminPassword = process.env.ADMIN_PASSWORD;

  if (isProd) {
    if (!adminPassword || adminPassword === "admin") {
      throw new Error("CRITICAL: ADMIN_PASSWORD must be set in production and cannot be 'admin'.");
    }
  }

  const secret = process.env.JWT_SECRET;
  if (!secret) {
    if (isProd) throw new Error("CRITICAL: JWT_SECRET must be set in production.");
    return new TextEncoder().encode("dev_fallback_jwt_secret_key_at_least_32_characters_long");
  }
  return new TextEncoder().encode(secret);
}

export async function signAdminToken(payload: { authenticated: boolean }) {
  return new SignJWT(payload)
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("24h")
    .sign(getAdminSecretKey());
}

export async function verifyAdminToken(token: string) {
  try {
    const { payload } = await jwtVerify(token, getAdminSecretKey());
    return payload as { authenticated: boolean };
  } catch {
    return null;
  }
}
