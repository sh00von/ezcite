import {
  boolean,
  index,
  integer,
  jsonb,
  pgTable,
  serial,
  text,
  timestamp,
} from "drizzle-orm/pg-core";

export const rateLimits = pgTable("rate_limits", {
  key: text("key").primaryKey(),
  count: integer("count").notNull().default(1),
  resetAt: timestamp("reset_at").notNull(),
});

export const events = pgTable("events", {
  id: serial("id").primaryKey(),
  sessionId: text("session_id"),
  eventType: text("event_type").notNull(),
  path: text("path"),
  durationMs: integer("duration_ms"),
  metadata: jsonb("metadata"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

// ── Better Auth core tables ──────────────────────────────────────────────────

export const user = pgTable("user", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  email: text("email").notNull().unique(),
  emailVerified: boolean("email_verified").notNull(),
  image: text("image"),
  createdAt: timestamp("created_at").notNull(),
  updatedAt: timestamp("updated_at").notNull(),
});

export const session = pgTable("session", {
  id: text("id").primaryKey(),
  expiresAt: timestamp("expires_at").notNull(),
  token: text("token").notNull().unique(),
  createdAt: timestamp("created_at").notNull(),
  updatedAt: timestamp("updated_at").notNull(),
  ipAddress: text("ip_address"),
  userAgent: text("user_agent"),
  userId: text("user_id")
    .notNull()
    .references(() => user.id, { onDelete: "cascade" }),
});

export const account = pgTable("account", {
  id: text("id").primaryKey(),
  accountId: text("account_id").notNull(),
  providerId: text("provider_id").notNull(),
  userId: text("user_id")
    .notNull()
    .references(() => user.id, { onDelete: "cascade" }),
  accessToken: text("access_token"),
  refreshToken: text("refresh_token"),
  idToken: text("id_token"),
  accessTokenExpiresAt: timestamp("access_token_expires_at"),
  refreshTokenExpiresAt: timestamp("refresh_token_expires_at"),
  scope: text("scope"),
  password: text("password"),
  createdAt: timestamp("created_at").notNull(),
  updatedAt: timestamp("updated_at").notNull(),
});

export const verification = pgTable("verification", {
  id: text("id").primaryKey(),
  identifier: text("identifier").notNull(),
  value: text("value").notNull(),
  expiresAt: timestamp("expires_at").notNull(),
  createdAt: timestamp("created_at"),
  updatedAt: timestamp("updated_at"),
});

// ── Library tables ───────────────────────────────────────────────────────────

export const collections = pgTable("collections", {
  id: text("id").primaryKey(),
  userId: text("user_id")
    .notNull()
    .references(() => user.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
  description: text("description").notNull().default(""),
  color: text("color").notNull().default("#6366f1"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
}, (t) => [index("collections_user_id_idx").on(t.userId)]);

export const savedPapers = pgTable("saved_papers", {
  id: text("id").primaryKey(), // OpenAlex short id e.g. W1234
  collectionId: text("collection_id")
    .notNull()
    .references(() => collections.id, { onDelete: "cascade" }),
  userId: text("user_id")
    .notNull()
    .references(() => user.id, { onDelete: "cascade" }),
  work: jsonb("work").notNull(), // full Work object
  notes: text("notes").notNull().default(""),
  tags: text("tags").array().notNull().default([]),
  readingStatus: text("reading_status").notNull().default("unread"),
  savedAt: timestamp("saved_at").defaultNow().notNull(),
}, (t) => [
  index("saved_papers_user_id_idx").on(t.userId),
  index("saved_papers_collection_id_idx").on(t.collectionId),
]);

export const drafts = pgTable("drafts", {
  collectionId: text("collection_id")
    .primaryKey()
    .references(() => collections.id, { onDelete: "cascade" }),
  userId: text("user_id")
    .notNull()
    .references(() => user.id, { onDelete: "cascade" }),
  themes: jsonb("themes").notNull().default([]), // DraftTheme[]
  citationStyle: text("citation_style").notNull().default("apa"),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
}, (t) => [index("drafts_user_id_idx").on(t.userId)]);

export const aiSummaries = pgTable("ai_summaries", {
  paperId: text("paper_id").primaryKey(), // OpenAlex short id e.g. W1234
  contribution: text("contribution").notNull(),
  method: text("method").notNull(),
  result: text("result").notNull(),
  limitation: text("limitation").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const aiSummaryUsage = pgTable("ai_summary_usage", {
  id: serial("id").primaryKey(),
  userId: text("user_id")
    .notNull()
    .references(() => user.id, { onDelete: "cascade" }),
  date: text("date").notNull(), // YYYY-MM-DD
  model: text("model").notNull().default("gemini"), // AI provider: "gemini" | "openai"
  feature: text("feature").notNull().default("summary"), // "summary" | "cross-analysis"
  count: integer("count").notNull().default(0),
  inputTokens: integer("input_tokens").notNull().default(0),
  outputTokens: integer("output_tokens").notNull().default(0),
});

export const crossAnalysisCache = pgTable("cross_analysis_cache", {
  id: text("id").primaryKey(), // SHA-256 hex hash of sorted paper IDs
  markdown: text("markdown").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const apiTokens = pgTable("api_tokens", {
  id: text("id").primaryKey(),             // random token prefix (first 8 chars, for display)
  token: text("token").notNull().unique(), // SHA-256 hashed token stored here
  userId: text("user_id")
    .notNull()
    .references(() => user.id, { onDelete: "cascade" }),
  label: text("label").notNull().default("Google Docs Add-on"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  lastUsedAt: timestamp("last_used_at"),
}, (t) => [index("api_tokens_user_id_idx").on(t.userId)]);

export const sharedLinks = pgTable("shared_links", {
  id: text("id").primaryKey(), // random token
  collectionId: text("collection_id")
    .notNull()
    .references(() => collections.id, { onDelete: "cascade" }),
  userId: text("user_id")
    .notNull()
    .references(() => user.id, { onDelete: "cascade" }),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});
