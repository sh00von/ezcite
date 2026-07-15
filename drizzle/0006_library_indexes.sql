CREATE INDEX IF NOT EXISTS "collections_user_id_idx" ON "collections" ("user_id");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "saved_papers_user_id_idx" ON "saved_papers" ("user_id");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "saved_papers_collection_id_idx" ON "saved_papers" ("collection_id");
