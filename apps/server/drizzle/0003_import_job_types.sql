ALTER TABLE "csv_import_jobs"
ADD COLUMN IF NOT EXISTS "job_type" varchar(64) NOT NULL DEFAULT 'csv_import';

CREATE INDEX IF NOT EXISTS "idx_import_jobs_type"
ON "csv_import_jobs" ("job_type");
