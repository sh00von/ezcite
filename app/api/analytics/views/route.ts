import { sql } from "drizzle-orm";
import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { events } from "@/lib/db/schema";

export const revalidate = 60; // Cache for 1 minute

export async function GET() {
  try {
    const viewsQuery = await db
      .select({ count: sql<number>`cast(count(*) as integer)` })
      .from(events)
      .where(
        sql`${events.eventType} = 'page_view' AND (${events.path} IS NULL OR ${events.path} NOT LIKE '/admin%')`,
      );

    return NextResponse.json({ views: viewsQuery[0]?.count || 0 });
  } catch (error) {
    console.error("Failed to fetch views:", error);
    return NextResponse.json({ views: 0 }, { status: 500 });
  }
}
