import { getUser } from "@/lib/auth/get-user";
import { rateLimit, getClientIp } from "@/lib/rate-limit";
import { NextRequest, NextResponse } from "next/server";
import { papersSchema, runCrossAnalysis, getCrossAnalysisUsage } from "@/services/cross-analysis";


export async function GET() {
  const user = await getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  return NextResponse.json(await getCrossAnalysisUsage(user.id));
}

export async function POST(req: NextRequest) {
  const user = await getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const ip = getClientIp(req);
  const [ipLimit, burstLimit] = await Promise.all([
    rateLimit(`cross_analysis_ip_${ip}`, 15, 60 * 60 * 1000),
    rateLimit(`cross_analysis_burst_${user.id}`, 2, 60 * 1000),
  ]);
  if (!ipLimit.success)
    return NextResponse.json({ error: "Too many requests from your network. Try again later." }, { status: 429 });
  if (!burstLimit.success)
    return NextResponse.json({ error: "Please wait a minute before generating another synthesis." }, { status: 429 });

  const parsed = papersSchema.safeParse(await req.json().catch(() => ({})));
  if (!parsed.success)
    return NextResponse.json({ error: parsed.error.errors[0].message }, { status: 400 });

  const result = await runCrossAnalysis(user.id, parsed.data.papers);
  if ("error" in result) {
    const status = result.error.includes("Daily limit") ? 429 : 500;
    return NextResponse.json({ error: result.error }, { status });
  }

  return NextResponse.json(result);
}
