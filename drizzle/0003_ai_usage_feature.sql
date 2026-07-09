ALTER TABLE "ai_summary_usage" ADD COLUMN "feature" text NOT NULL DEFAULT 'summary';
ALTER TABLE "ai_summary_usage" ALTER COLUMN "model" SET DEFAULT 'gemini';
