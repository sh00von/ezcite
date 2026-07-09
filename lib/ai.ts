"use server";

import { GoogleGenAI } from "@google/genai";
import OpenAI from "openai";
import { headers } from "next/headers";
import { auth } from "@/lib/better-auth";
import { rateLimit } from "@/lib/rate-limit";

export interface AIQueryResponse {
  optimizedQuery: string;
  explanation: string;
}

const MAX_QUERY_LENGTH = 300;

const buildPrompt = (query: string) =>
  `Convert this natural language academic query into a highly optimized OpenAlex boolean keyword search string.
Return ONLY the raw boolean string. Do not use quotes, markdown, or JSON.
Query: "${query}"`;

async function expandWithGemini(query: string): Promise<string> {
  const apiKey = process.env["GEMINI_API_KEY"];
  if (!apiKey) throw new Error("GEMINI_API_KEY is not set.");

  const ai = new GoogleGenAI({ apiKey });
  const response = await ai.models.generateContent({
    model: "gemini-2.5-flash",
    contents: buildPrompt(query),
    config: { temperature: 0.1 },
  });
  return (response.text || "").replace(/```/g, "").replace(/\n/g, "").trim();
}

async function expandWithAzureOpenAI(query: string): Promise<string> {
  const apiKey = process.env["AZURE_OPENAI_API_KEY"];
  const endpoint = process.env["AZURE_OPENAI_ENDPOINT"];
  const deployment = process.env["AZURE_OPENAI_DEPLOYMENT"] ?? "gpt-4.1-nano";

  if (!apiKey || !endpoint) {
    throw new Error("AZURE_OPENAI_API_KEY and AZURE_OPENAI_ENDPOINT must be set.");
  }

  const client = new OpenAI({ baseURL: endpoint, apiKey });
  const completion = await client.chat.completions.create({
    model: deployment,
    messages: [{ role: "user", content: buildPrompt(query) }],
    temperature: 0.1,
  });

  return (completion.choices[0]?.message?.content ?? "")
    .replace(/```/g, "")
    .replace(/\n/g, "")
    .trim();
}

export async function expandQuery(query: string): Promise<AIQueryResponse> {
  // Must be signed in
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session?.user) {
    throw new Error("You must be signed in to use AI search.");
  }

  // Input validation
  const trimmed = query.trim();
  if (!trimmed) throw new Error("Query cannot be empty.");
  if (trimmed.length > MAX_QUERY_LENGTH) {
    throw new Error(`Query too long. Maximum ${MAX_QUERY_LENGTH} characters.`);
  }

  // Per-user rate limit: 20 AI searches per hour
  const limitResult = rateLimit(`ai_expand_${session.user.id}`, 20, 60 * 60 * 1000);
  if (!limitResult.success) {
    throw new Error("AI search limit reached. Try again in an hour.");
  }

  const provider = (process.env["ACTIVE_AI_PROVIDER"] ?? "gemini").toLowerCase();

  try {
    const optimizedQuery =
      provider === "azure"
        ? await expandWithAzureOpenAI(trimmed)
        : await expandWithGemini(trimmed);

    return { optimizedQuery, explanation: "AI optimized Boolean search" };
  } catch (error) {
    console.error("AI Expansion Error:", error);
    throw new Error("Failed to optimize query with AI.");
  }
}
