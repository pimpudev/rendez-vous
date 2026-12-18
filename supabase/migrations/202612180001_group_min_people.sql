ALTER TABLE course_offers
  ADD COLUMN IF NOT EXISTS min_people integer NOT NULL DEFAULT 4 CHECK (min_people > 0);
