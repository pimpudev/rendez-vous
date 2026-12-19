ALTER TABLE public.course_offers
  DROP CONSTRAINT IF EXISTS course_offers_category_check;

ALTER TABLE public.course_offers
  ADD CONSTRAINT course_offers_category_check
  CHECK (category IN ('individual', 'group', 'individual_group'));

ALTER TABLE public.course_offers
  ADD COLUMN IF NOT EXISTS price_individual_beginner_inr numeric(10, 2) CHECK (price_individual_beginner_inr >= 0),
  ADD COLUMN IF NOT EXISTS price_individual_beginner_eur numeric(10, 2) CHECK (price_individual_beginner_eur >= 0),
  ADD COLUMN IF NOT EXISTS price_individual_advanced_inr numeric(10, 2) CHECK (price_individual_advanced_inr >= 0),
  ADD COLUMN IF NOT EXISTS price_individual_advanced_eur numeric(10, 2) CHECK (price_individual_advanced_eur >= 0),
  ADD COLUMN IF NOT EXISTS price_group_beginner_inr numeric(10, 2) CHECK (price_group_beginner_inr >= 0),
  ADD COLUMN IF NOT EXISTS price_group_beginner_eur numeric(10, 2) CHECK (price_group_beginner_eur >= 0),
  ADD COLUMN IF NOT EXISTS price_group_advanced_inr numeric(10, 2) CHECK (price_group_advanced_inr >= 0),
  ADD COLUMN IF NOT EXISTS price_group_advanced_eur numeric(10, 2) CHECK (price_group_advanced_eur >= 0);

UPDATE public.course_offers SET
  price_individual_beginner_inr = CASE WHEN category IN ('individual', 'individual_group') THEN COALESCE(price_individual_beginner_inr, price_inr) ELSE price_individual_beginner_inr END,
  price_individual_beginner_eur = CASE WHEN category IN ('individual', 'individual_group') THEN COALESCE(price_individual_beginner_eur, price_eur) ELSE price_individual_beginner_eur END,
  price_individual_advanced_inr = CASE WHEN category IN ('individual', 'individual_group') THEN COALESCE(price_individual_advanced_inr, price_inr) ELSE price_individual_advanced_inr END,
  price_individual_advanced_eur = CASE WHEN category IN ('individual', 'individual_group') THEN COALESCE(price_individual_advanced_eur, price_eur) ELSE price_individual_advanced_eur END,
  price_group_beginner_inr = CASE WHEN category IN ('group', 'individual_group') THEN COALESCE(price_group_beginner_inr, price_inr) ELSE price_group_beginner_inr END,
  price_group_beginner_eur = CASE WHEN category IN ('group', 'individual_group') THEN COALESCE(price_group_beginner_eur, price_eur) ELSE price_group_beginner_eur END,
  price_group_advanced_inr = CASE WHEN category IN ('group', 'individual_group') THEN COALESCE(price_group_advanced_inr, price_inr) ELSE price_group_advanced_inr END,
  price_group_advanced_eur = CASE WHEN category IN ('group', 'individual_group') THEN COALESCE(price_group_advanced_eur, price_eur) ELSE price_group_advanced_eur END;

ALTER TABLE public.course_offers DROP COLUMN IF EXISTS difficulty;

ALTER TABLE public.reservations
  ADD COLUMN IF NOT EXISTS offer_difficulty text NOT NULL DEFAULT 'beginner';

ALTER TABLE public.reservations
  DROP CONSTRAINT IF EXISTS reservations_offer_difficulty_check;

ALTER TABLE public.reservations
  ADD CONSTRAINT reservations_offer_difficulty_check
  CHECK (offer_difficulty IN ('beginner', 'advanced'));

ALTER TABLE public.course_offers
  ADD COLUMN IF NOT EXISTS photo_data bytea,
  ADD COLUMN IF NOT EXISTS photo_mime_type text,
  ADD COLUMN IF NOT EXISTS description_title_fr text NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS description_title_en text NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS description_title_es text NOT NULL DEFAULT '';

UPDATE public.course_offers
SET photo_data = image_data, photo_mime_type = image_mime_type
WHERE image_data IS NOT NULL
  AND image_mime_type IS DISTINCT FROM 'image/gif'
  AND photo_data IS NULL;