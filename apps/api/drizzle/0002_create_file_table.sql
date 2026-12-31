CREATE TABLE "app"."file" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"client_id" uuid NOT NULL,
	"page_id" uuid,
	"storage_key" text NOT NULL,
	"name" text NOT NULL,
	"mime" text NOT NULL,
	"size" integer NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "file_storage_key_unique" UNIQUE("storage_key")
);
--> statement-breakpoint
ALTER TABLE "app"."file" ADD CONSTRAINT "file_client_id_client_id_fk" FOREIGN KEY ("client_id") REFERENCES "app"."client"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "app"."file" ADD CONSTRAINT "file_page_id_page_id_fk" FOREIGN KEY ("page_id") REFERENCES "app"."page"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "file_client_id_index" ON "app"."file" USING btree ("client_id");--> statement-breakpoint
CREATE INDEX "file_page_id_index" ON "app"."file" USING btree ("page_id");