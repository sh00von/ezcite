import { db } from "@/lib/db";
import { events } from "@/lib/db/schema";
import { sql } from "drizzle-orm";

export interface AnalyticsEvent {
  eventType: string;
  path?: string;
  sessionId?: string;
  durationMs?: number;
  metadata?: unknown;
}

export function validateAnalyticsEvent(body: Record<string, unknown>): AnalyticsEvent | { error: string } {
  const { eventType, path, sessionId, durationMs, metadata } = body;

  if (!eventType || typeof eventType !== "string" || eventType.length > 100)
    return { error: "eventType must be a string under 100 characters." };
  if (path && (typeof path !== "string" || path.length > 500))
    return { error: "path must be a string under 500 characters." };
  if (sessionId && (typeof sessionId !== "string" || sessionId.length > 100))
    return { error: "sessionId must be a string under 100 characters." };
  if (durationMs !== undefined && typeof durationMs !== "number")
    return { error: "durationMs must be a number." };

  return {
    eventType,
    path: typeof path === "string" ? path : undefined,
    sessionId: typeof sessionId === "string" ? sessionId : undefined,
    durationMs: typeof durationMs === "number" ? durationMs : undefined,
    metadata,
  };
}

export async function recordEvent(event: AnalyticsEvent): Promise<void> {
  await db.insert(events).values({
    eventType: event.eventType,
    path: event.path ?? null,
    sessionId: event.sessionId ?? null,
    durationMs: event.durationMs ?? null,
    metadata: event.metadata ?? null,
  });
}

export async function getPageViewCount(): Promise<number> {
  const [row] = await db
    .select({ count: sql<number>`cast(count(*) as integer)` })
    .from(events)
    .where(
      sql`${events.eventType} = 'page_view' AND (${events.path} IS NULL OR ${events.path} NOT LIKE '/admin%')`,
    );
  return row?.count ?? 0;
}
