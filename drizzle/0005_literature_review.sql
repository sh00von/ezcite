ALTER TABLE "collections" ADD COLUMN IF NOT EXISTS "review_question" text NOT NULL DEFAULT '';
ALTER TABLE "collections" ADD COLUMN IF NOT EXISTS "review_mode" boolean NOT NULL DEFAULT false;
ALTER TABLE "saved_papers" ADD COLUMN IF NOT EXISTS "screening_status" text NOT NULL DEFAULT 'to_review';
ALTER TABLE "saved_papers" ADD COLUMN IF NOT EXISTS "exclusion_reason" text NOT NULL DEFAULT '';
ALTER TABLE "saved_papers" ADD COLUMN IF NOT EXISTS "screening_note" text NOT NULL DEFAULT '';
ALTER TABLE "saved_papers" ADD COLUMN IF NOT EXISTS "screened_at" timestamp;
ALTER TABLE "saved_papers" ADD COLUMN IF NOT EXISTS "evidence" jsonb NOT NULL DEFAULT '{}'::jsonb;
