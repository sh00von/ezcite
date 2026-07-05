import {
  integer,
  jsonb,
  pgTable,
  serial,
  text,
  timestamp,
} from "drizzle-orm/pg-core";

export const events = pgTable("events", {
  id: serial("id").primaryKey(),
  sessionId: text("session_id"), // Tracks unique anonymous visitors
  eventType: text("event_type").notNull(), // e.g., 'page_view', 'click'
  path: text("path"), // e.g., '/home'
  durationMs: integer("duration_ms"), // Time on page
  metadata: jsonb("metadata"), // Which button was clicked, etc.
  createdAt: timestamp("created_at").defaultNow().notNull(),
});
