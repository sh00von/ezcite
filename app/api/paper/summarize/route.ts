import { auth } from "@/lib/better-auth";
import { db } from "@/lib/db";
import { aiSummaries, aiSummaryUsage } from "@/lib/db/schema";
import { and, eq } from "drizzle-orm";
import { headers } from "next/headers";
import { NextRequest, NextResponse } from "next/server";

const DAILY_LIMIT = 10;

async function getUser() {
  const session = await auth.api.getSession({ headers: await headers() });
  return session?.user ?? null;
}

export async function POST(req: NextRequest) {
  const user = await getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { paperId, title, abstract, authors, year } = await req.json();
  if (!paperId || !abstract) {
    return NextResponse.json({ error: "paperId and abstract are required" }, { status: 400 });
  }

  // Return cached summary if exists
  const [cached] = await db
    .select()
    .from(aiSummaries)
    .where(eq(aiSummaries.paperId, paperId));

  if (cached) return NextResponse.json(cached);

  // Check daily limit
  const today = new Date().toISOString().slice(0, 10);
  const [usage] = await db
    .select()
    .from(aiSummaryUsage)
    .where(and(eq(aiSummaryUsage.userId, user.id), eq(aiSummaryUsage.date, today)));

  if (usage && usage.count >= DAILY_LIMIT) {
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

Title: ${title}
Authors: ${authors}
Year: ${year}
Abstract: ${abstract}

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
  if (!text) {
    return NextResponse.json({ error: "Empty AI response" }, { status: 502 });
  }

  let parsed: { contribution: string; method: string; result: string; limitation: string };
  try {
    parsed = JSON.parse(text);
  } catch {
    return NextResponse.json({ error: "Invalid AI response format" }, { status: 502 });
  }

  // Save summary to DB
  const [summary] = await db
    .insert(aiSummaries)
    .values({ paperId, ...parsed })
    .returning();

  // Update daily usage counter
  if (usage) {
    await db
      .update(aiSummaryUsage)
      .set({ count: usage.count + 1 })
      .where(and(eq(aiSummaryUsage.userId, user.id), eq(aiSummaryUsage.date, today)));
  } else {
    await db.insert(aiSummaryUsage).values({ userId: user.id, date: today, count: 1 });
  }

  return NextResponse.json(summary, { status: 201 });
}
