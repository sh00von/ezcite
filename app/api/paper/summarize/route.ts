import { auth } from "@/lib/better-auth";
import { db } from "@/lib/db";
import { aiSummaries } from "@/lib/db/schema";
import { rateLimit, getClientIp } from "@/lib/rate-limit";
import { eq } from "drizzle-orm";
import { headers } from "next/headers";
import { NextRequest, NextResponse } from "next/server";
import { aiGenerate } from "@/lib/ai";
import { trackAIUsage, getDailyUsage } from "@/lib/ai-usage";

const DAILY_LIMIT = 10;
const MAX_ABSTRACT_LENGTH = 5000;
const MAX_TITLE_LENGTH = 500;
const FEATURE = "summary";

async function getUser() {
  const session = await auth.api.getSession({ headers: await headers() });
  return session?.user ?? null;
}

export async function GET() {
  const user = await getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { used } = await getDailyUsage(user.id, FEATURE);
  return NextResponse.json({ used, remaining: Math.max(0, DAILY_LIMIT - used), limit: DAILY_LIMIT });
}

export async function POST(req: NextRequest) {
  const user = await getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const ip = getClientIp(req);
  const ipLimit = await rateLimit(`summarize_ip_${ip}`, 30, 60 * 60 * 1000);
  if (!ipLimit.success) {
    return NextResponse.json(
      { error: "Too many requests from your network. Try again later." },
      { status: 429 },
    );
  }

  const burstLimit = await rateLimit(`summarize_burst_${user.id}`, 5, 60 * 1000);
  if (!burstLimit.success) {
    return NextResponse.json(
      { error: "Slow down — maximum 5 summaries per minute." },
      { status: 429 },
    );
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
  }

  const { paperId, title, abstract, authors, year } = body as Record<string, unknown>;

  if (!paperId || typeof paperId !== "string" || paperId.length > 200) {
    return NextResponse.json({ error: "Invalid paperId." }, { status: 400 });
  }
  if (!abstract || typeof abstract !== "string") {
    return NextResponse.json({ error: "This paper does not have an abstract available for AI summarization." }, { status: 400 });
  }
  if (abstract.length > MAX_ABSTRACT_LENGTH) {
    return NextResponse.json(
      { error: `Abstract too long. Maximum ${MAX_ABSTRACT_LENGTH} characters.` },
      { status: 400 },
    );
  }
  if (title && (typeof title !== "string" || title.length > MAX_TITLE_LENGTH)) {
    return NextResponse.json({ error: "Title too long." }, { status: 400 });
  }

  const safeTitle = typeof title === "string" ? title.replace(/\0/g, "") : "";
  const safeAbstract = abstract.replace(/\0/g, "");
  const safeAuthors = typeof authors === "string" ? authors.replace(/\0/g, "").slice(0, 500) : "";
  const safeYear = typeof year === "number" ? year : Number(year) || 0;

  const [cached] = await db
    .select()
    .from(aiSummaries)
    .where(eq(aiSummaries.paperId, paperId));

  if (cached) return NextResponse.json(cached);

  const { used } = await getDailyUsage(user.id, FEATURE);
  if (used >= DAILY_LIMIT) {
    return NextResponse.json(
      { error: `Daily limit of ${DAILY_LIMIT} AI summaries reached. Try again tomorrow.` },
      { status: 429 },
    );
  }

  const prompt = `You are a research assistant helping with literature reviews. Analyze this academic paper and provide a structured breakdown.

Title: ${safeTitle}
Authors: ${safeAuthors}
Year: ${safeYear}
Abstract: ${safeAbstract}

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
    return NextResponse.json({ error: "AI service error" }, { status: 502 });
  }

  if (!result.text) {
    return NextResponse.json({ error: "Empty AI response" }, { status: 502 });
  }

  let parsed: { contribution: string; method: string; result: string; limitation: string };
  try {
    parsed = JSON.parse(result.text);
  } catch {
    return NextResponse.json({ error: "Invalid AI response format" }, { status: 502 });
  }

  const fields = ["contribution", "method", "result", "limitation"] as const;
  for (const f of fields) {
    if (typeof parsed[f] !== "string") {
      return NextResponse.json({ error: "Unexpected AI response shape." }, { status: 502 });
    }
  }

  const [summary] = await db
    .insert(aiSummaries)
    .values({ paperId, ...parsed })
    .returning();

  await trackAIUsage(user.id, result.provider, result.inputTokens, result.outputTokens, FEATURE);

  return NextResponse.json(summary, { status: 201 });
}
