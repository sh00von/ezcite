"use server";

import { headers } from "next/headers";
import { auth } from "@/lib/better-auth";
import { rateLimit } from "@/lib/rate-limit";
import { aiGenerate } from "@/lib/ai-service";

export interface AIQueryResponse {
  optimizedQuery: string;
  explanation: string;
}

const MAX_QUERY_LENGTH = 300;

const buildPrompt = (query: string) =>
  `Convert this natural language academic query into a highly optimized OpenAlex boolean keyword search string.
Return ONLY the raw boolean string. Do not use quotes, markdown, or JSON.
Query: "${query}"`;

export async function expandQuery(query: string): Promise<AIQueryResponse> {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session?.user) {
    throw new Error("You must be signed in to use AI search.");
  }

  const trimmed = query.trim();
  if (!trimmed) throw new Error("Query cannot be empty.");
  if (trimmed.length > MAX_QUERY_LENGTH) {
    throw new Error(`Query too long. Maximum ${MAX_QUERY_LENGTH} characters.`);
  }

  const limitResult = await rateLimit(`ai_expand_${session.user.id}`, 20, 60 * 60 * 1000);
  if (!limitResult.success) {
    throw new Error("AI search limit reached. Try again in an hour.");
  }

  try {
    const { text } = await aiGenerate(buildPrompt(trimmed), { temperature: 0.1 });
    const optimizedQuery = text.replace(/```/g, "").replace(/\n/g, "").trim();
    return { optimizedQuery, explanation: optimizedQuery };
  } catch (error) {
    console.error("AI Expansion Error:", error);
    throw new Error("Failed to optimize query with AI.");
  }
}
