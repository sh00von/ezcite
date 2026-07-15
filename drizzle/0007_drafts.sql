CREATE TABLE IF NOT EXISTS "drafts" (
	"collection_id" text PRIMARY KEY NOT NULL REFERENCES "collections"("id") ON DELETE CASCADE,
	"user_id" text NOT NULL REFERENCES "user"("id") ON DELETE CASCADE,
	"themes" jsonb DEFAULT '[]' NOT NULL,
	"citation_style" text DEFAULT 'apa' NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "drafts_user_id_idx" ON "drafts" ("user_id");
