import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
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

/**
 * Admin = a signed-in user whose verified email matches ADMIN_EMAIL.
 * Fails closed when ADMIN_EMAIL is unset.
 */
export function isAdminUser(
  user: { email?: string | null; emailVerified?: boolean | null } | null | undefined,
): boolean {
  const adminEmail = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  if (!adminEmail || !user?.email || user.emailVerified !== true) return false;
  return user.email.trim().toLowerCase() === adminEmail;
}
