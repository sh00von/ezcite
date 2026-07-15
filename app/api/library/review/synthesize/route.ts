import { NextRequest, NextResponse } from "next/server";
import { getUser } from "@/lib/auth/get-user";
import { runGroundedSynthesis } from "@/services/review";
import { aiGenerate, getDailyUsage, trackAIUsage } from "@/lib/ai";
import { getClientIp, rateLimit } from "@/lib/rate-limit";

async function allowed(userId: string, ip: string) {
  const [ipLimit, burstLimit, usage] = await Promise.all([
    rateLimit(`review_ai_ip_${ip}`, 20, 60 * 60 * 1000),
    rateLimit(`review_ai_burst_${userId}`, 3, 60 * 1000),
    getDailyUsage(userId, "cross-analysis"),
  ]);
  if (!ipLimit.success || !burstLimit.success) return { error: "Please wait before generating another AI suggestion.", status: 429 } as const;
  if (usage.used >= 5) return { error: "Daily AI limit reached.", status: 429 } as const;
  return null;
}

export async function POST(req: NextRequest) {
  const user = await getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const denied = await allowed(user.id, getClientIp(req));
  if (denied) return NextResponse.json({ error: denied.error }, { status: denied.status });
  const body = await req.json().catch(() => ({}));
  if (typeof body.collectionId !== "string") return NextResponse.json({ error: "Collection is required." }, { status: 400 });
  const result = await runGroundedSynthesis(user.id, body.collectionId, Array.isArray(body.paperIds) ? body.paperIds : undefined);
  if ("error" in result) return NextResponse.json({ error: result.error }, { status: result.status });
  return NextResponse.json(result);
}

export async function PUT(req: NextRequest) {
  const user = await getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const denied = await allowed(user.id, getClientIp(req));
  if (denied) return NextResponse.json({ error: denied.error }, { status: denied.status });
  const body = await req.json().catch(() => ({}));
  if (typeof body.title !== "string" || typeof body.abstract !== "string") return NextResponse.json({ error: "Paper title and abstract are required." }, { status: 400 });
  const result = await aiGenerate(`Extract evidence from this academic abstract. Return only valid JSON with these keys: researchQuestion, methodology, sample, dataset, mainFindings, limitations, keyQuote, relevance, additionalNotes. Use empty strings when unknown. Relevance must be an integer from 1 to 5 or null. Do not invent details.\n\nTitle: ${body.title}\nAbstract: ${body.abstract.slice(0, 8000)}`);
  await trackAIUsage(user.id, result.provider, result.inputTokens, result.outputTokens, "cross-analysis");
  try { return NextResponse.json({ suggestion: JSON.parse(result.text.replace(/^```json\s*|\s*```$/g, "")) }); } catch { return NextResponse.json({ error: "AI returned an invalid suggestion." }, { status: 502 }); }
}
