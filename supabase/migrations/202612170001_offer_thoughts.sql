ALTER TABLE course_offers ADD COLUMN IF NOT EXISTS thoughts_fr text[] NOT NULL DEFAULT '{}';
ALTER TABLE course_offers ADD COLUMN IF NOT EXISTS thoughts_en text[] NOT NULL DEFAULT '{}';