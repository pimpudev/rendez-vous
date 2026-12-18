ALTER TABLE course_group_members
  ADD COLUMN IF NOT EXISTS status text NOT NULL DEFAULT 'enrolled'
  CHECK (status IN ('payment_pending', 'enrolled'));

ALTER TABLE course_group_members
  ADD COLUMN IF NOT EXISTS source_registration_id uuid UNIQUE
  REFERENCES reservations (id) ON DELETE SET NULL;
