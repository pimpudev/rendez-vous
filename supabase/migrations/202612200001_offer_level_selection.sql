ALTER TABLE public.course_offers
  ADD COLUMN IF NOT EXISTS offer_level text NOT NULL DEFAULT 'multi_level';

ALTER TABLE public.course_offers
  ADD COLUMN IF NOT EXISTS offer_level_custom text NOT NULL DEFAULT '';

ALTER TABLE public.course_offers
  ADD COLUMN IF NOT EXISTS min_people_beginner integer NOT NULL DEFAULT 4 CHECK (min_people_beginner > 0);

ALTER TABLE public.course_offers
  ADD COLUMN IF NOT EXISTS min_people_advanced integer NOT NULL DEFAULT 3 CHECK (min_people_advanced > 0);

ALTER TABLE public.course_offers
  ADD COLUMN IF NOT EXISTS min_people_other integer NOT NULL DEFAULT 4 CHECK (min_people_other > 0);

ALTER TABLE public.course_offers
  DROP CONSTRAINT IF EXISTS course_offers_offer_level_check;

ALTER TABLE public.course_offers
  ADD CONSTRAINT course_offers_offer_level_check
  CHECK (offer_level IN ('beginner_intermediate', 'advanced', 'multi_level', 'other'));
