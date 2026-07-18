import { db } from "@/lib/db";
import { aiSummaries } from "@/lib/db/schema";
import { aiGenerate, getDailyUsage, trackAIUsage } from "@/lib/ai/index";
import { eq } from "drizzle-orm";

export const DAILY_LIMIT = 10;
const FEATURE = "summary";
const UNLIMITED_EMAILS = new Set(["minar.svn@gmail.com"]);

const MAX_ABSTRACT_LENGTH = 5000;
const MAX_TITLE_LENGTH = 500;

export interface SummaryInput {
  paperId: string;
  title: string;
  abstract: string;
  authors: string;
  year: number;
}

export type SummaryResult = {
  paperId: string;
  contribution: string;
  method: string;
  result: string;
  limitation: string;
  createdAt: Date;
};

export function validateSummaryInput(body: Record<string, unknown>): SummaryInput | { error: string } {
  const { paperId, title, abstract, authors, year } = body;

  if (!paperId || typeof paperId !== "string" || paperId.length > 200)
    return { error: "Invalid paperId." };
  if (!abstract || typeof abstract !== "string")
    return { error: "This paper does not have an abstract available for AI summarization." };
  if (abstract.length > MAX_ABSTRACT_LENGTH)
    return { error: `Abstract too long. Maximum ${MAX_ABSTRACT_LENGTH} characters.` };
  if (title && (typeof title !== "string" || title.length > MAX_TITLE_LENGTH))
    return { error: "Title too long." };

  return {
    paperId,
    title: typeof title === "string" ? title.replace(/\0/g, "") : "",
    abstract: abstract.replace(/\0/g, ""),
    authors: typeof authors === "string" ? authors.replace(/\0/g, "").slice(0, 500) : "",
    year: typeof year === "number" ? year : Number(year) || 0,
  };
}

function summaryCacheKey(userId: string, paperId: string) {
  // API callers can provide their own abstract, so a global paper-only cache can
  // expose one user's generated content to another user.
  return `${userId}:${paperId}`;
}

export async function getCachedSummary(userId: string, paperId: string) {
  const [row] = await db
    .select()
    .from(aiSummaries)
    .where(eq(aiSummaries.paperId, summaryCacheKey(userId, paperId)));
  return row ? { ...row, paperId } : null;
}

export async function generateSummary(userId: string, input: SummaryInput, userEmail?: string): Promise<SummaryResult | { error: string }> {
  if (!UNLIMITED_EMAILS.has(userEmail ?? "")) {
    const { used } = await getDailyUsage(userId, FEATURE);
    if (used >= DAILY_LIMIT) {
      return { error: `Daily limit of ${DAILY_LIMIT} AI summaries reached. Try again tomorrow.` };
    }
  }

  const prompt = `You are a research assistant helping with literature reviews. Analyze this academic paper and provide a structured breakdown.

Title: ${input.title}
Authors: ${input.authors}
Year: ${input.year}
Abstract: ${input.abstract}

Respond with ONLY a valid JSON object in this exact format:
{
  "contribution": "What is new or novel about this paper? (1-2 sentences)",
  "method": "How did they do it? What approach or methodology was used? (1-2 sentences)",
  "result": "What were the key findings or results? (1-2 sentences)",
  "limitation": "What are the main limitations or gaps? (1-2 sentences)"
}`;

  let result: Awaited<ReturnType<typeof aiGenerate>>;
  try {
    result = await aiGenerate(prompt, { temperature: 0.3, responseFormat: "json" });
  } catch {
    return { error: "AI service error" };
  }

  if (!result.text) return { error: "Empty AI response" };

  let parsed: { contribution: string; method: string; result: string; limitation: string };
  try {
    parsed = JSON.parse(result.text);
  } catch {
    return { error: "Invalid AI response format" };
  }

  const fields = ["contribution", "method", "result", "limitation"] as const;
  for (const f of fields) {
    if (typeof parsed[f] !== "string") return { error: "Unexpected AI response shape." };
  }

  const [summary] = await db
    .insert(aiSummaries)
    .values({ paperId: summaryCacheKey(userId, input.paperId), ...parsed })
    .returning();

  await trackAIUsage(userId, result.provider, result.inputTokens, result.outputTokens, FEATURE);

  return { ...summary, paperId: input.paperId };
}

export async function getSummaryUsage(userId: string, userEmail?: string) {
  if (UNLIMITED_EMAILS.has(userEmail ?? "")) {
    return { used: 0, remaining: Infinity, limit: Infinity };
  }
  const { used } = await getDailyUsage(userId, FEATURE);
  return { used, remaining: Math.max(0, DAILY_LIMIT - used), limit: DAILY_LIMIT };
}
