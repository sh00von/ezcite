import { type NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { events } from "@/lib/db/schema";

export async function POST(req: NextRequest) {
  try {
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
