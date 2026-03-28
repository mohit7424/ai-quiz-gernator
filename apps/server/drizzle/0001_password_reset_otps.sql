CREATE TABLE "password_reset_otps" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "user_id" uuid NOT NULL,
  "otp_hash" text NOT NULL,
  "purpose" varchar(32) DEFAULT 'forgot_password' NOT NULL,
  "expires_at" timestamp NOT NULL,
  "used_at" timestamp,
  "created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "password_reset_otps"
ADD CONSTRAINT "password_reset_otps_user_id_users_id_fk"
FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;
--> statement-breakpoint
CREATE INDEX "idx_password_reset_otps_user" ON "password_reset_otps" USING btree ("user_id");
--> statement-breakpoint
CREATE INDEX "idx_password_reset_otps_expires" ON "password_reset_otps" USING btree ("expires_at");
