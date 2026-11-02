// Server-only: these helpers spend AI credits and must never become client-
// callable server actions (a "use server" directive here would expose them).
import "server-only";
import { DAY, rateLimit } from "@/lib/rate-limit";
import { GoogleGenAI } from "@google/genai";
import OpenAI from "openai";
import { db } from "@/lib/db";
import { aiSummaryUsage } from "@/lib/db/schema";
import { and, eq } from "drizzle-orm";

// ── Generation ────────────────────────────────────────────────────────────────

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
  /** Hard cap on generated tokens, bounding the cost of any single call. */
  maxOutputTokens?: number;
}

// Generous enough for Gemini 2.5 "thinking" tokens, which count toward this cap.
const DEFAULT_MAX_OUTPUT_TOKENS = 4096;

const GEMINI_MODEL = process.env["GEMINI_MODEL"] ?? "gemini-2.5-flash";
const AZURE_DEPLOYMENT = process.env["AZURE_OPENAI_DEPLOYMENT"] ?? "gpt-4.1-nano";

async function generateWithGemini(prompt: string, opts: AIGenerateOptions): Promise<AIGenerateResult> {
  const apiKey = process.env["GEMINI_API_KEY"];
  if (!apiKey) throw new Error("GEMINI_API_KEY is not set.");

  const ai = new GoogleGenAI({ apiKey });
  const response = await ai.models.generateContent({
    model: GEMINI_MODEL,
    contents: prompt,
    config: {
      temperature: opts.temperature ?? 0.7,
      maxOutputTokens: opts.maxOutputTokens ?? DEFAULT_MAX_OUTPUT_TOKENS,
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

async function generateWithAzureOpenAI(prompt: string, opts: AIGenerateOptions): Promise<AIGenerateResult> {
  const apiKey = process.env["AZURE_OPENAI_API_KEY"];
  const endpoint = process.env["AZURE_OPENAI_ENDPOINT"];
  if (!apiKey || !endpoint) throw new Error("AZURE_OPENAI_API_KEY and AZURE_OPENAI_ENDPOINT must be set.");

  const client = new OpenAI({ baseURL: endpoint, apiKey });
  const completion = await client.chat.completions.create({
    model: AZURE_DEPLOYMENT,
    messages: [{ role: "user", content: prompt }],
    temperature: opts.temperature ?? 0.7,
    max_tokens: opts.maxOutputTokens ?? DEFAULT_MAX_OUTPUT_TOKENS,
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

export async function aiGenerate(prompt: string, opts: AIGenerateOptions = {}): Promise<AIGenerateResult> {
  const provider = (process.env["ACTIVE_AI_PROVIDER"] ?? "gemini").toLowerCase();
  return provider === "azure" ? generateWithAzureOpenAI(prompt, opts) : generateWithGemini(prompt, opts);
}

// ── Usage tracking ────────────────────────────────────────────────────────────

export async function trackAIUsage(
  userId: string,
  model: string,
  inputTokens: number,
  outputTokens: number,
  feature = "summary",
): Promise<void> {
  const today = new Date().toISOString().slice(0, 10);

  const [existing] = await db
    .select()
    .from(aiSummaryUsage)
    .where(
      and(
        eq(aiSummaryUsage.userId, userId),
        eq(aiSummaryUsage.date, today),
        eq(aiSummaryUsage.model, model),
        eq(aiSummaryUsage.feature, feature),
      ),
    );

  if (existing) {
    await db
      .update(aiSummaryUsage)
      .set({
        count: existing.count + 1,
        inputTokens: existing.inputTokens + inputTokens,
        outputTokens: existing.outputTokens + outputTokens,
      })
      .where(eq(aiSummaryUsage.id, existing.id));
  } else {
    await db.insert(aiSummaryUsage).values({
      userId,
      date: today,
      model,
      feature,
      count: 1,
      inputTokens,
      outputTokens,
    });
  }
}

export async function getDailyUsage(
  userId: string,
  feature: string,
): Promise<{ used: number; inputTokens: number; outputTokens: number }> {
  const today = new Date().toISOString().slice(0, 10);

  const rows = await db
    .select()
    .from(aiSummaryUsage)
    .where(
      and(
        eq(aiSummaryUsage.userId, userId),
        eq(aiSummaryUsage.date, today),
        eq(aiSummaryUsage.feature, feature),
      ),
    );

  return {
    used: rows.reduce((acc, r) => acc + r.count, 0),
    inputTokens: rows.reduce((acc, r) => acc + r.inputTokens, 0),
    outputTokens: rows.reduce((acc, r) => acc + r.outputTokens, 0),
  };
}

/**
 * Atomically reserve one unit of a per-user daily AI quota (calendar day, UTC).
 * Unlike reading usage then generating, this can't be raced by firing many
 * requests in parallel. Returns false when the quota is exhausted.
 */
export async function reserveDailyQuota(
  userId: string,
  feature: string,
  limit: number,
): Promise<boolean> {
  const today = new Date().toISOString().slice(0, 10);
  const result = await rateLimit(`ai_quota_${feature}_${userId}_${today}`, limit, DAY);
  return result.success;
}

// ── Query expansion ───────────────────────────────────────────────────────────

export interface AIQueryResponse {
  optimizedQuery: string;
  explanation: string;
}

const MAX_QUERY_LENGTH = 300;

export async function expandQuery(
  query: string,
  userId: string,
  rateLimitFn: (key: string, limit: number, durationMs: number) => Promise<{ success: boolean }>,
): Promise<AIQueryResponse> {
  const trimmed = query.trim();
  if (!trimmed) throw new Error("Query cannot be empty.");
  if (trimmed.length > MAX_QUERY_LENGTH) {
    throw new Error(`Query too long. Maximum ${MAX_QUERY_LENGTH} characters.`);
  }

  const limitResult = await rateLimitFn(`ai_expand_${userId}`, 20, 60 * 60 * 1000);
  if (!limitResult.success) throw new Error("AI search limit reached. Try again in an hour.");

  const prompt = `Convert this natural language academic query into a highly optimized OpenAlex boolean keyword search string.
Return ONLY the raw boolean string. Do not use quotes, markdown, or JSON.
Query: "${trimmed}"`;

  const { text, inputTokens, outputTokens, model } = await aiGenerate(prompt, { temperature: 0.1 });
  const optimizedQuery = text.replace(/```/g, "").replace(/\n/g, "").trim();

  trackAIUsage(userId, model, inputTokens, outputTokens, "search").catch(console.error);

  return { optimizedQuery, explanation: optimizedQuery };
}
