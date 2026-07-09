CREATE TABLE "cross_analysis_cache" (
	"id" text PRIMARY KEY NOT NULL,
	"markdown" text NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL
);
