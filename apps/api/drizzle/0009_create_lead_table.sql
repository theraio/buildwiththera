CREATE TYPE "app"."lead_income_period" AS ENUM('one_time', 'weekly', 'monthly', 'yearly');--> statement-breakpoint
CREATE TYPE "app"."lead_status" AS ENUM('new', 'contacted', 'replied', 'meeting', 'proposal', 'won', 'lost');--> statement-breakpoint
CREATE TABLE "app"."lead" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"deleted_at" timestamp with time zone,
	"name" text NOT NULL,
	"instagram_handle" text NOT NULL,
	"sells" text,
	"audience" text,
	"audience_source" text,
	"location" text,
	"how_we_help" text,
	"business_problem" text,
	"contact_approach" text,
	"contact_timing" text,
	"what_to_build" text,
	"income_min" integer,
	"income_max" integer,
	"income_currency" text,
	"income_period" "app"."lead_income_period",
	"income_reasoning" text,
	"sources" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"status" "app"."lead_status" DEFAULT 'new' NOT NULL,
	"notes" text DEFAULT '' NOT NULL,
	"client_id" uuid,
	CONSTRAINT "lead_instagram_handle_unique" UNIQUE("instagram_handle"),
	CONSTRAINT "lead_client_id_unique" UNIQUE("client_id"),
	CONSTRAINT "lead_income_all_or_none" CHECK (num_nonnulls("app"."lead"."income_min", "app"."lead"."income_max", "app"."lead"."income_currency", "app"."lead"."income_period", "app"."lead"."income_reasoning") in (0, 5))
);
--> statement-breakpoint
ALTER TABLE "app"."lead" ADD CONSTRAINT "lead_client_id_client_id_fk" FOREIGN KEY ("client_id") REFERENCES "app"."client"("id") ON DELETE set null ON UPDATE no action;