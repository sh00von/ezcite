CREATE TABLE "api_tokens" (
  "id" text PRIMARY KEY NOT NULL,
  "token" text NOT NULL UNIQUE,
  "user_id" text NOT NULL REFERENCES "user"("id") ON DELETE CASCADE,
  "label" text NOT NULL DEFAULT 'Google Docs Add-on',
  "created_at" timestamp DEFAULT now() NOT NULL,
  "last_used_at" timestamp
);

CREATE INDEX "api_tokens_user_id_idx" ON "api_tokens" ("user_id");
