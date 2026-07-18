import { getUser } from "@/lib/auth/get-user";
import { rateLimit, getClientIp } from "@/lib/rate-limit";
import { NextRequest, NextResponse } from "next/server";
import {
  validateSummaryInput,
  getCachedSummary,
  generateSummary,
  getSummaryUsage,
} from "@/services/ai-summary";


export async function GET() {
  const user = await getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  return NextResponse.json(await getSummaryUsage(user.id, user.email));
}

export async function POST(req: NextRequest) {
  const user = await getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const ip = getClientIp(req);
  const [ipLimit, burstLimit] = await Promise.all([
    rateLimit(`summarize_ip_${ip}`, 30, 60 * 60 * 1000),
    rateLimit(`summarize_burst_${user.id}`, 5, 60 * 1000),
  ]);
  if (!ipLimit.success)
    return NextResponse.json({ error: "Too many requests from your network. Try again later." }, { status: 429 });
  if (!burstLimit.success)
    return NextResponse.json({ error: "Slow down — maximum 5 summaries per minute." }, { status: 429 });

  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
  }

  const input = validateSummaryInput(body);
  if ("error" in input) return NextResponse.json({ error: input.error }, { status: 400 });

  const cached = await getCachedSummary(user.id, input.paperId);
  if (cached) return NextResponse.json(cached);

  const result = await generateSummary(user.id, input, user.email);
  if ("error" in result) {
    const status = result.error.includes("Daily limit") ? 429 : 502;
    return NextResponse.json({ error: result.error }, { status });
  }

  return NextResponse.json(result, { status: 201 });
}
