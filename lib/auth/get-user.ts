import { headers } from "next/headers";
import { auth } from "@/lib/auth/server";

export async function getUser() {
  const session = await auth.api.getSession({ headers: await headers() });
  return session?.user ?? null;
}

export type AuthUser = NonNullable<Awaited<ReturnType<typeof getUser>>>;
