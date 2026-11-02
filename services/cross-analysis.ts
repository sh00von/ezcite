import { z } from "zod";
import { db } from "@/lib/db";
import { crossAnalysisCache } from "@/lib/db/schema";
import { aiGenerate, getDailyUsage, reserveDailyQuota, trackAIUsage } from "@/lib/ai/index";
import { eq } from "drizzle-orm";

export const DAILY_LIMIT = 5;
const FEATURE = "cross-analysis";

export const papersSchema = z.object({
  papers: z
    .array(
      z.object({
        title: z.string().max(500, "Title too long."),
        authors: z.string().max(500, "Authors string too long.").optional(),
        year: z.number().optional(),
        abstract: z.string().max(5000, "Abstract too long."),
      }),
    )
    .min(1, "No papers provided.")
    .max(15, "Too many papers for cross-analysis (max 15)."),
});

export type PapersInput = z.infer<typeof papersSchema>["papers"];

async function cacheKeyForUserInput(userId: string, papers: PapersInput): Promise<string> {
  // Cross-analyses can contain private abstracts. Scope every cache entry to the
  // account and the complete normalized input instead of only paper titles.
  const normalized = papers
    .map((paper) => ({
      title: paper.title.trim(),
      authors: paper.authors?.trim() ?? "",
      year: paper.year ?? 0,
      abstract: paper.abstract.trim(),
    }))
    .sort((a, b) => a.title.localeCompare(b.title));
  const buf = await crypto.subtle.digest(
    "SHA-256",
    new TextEncoder().encode(JSON.stringify({ userId, papers: normalized })),
  );
  return Array.from(new Uint8Array(buf))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

export async function getCrossAnalysisUsage(userId: string) {
  const { used } = await getDailyUsage(userId, FEATURE);
  return { used, remaining: DAILY_LIMIT - used, limit: DAILY_LIMIT };
}

export async function runCrossAnalysis(
  userId: string,
  papers: PapersInput,
): Promise<{ markdown: string; cached: boolean } | { error: string }> {
  const cacheKey = await cacheKeyForUserInput(userId, papers);

  const [cached] = await db
    .select()
    .from(crossAnalysisCache)
    .where(eq(crossAnalysisCache.id, cacheKey));

  if (cached) return { markdown: cached.markdown, cached: true };

  const { used } = await getDailyUsage(userId, FEATURE);
  if (used >= DAILY_LIMIT) return { error: "Daily limit reached for cross-analysis." };
  // Atomic reservation: parallel requests can't all pass the check above.
  if (!(await reserveDailyQuota(userId, FEATURE, DAILY_LIMIT)))
    return { error: "Daily limit reached for cross-analysis." };

  const papersContext = papers
    .map(
      (p, i) => `--- Paper ${i + 1} ---
Title: ${p.title}
Authors: ${p.authors ?? "Unknown"}
Year: ${p.year ?? "Unknown"}
Abstract: ${p.abstract}
`,
    )
    .join("\n");

  const prompt = `You are an expert academic researcher. Please synthesize the following ${papers.length} papers into a cohesive comparative literature review.

Identify common themes, contrasting methodologies, and the overarching narrative that connects these studies. Do not just summarize each paper sequentially; weave them together to show how they relate to one another. Use clear headings where appropriate and write in a professional academic tone.

Format the output in clean Markdown. Here are the papers:

${papersContext}`;

  try {
    const result = await aiGenerate(prompt, { maxOutputTokens: 8192 });
    await Promise.all([
      db.insert(crossAnalysisCache).values({ id: cacheKey, markdown: result.text }),
      trackAIUsage(userId, result.provider, result.inputTokens, result.outputTokens, FEATURE),
    ]);
    return { markdown: result.text, cached: false };
  } catch {
    return { error: "Failed to generate cross-analysis." };
  }
}
