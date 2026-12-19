ALTER TABLE public.course_groups
  ADD COLUMN IF NOT EXISTS status text;

UPDATE public.course_groups
SET status = CASE WHEN is_open THEN 'waiting_people' ELSE 'started' END
WHERE status IS NULL;

ALTER TABLE public.course_groups
  ALTER COLUMN status SET DEFAULT 'waiting_people',
  ALTER COLUMN status SET NOT NULL;

ALTER TABLE public.course_groups
  DROP CONSTRAINT IF EXISTS course_groups_status_check;

ALTER TABLE public.course_groups
  ADD CONSTRAINT course_groups_status_check
  CHECK (status IN ('waiting_people', 'waiting_paiements', 'started', 'full'));

ALTER TABLE public.reservations
  DROP CONSTRAINT IF EXISTS reservations_student_status_check;

UPDATE public.reservations
SET student_status = CASE
  WHEN student_status = 'waitlist' THEN 'waiting_list'
  WHEN student_status = 'payment_pending' THEN 'waiting_paiement'
  WHEN student_status = 'enrolled' AND registration_type = 3 THEN 'paied'
  WHEN student_status IN ('enrolled', 'finished') THEN 'finalized'
  ELSE student_status
END
WHERE student_status IN ('waitlist', 'payment_pending', 'enrolled', 'finished');

ALTER TABLE public.reservations
  ALTER COLUMN student_status SET DEFAULT 'waiting_list';

ALTER TABLE public.reservations
  ADD CONSTRAINT reservations_student_status_check
  CHECK (student_status IN ('waiting_list', 'waiting_paiement', 'paied', 'finalized', 'canceled'));