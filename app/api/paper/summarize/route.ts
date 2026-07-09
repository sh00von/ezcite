import { auth } from "@/lib/better-auth";
import { db } from "@/lib/db";
import { aiSummaries, aiSummaryUsage } from "@/lib/db/schema";
import { rateLimit, getClientIp } from "@/lib/rate-limit";
import { and, eq } from "drizzle-orm";
import { headers } from "next/headers";
import { NextRequest, NextResponse } from "next/server";

const DAILY_LIMIT = 10;
const MAX_ABSTRACT_LENGTH = 5000;
const MAX_TITLE_LENGTH = 500;

async function getUser() {
  const session = await auth.api.getSession({ headers: await headers() });
  return session?.user ?? null;
}

export async function GET() {
  const user = await getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const today = new Date().toISOString().slice(0, 10);
  const usages = await db
    .select()
    .from(aiSummaryUsage)
    .where(and(eq(aiSummaryUsage.userId, user.id), eq(aiSummaryUsage.date, today)));

  const used = usages.reduce((acc, curr) => acc + curr.count, 0);
  return NextResponse.json({ used, remaining: DAILY_LIMIT - used, limit: DAILY_LIMIT });
}

export async function POST(req: NextRequest) {
  // Auth check
  const user = await getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  // IP rate limit: 30 requests per hour (prevents account cycling)
  const ip = getClientIp(req);
  const ipLimit = rateLimit(`summarize_ip_${ip}`, 30, 60 * 60 * 1000);
  if (!ipLimit.success) {
    return NextResponse.json(
      { error: "Too many requests from your network. Try again later." },
      { status: 429 },
    );
  }

  // Per-user burst limit: 5 per minute (prevents rapid fire)
  const burstLimit = rateLimit(`summarize_burst_${user.id}`, 5, 60 * 1000);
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

  // Input validation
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

  // Sanitize inputs — strip null bytes that can break some AI providers
  const safeTitle = typeof title === "string" ? title.replace(/\0/g, "") : "";
  const safeAbstract = abstract.replace(/\0/g, "");
  const safeAuthors = typeof authors === "string" ? authors.replace(/\0/g, "").slice(0, 500) : "";
  const safeYear = typeof year === "number" ? year : Number(year) || 0;

  // Return cached summary if exists
  const [cached] = await db
    .select()
    .from(aiSummaries)
    .where(eq(aiSummaries.paperId, paperId));

  if (cached) return NextResponse.json(cached);

  // Check daily limit
  const today = new Date().toISOString().slice(0, 10);
  const usages = await db
    .select()
    .from(aiSummaryUsage)
    .where(and(eq(aiSummaryUsage.userId, user.id), eq(aiSummaryUsage.date, today)));

  const totalUsedToday = usages.reduce((acc, curr) => acc + curr.count, 0);

  if (totalUsedToday >= DAILY_LIMIT) {
    return NextResponse.json(
      { error: `Daily limit of ${DAILY_LIMIT} AI summaries reached. Try again tomorrow.` },
      { status: 429 },
    );
  }

  // Call Gemini
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return NextResponse.json({ error: "AI service not configured" }, { status: 503 });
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

  const geminiRes = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${apiKey}`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig: { responseMimeType: "application/json" },
      }),
    },
  );

  if (!geminiRes.ok) {
    return NextResponse.json({ error: "AI service error" }, { status: 502 });
  }

  const geminiData = await geminiRes.json();
  const text = geminiData?.candidates?.[0]?.content?.parts?.[0]?.text;
  const promptTokens = geminiData?.usageMetadata?.promptTokenCount || 0;
  const completionTokens = geminiData?.usageMetadata?.candidatesTokenCount || 0;

  if (!text) {
    return NextResponse.json({ error: "Empty AI response" }, { status: 502 });
  }

  let parsed: { contribution: string; method: string; result: string; limitation: string };
  try {
    parsed = JSON.parse(text);
  } catch {
    return NextResponse.json({ error: "Invalid AI response format" }, { status: 502 });
  }

  // Validate parsed fields
  const fields = ["contribution", "method", "result", "limitation"] as const;
  for (const f of fields) {
    if (typeof parsed[f] !== "string") {
      return NextResponse.json({ error: "Unexpected AI response shape." }, { status: 502 });
    }
  }

  // Save to DB
  const [summary] = await db
    .insert(aiSummaries)
    .values({ paperId, ...parsed })
    .returning();

  // Update daily usage counter
  const modelName = "gemini-2.5-flash";
  const modelUsage = usages.find(u => u.model === modelName);

  if (modelUsage) {
    await db
      .update(aiSummaryUsage)
      .set({ 
        count: modelUsage.count + 1,
        inputTokens: modelUsage.inputTokens + promptTokens,
        outputTokens: modelUsage.outputTokens + completionTokens
      })
      .where(and(
        eq(aiSummaryUsage.userId, user.id), 
        eq(aiSummaryUsage.date, today),
        eq(aiSummaryUsage.model, modelName)
      ));
  } else {
    await db.insert(aiSummaryUsage).values({ 
      userId: user.id, 
      date: today, 
      model: modelName,
      count: 1,
      inputTokens: promptTokens,
      outputTokens: completionTokens
    });
  }

  return NextResponse.json(summary, { status: 201 });
}
