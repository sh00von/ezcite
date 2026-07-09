"use server";

import { headers } from "next/headers";
import { GoogleGenAI } from "@google/genai";
import OpenAI from "openai";
import { auth } from "@/lib/better-auth";
import { rateLimit } from "@/lib/rate-limit";
import { trackAIUsage } from "@/lib/ai-usage";

export interface AIGenerateResult {
  text: string;
  inputTokens: number;
  outputTokens: number;
  provider: string;
  model: string;
}

export interface AIGenerateOptions {
  temperature?: number;
  responseFormat?: "text" | "json";
}

const GEMINI_MODEL = process.env["GEMINI_MODEL"] ?? "gemini-2.5-flash";
const AZURE_DEPLOYMENT = process.env["AZURE_OPENAI_DEPLOYMENT"] ?? "gpt-4.1-nano";

async function generateWithGemini(
  prompt: string,
  opts: AIGenerateOptions,
): Promise<AIGenerateResult> {
  const apiKey = process.env["GEMINI_API_KEY"];
  if (!apiKey) throw new Error("GEMINI_API_KEY is not set.");

  const ai = new GoogleGenAI({ apiKey });
  const response = await ai.models.generateContent({
    model: GEMINI_MODEL,
    contents: prompt,
    config: {
      temperature: opts.temperature ?? 0.7,
      ...(opts.responseFormat === "json" ? { responseMimeType: "application/json" } : {}),
    },
  });

  const raw = response as unknown as {
    usageMetadata?: { promptTokenCount?: number; candidatesTokenCount?: number };
  };

  return {
    text: (response.text ?? "").trim(),
    inputTokens: raw.usageMetadata?.promptTokenCount ?? 0,
    outputTokens: raw.usageMetadata?.candidatesTokenCount ?? 0,
    provider: "gemini",
    model: GEMINI_MODEL,
  };
}

async function generateWithAzureOpenAI(
  prompt: string,
  opts: AIGenerateOptions,
): Promise<AIGenerateResult> {
  const apiKey = process.env["AZURE_OPENAI_API_KEY"];
  const endpoint = process.env["AZURE_OPENAI_ENDPOINT"];
  if (!apiKey || !endpoint)
    throw new Error("AZURE_OPENAI_API_KEY and AZURE_OPENAI_ENDPOINT must be set.");

  const client = new OpenAI({ baseURL: endpoint, apiKey });
  const completion = await client.chat.completions.create({
    model: AZURE_DEPLOYMENT,
    messages: [{ role: "user", content: prompt }],
    temperature: opts.temperature ?? 0.7,
    ...(opts.responseFormat === "json" ? { response_format: { type: "json_object" } } : {}),
  });

  return {
    text: (completion.choices[0]?.message?.content ?? "").trim(),
    inputTokens: completion.usage?.prompt_tokens ?? 0,
    outputTokens: completion.usage?.completion_tokens ?? 0,
    provider: "azure",
    model: AZURE_DEPLOYMENT,
  };
}

export async function aiGenerate(
  prompt: string,
  opts: AIGenerateOptions = {},
): Promise<AIGenerateResult> {
  const provider = (process.env["ACTIVE_AI_PROVIDER"] ?? "gemini").toLowerCase();

  if (provider === "azure") {
    return generateWithAzureOpenAI(prompt, opts);
  }
  return generateWithGemini(prompt, opts);
}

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
    const { text, inputTokens, outputTokens, model } = await aiGenerate(buildPrompt(trimmed), { temperature: 0.1 });
    const optimizedQuery = text.replace(/```/g, "").replace(/\n/g, "").trim();
    
    // Log usage
    trackAIUsage(session.user.id, model, inputTokens, outputTokens, "search").catch(console.error);
    
    return { optimizedQuery, explanation: optimizedQuery };
  } catch (error) {
    console.error("AI Expansion Error:", error);
    throw new Error("Failed to optimize query with AI.");
  }
}
