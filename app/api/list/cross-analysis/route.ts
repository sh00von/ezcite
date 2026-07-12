import { auth } from "@/lib/better-auth";
import { db } from "@/lib/db";
import { crossAnalysisCache } from "@/lib/db/schema";
import { eq } from "drizzle-orm";
import { rateLimit, getClientIp } from "@/lib/rate-limit";
import { headers } from "next/headers";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { aiGenerate } from "@/lib/ai";
import { trackAIUsage, getDailyUsage } from "@/lib/ai-usage";

async function hashPaperIds(ids: string[]): Promise<string> {
  const sorted = [...ids].sort().join("|");
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(sorted));
  return Array.from(new Uint8Array(buf)).map((b) => b.toString(16).padStart(2, "0")).join("");
}

const DAILY_LIMIT = 5;
const FEATURE = "cross-analysis";

const inputSchema = z.object({
  papers: z
    .array(
      z.object({
        title: z.string().max(500, "Title too long."),
        authors: z.string().max(500, "Authors string too long.").optional(),
        year: z.number().optional(),
        abstract: z.string().max(5000, "Abstract too long."),
      }),
    )
    .max(15, "Too many papers for cross-analysis (max 15)."),
});

async function getUser() {
  const session = await auth.api.getSession({ headers: await headers() });
  return session?.user ?? null;
}

export async function GET() {
  const user = await getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { used } = await getDailyUsage(user.id, FEATURE);
  return NextResponse.json({ used, remaining: DAILY_LIMIT - used, limit: DAILY_LIMIT });
}

export async function POST(req: NextRequest) {
  const user = await getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const ip = getClientIp(req);
  const ipLimit = await rateLimit(`cross_analysis_ip_${ip}`, 15, 60 * 60 * 1000);
  if (!ipLimit.success) {
    return NextResponse.json(
      { error: "Too many requests from your network. Try again later." },
      { status: 429 },
    );
  }

  const burstLimit = await rateLimit(`cross_analysis_burst_${user.id}`, 2, 60 * 1000);
  if (!burstLimit.success) {
    return NextResponse.json(
      { error: "Please wait a minute before generating another synthesis." },
      { status: 429 },
    );
  }

  const body = await req.json().catch(() => ({}));
  const parsed = inputSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.errors[0].message }, { status: 400 });
  }

  const { papers } = parsed.data;
  if (!papers.length) {
    return NextResponse.json({ error: "No papers provided." }, { status: 400 });
  }

  // Cache check — hash the paper titles as stable identity (no IDs in payload)
  const cacheKey = await hashPaperIds(papers.map((p) => p.title));
  const [cached] = await db
    .select()
    .from(crossAnalysisCache)
    .where(eq(crossAnalysisCache.id, cacheKey));

  if (cached) {
    return NextResponse.json({ markdown: cached.markdown, cached: true });
  }

  // Quota check only happens when cache misses (fresh analysis)
  const { used } = await getDailyUsage(user.id, FEATURE);
  if (used >= DAILY_LIMIT) {
    return NextResponse.json({ error: "Daily limit reached for cross-analysis." }, { status: 429 });
  }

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
    const result = await aiGenerate(prompt);
    await Promise.all([
      db.insert(crossAnalysisCache).values({ id: cacheKey, markdown: result.text }),
      trackAIUsage(user.id, result.provider, result.inputTokens, result.outputTokens, FEATURE),
    ]);
    return NextResponse.json({ markdown: result.text, cached: false });
  } catch (error) {
    console.error("Cross-analysis error:", error);
    return NextResponse.json({ error: "Failed to generate cross-analysis." }, { status: 500 });
  }
}
