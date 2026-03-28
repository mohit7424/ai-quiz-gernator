ALTER TABLE "questions"
ADD COLUMN IF NOT EXISTS "correct_option_value" text;

UPDATE "questions"
SET "correct_option_value" = CASE "correct_option"
  WHEN 'A' THEN "option_a"
  WHEN 'B' THEN "option_b"
  WHEN 'C' THEN "option_c"
  WHEN 'D' THEN "option_d"
  ELSE NULL
END
WHERE "correct_option_value" IS NULL;
