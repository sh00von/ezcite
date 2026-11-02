import { db } from "@/lib/db";
import { aiSummaries } from "@/lib/db/schema";
import { aiGenerate, getDailyUsage, reserveDailyQuota, trackAIUsage } from "@/lib/ai/index";
import { eq } from "drizzle-orm";
import { summaryInputSchema } from "@/lib/validation";

export const DAILY_LIMIT = 10;
const FEATURE = "summary";
const UNLIMITED_EMAILS = new Set(
  (process.env.AI_UNLIMITED_EMAILS ?? "")
    .split(",")
    .map((e) => e.trim())
    .filter(Boolean),
);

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

export function validateSummaryInput(
  body: Record<string, unknown>,
): SummaryInput | { error: string } {
  const parsed = summaryInputSchema.safeParse(body);
  if (!parsed.success)
    return {
      error: parsed.error.issues[0]?.message ?? "Invalid summary input.",
    };
  return {
    ...parsed.data,
    title: parsed.data.title.replace(/\0/g, ""),
    abstract: parsed.data.abstract.replace(/\0/g, ""),
    authors: parsed.data.authors.replace(/\0/g, ""),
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

export async function generateSummary(
  userId: string,
  input: SummaryInput,
  userEmail?: string,
): Promise<SummaryResult | { error: string }> {
  if (!UNLIMITED_EMAILS.has(userEmail ?? "")) {
    const { used } = await getDailyUsage(userId, FEATURE);
    const limitMsg = `Daily limit of ${DAILY_LIMIT} AI summaries reached. Try again tomorrow.`;
    if (used >= DAILY_LIMIT) return { error: limitMsg };
    // Atomic reservation: parallel requests can't all pass the check above.
    if (!(await reserveDailyQuota(userId, FEATURE, DAILY_LIMIT))) return { error: limitMsg };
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
    result = await aiGenerate(prompt, {
      temperature: 0.3,
      responseFormat: "json",
      maxOutputTokens: 4096,
    });
  } catch {
    return { error: "AI service error" };
  }

  if (!result.text) return { error: "Empty AI response" };

  let parsed: {
    contribution: string;
    method: string;
    result: string;
    limitation: string;
  };
  try {
    parsed = JSON.parse(result.text);
  } catch {
    return { error: "Invalid AI response format" };
  }

  const fields = ["contribution", "method", "result", "limitation"] as const;
  for (const f of fields) {
    if (typeof parsed[f] !== "string")
      return { error: "Unexpected AI response shape." };
  }

  const [summary] = await db
    .insert(aiSummaries)
    .values({ paperId: summaryCacheKey(userId, input.paperId), ...parsed })
    .returning();

  await trackAIUsage(
    userId,
    result.provider,
    result.inputTokens,
    result.outputTokens,
    FEATURE,
  );

  return { ...summary, paperId: input.paperId };
}

export async function getSummaryUsage(userId: string, userEmail?: string) {
  if (UNLIMITED_EMAILS.has(userEmail ?? "")) {
    return { used: 0, remaining: Infinity, limit: Infinity };
  }
  const { used } = await getDailyUsage(userId, FEATURE);
  return {
    used,
    remaining: Math.max(0, DAILY_LIMIT - used),
    limit: DAILY_LIMIT,
  };
}
