CREATE TABLE "app"."github_repo" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"client_id" uuid NOT NULL,
	"owner" text NOT NULL,
	"name" text NOT NULL,
	"installation_id" bigint NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "github_repo_client_id_owner_name_unique" UNIQUE("client_id","owner","name")
);
--> statement-breakpoint
ALTER TABLE "app"."github_repo" ADD CONSTRAINT "github_repo_client_id_client_id_fk" FOREIGN KEY ("client_id") REFERENCES "app"."client"("id") ON DELETE cascade ON UPDATE no action;