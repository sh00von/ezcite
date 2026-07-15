ALTER TABLE "saved_papers" ADD COLUMN IF NOT EXISTS "reading_status" text NOT NULL DEFAULT 'unread';
