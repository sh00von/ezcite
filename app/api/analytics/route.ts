import { type NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { events } from "@/lib/db/schema";
import { rateLimit, getClientIp } from "@/lib/rate-limit";

export async function POST(req: NextRequest) {
  try {
    const ip = getClientIp(req);
    // Rate limit: 100 requests per 15 minutes per IP
    const limitResult = await rateLimit(`analytics_${ip}`, 100, 15 * 60 * 1000);
    if (!limitResult.success) {
      return NextResponse.json(
        { error: "Too many requests. Please try again later." },
        { status: 429 },
      );
    }

    const body = await req.json();
    const { eventType, path, sessionId, durationMs, metadata } = body;

    // Validate required fields
    if (!eventType) {
      return NextResponse.json(
        { error: "eventType is required" },
        { status: 400 },
      );
    }

    // Insert into the database using Drizzle
    await db.insert(events).values({
      eventType,
      path: path || null,
      sessionId: sessionId || null,
      durationMs: durationMs || null,
      metadata: metadata || null,
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Analytics error:", error);
    return NextResponse.json(
      { error: "Failed to record event" },
      { status: 500 },
    );
  }
}
