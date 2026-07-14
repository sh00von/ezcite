"use server";

import { headers } from "next/headers";
import { auth } from "@/lib/auth/server";
import { rateLimit } from "@/lib/rate-limit";
import { expandQuery } from "@/lib/ai/index";

export type { AIQueryResponse } from "@/lib/ai/index";

export async function expandSearchQuery(query: string) {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session?.user) throw new Error("You must be signed in to use AI search.");

  return expandQuery(query, session.user.id, rateLimit);
}
