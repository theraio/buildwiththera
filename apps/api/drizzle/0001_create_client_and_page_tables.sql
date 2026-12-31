CREATE SCHEMA "app";
--> statement-breakpoint
CREATE TYPE "app"."client_status" AS ENUM('lead', 'active', 'paused', 'done');--> statement-breakpoint
CREATE TYPE "app"."page_kind" AS ENUM('onboarding', 'contract', 'analysis', 'branding', 'custom');--> statement-breakpoint
CREATE TABLE "app"."client" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"name" text NOT NULL,
	"slug" text NOT NULL,
	"contact_email" text NOT NULL,
	"status" "app"."client_status" DEFAULT 'lead' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "client_slug_unique" UNIQUE("slug")
);
--> statement-breakpoint
CREATE TABLE "app"."page" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"client_id" uuid NOT NULL,
	"parent_id" uuid,
	"kind" "app"."page_kind" DEFAULT 'custom' NOT NULL,
	"title" text NOT NULL,
	"icon" text,
	"content" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"position" integer NOT NULL,
	"shared" boolean DEFAULT false NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "app"."page" ADD CONSTRAINT "page_client_id_client_id_fk" FOREIGN KEY ("client_id") REFERENCES "app"."client"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "app"."page" ADD CONSTRAINT "page_parent_id_page_id_fk" FOREIGN KEY ("parent_id") REFERENCES "app"."page"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "page_client_id_index" ON "app"."page" USING btree ("client_id");