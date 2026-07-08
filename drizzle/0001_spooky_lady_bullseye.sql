CREATE TABLE "ai_summaries" (
	"paper_id" text PRIMARY KEY NOT NULL,
	"contribution" text NOT NULL,
	"method" text NOT NULL,
	"result" text NOT NULL,
	"limitation" text NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "ai_summary_usage" (
	"id" serial PRIMARY KEY NOT NULL,
	"user_id" text NOT NULL,
	"date" text NOT NULL,
	"count" integer DEFAULT 0 NOT NULL
);
--> statement-breakpoint
ALTER TABLE "ai_summary_usage" ADD CONSTRAINT "ai_summary_usage_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;