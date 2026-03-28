CREATE TABLE "student_analysis_snapshots" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "student_id" uuid NOT NULL,
  "analysis" jsonb NOT NULL,
  "created_at" timestamp DEFAULT now() NOT NULL,
  "updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "student_analysis_snapshots"
ADD CONSTRAINT "student_analysis_snapshots_student_id_students_id_fk"
FOREIGN KEY ("student_id") REFERENCES "public"."students"("id") ON DELETE no action ON UPDATE no action;
--> statement-breakpoint
CREATE UNIQUE INDEX "uq_analysis_snapshot_student" ON "student_analysis_snapshots" USING btree ("student_id");
--> statement-breakpoint
CREATE INDEX "idx_analysis_snapshot_student" ON "student_analysis_snapshots" USING btree ("student_id");
