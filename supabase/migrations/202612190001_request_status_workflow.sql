ALTER TABLE reservations
  DROP CONSTRAINT IF EXISTS reservations_student_status_check;

UPDATE reservations
SET student_status = 'waitlist'
WHERE student_status IN ('to_validate', 'paused');

ALTER TABLE reservations
  ADD CONSTRAINT reservations_student_status_check
  CHECK (student_status IN ('waitlist', 'payment_pending', 'enrolled', 'finished', 'canceled'));

ALTER TABLE reservations
  ALTER COLUMN student_status SET DEFAULT 'waitlist';
