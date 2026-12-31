CREATE TABLE "app"."otp_send" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"email" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE INDEX "otp_send_email_created_at_index" ON "app"."otp_send" USING btree ("email","created_at");