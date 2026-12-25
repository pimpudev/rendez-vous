CREATE EXTENSION IF NOT EXISTS pgcrypto;

CREATE TABLE IF NOT EXISTS "user" (
  id text PRIMARY KEY,
  name text NOT NULL,
  email text NOT NULL UNIQUE,
  "emailVerified" boolean NOT NULL DEFAULT false,
  image text,
  "createdAt" timestamp NOT NULL DEFAULT now(),
  "updatedAt" timestamp NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS "session" (
  id text PRIMARY KEY,
  "expiresAt" timestamp NOT NULL,
  token text NOT NULL UNIQUE,
  "createdAt" timestamp NOT NULL DEFAULT now(),
  "updatedAt" timestamp NOT NULL DEFAULT now(),
  "ipAddress" text,
  "userAgent" text,
  "userId" text NOT NULL REFERENCES "user" (id) ON DELETE CASCADE
);
CREATE INDEX IF NOT EXISTS session_user_id_idx ON "session" ("userId");

CREATE TABLE IF NOT EXISTS account (
  id text PRIMARY KEY,
  "accountId" text NOT NULL,
  "providerId" text NOT NULL,
  "userId" text NOT NULL REFERENCES "user" (id) ON DELETE CASCADE,
  "accessToken" text,
  "refreshToken" text,
  "idToken" text,
  "accessTokenExpiresAt" timestamp,
  "refreshTokenExpiresAt" timestamp,
  scope text,
  password text,
  "createdAt" timestamp NOT NULL DEFAULT now(),
  "updatedAt" timestamp NOT NULL DEFAULT now(),
  UNIQUE ("providerId", "accountId")
);
CREATE INDEX IF NOT EXISTS account_user_id_idx ON account ("userId");

CREATE TABLE IF NOT EXISTS verification (
  id text PRIMARY KEY,
  identifier text NOT NULL,
  value text NOT NULL,
  "expiresAt" timestamp NOT NULL,
  "createdAt" timestamp NOT NULL DEFAULT now(),
  "updatedAt" timestamp NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS verification_identifier_idx ON verification (identifier);

CREATE TABLE IF NOT EXISTS auth_rate_limits (
  id text PRIMARY KEY,
  key text NOT NULL,
  count integer NOT NULL,
  "lastRequest" bigint NOT NULL
);
ALTER TABLE auth_rate_limits ADD COLUMN IF NOT EXISTS id text;
UPDATE auth_rate_limits SET id = key WHERE id IS NULL;
ALTER TABLE auth_rate_limits ALTER COLUMN id SET NOT NULL;
ALTER TABLE auth_rate_limits DROP CONSTRAINT IF EXISTS auth_rate_limits_pkey;
ALTER TABLE auth_rate_limits ADD CONSTRAINT auth_rate_limits_pkey PRIMARY KEY (id);
CREATE UNIQUE INDEX IF NOT EXISTS auth_rate_limits_key_idx ON auth_rate_limits (key);

CREATE TABLE IF NOT EXISTS public_request_limits (
  scope text NOT NULL,
  key_hash text NOT NULL,
  count integer NOT NULL,
  window_started_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (scope, key_hash)
);

CREATE TABLE IF NOT EXISTS home_hero_image (
  id boolean PRIMARY KEY DEFAULT true CHECK (id),
  image_data bytea NOT NULL,
  media_type text NOT NULL DEFAULT 'image/webp' CHECK (media_type IN ('image/webp', 'video/mp4', 'video/webm')),
  revision bigint NOT NULL DEFAULT 1
);
ALTER TABLE home_hero_image ADD COLUMN IF NOT EXISTS media_type text NOT NULL DEFAULT 'image/webp' CHECK (media_type IN ('image/webp', 'video/mp4', 'video/webm'));

CREATE TABLE IF NOT EXISTS course_offers (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug text NOT NULL UNIQUE,
  category text NOT NULL CHECK (category IN ('individual', 'group', 'individual_group')),
  offer_level text NOT NULL DEFAULT 'multi_level' CHECK (offer_level IN ('beginner_intermediate', 'advanced', 'multi_level', 'other')),
  offer_level_custom text NOT NULL DEFAULT '',
  name_fr text NOT NULL,
  name_en text NOT NULL DEFAULT '',
  name_es text NOT NULL DEFAULT '',
  subtitle_fr text NOT NULL DEFAULT '',
  subtitle_en text NOT NULL DEFAULT '',
  subtitle_es text NOT NULL DEFAULT '',
  description_fr text NOT NULL DEFAULT '',
  description_en text NOT NULL DEFAULT '',
  description_es text NOT NULL DEFAULT '',
  description_title_fr text NOT NULL DEFAULT '',
  description_title_en text NOT NULL DEFAULT '',
  description_title_es text NOT NULL DEFAULT '',
  price_inr numeric(10, 2) NOT NULL CHECK (price_inr >= 0),
  price_eur numeric(10, 2) NOT NULL CHECK (price_eur >= 0),
  price_individual_beginner_inr numeric(10, 2) CHECK (price_individual_beginner_inr >= 0),
  price_individual_beginner_eur numeric(10, 2) CHECK (price_individual_beginner_eur >= 0),
  price_individual_advanced_inr numeric(10, 2) CHECK (price_individual_advanced_inr >= 0),
  price_individual_advanced_eur numeric(10, 2) CHECK (price_individual_advanced_eur >= 0),
  price_group_beginner_inr numeric(10, 2) CHECK (price_group_beginner_inr >= 0),
  price_group_beginner_eur numeric(10, 2) CHECK (price_group_beginner_eur >= 0),
  price_group_advanced_inr numeric(10, 2) CHECK (price_group_advanced_inr >= 0),
  price_group_advanced_eur numeric(10, 2) CHECK (price_group_advanced_eur >= 0),
  min_people integer NOT NULL DEFAULT 4 CHECK (min_people > 0),
  min_people_beginner integer NOT NULL DEFAULT 4 CHECK (min_people_beginner > 0),
  min_people_advanced integer NOT NULL DEFAULT 3 CHECK (min_people_advanced > 0),
  min_people_other integer NOT NULL DEFAULT 4 CHECK (min_people_other > 0),
  requirements_fr text[] NOT NULL DEFAULT '{}',
  requirements_en text[] NOT NULL DEFAULT '{}',
  requirements_es text[] NOT NULL DEFAULT '{}',
  detail_points_fr text[] NOT NULL DEFAULT '{}',
  detail_points_en text[] NOT NULL DEFAULT '{}',
  detail_points_es text[] NOT NULL DEFAULT '{}',
  thoughts_fr text[] NOT NULL DEFAULT '{}',
  thoughts_en text[] NOT NULL DEFAULT '{}',
  skills text[] NOT NULL DEFAULT '{}',
  final_question_fr text NOT NULL DEFAULT '',
  final_question_en text NOT NULL DEFAULT '',
  final_question_es text NOT NULL DEFAULT '',
  image_data bytea,
  image_mime_type text,
  image_preview_data bytea,
  photo_data bytea,
  photo_mime_type text,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE course_offers DROP CONSTRAINT IF EXISTS course_offers_category_check;
ALTER TABLE course_offers ADD CONSTRAINT course_offers_category_check CHECK (category IN ('individual', 'group', 'individual_group'));
ALTER TABLE course_offers ADD COLUMN IF NOT EXISTS offer_level text NOT NULL DEFAULT 'multi_level';
ALTER TABLE course_offers ADD COLUMN IF NOT EXISTS offer_level_custom text NOT NULL DEFAULT '';
ALTER TABLE course_offers DROP CONSTRAINT IF EXISTS course_offers_offer_level_check;
ALTER TABLE course_offers ADD CONSTRAINT course_offers_offer_level_check CHECK (offer_level IN ('beginner_intermediate', 'advanced', 'multi_level', 'other'));
ALTER TABLE course_offers ADD COLUMN IF NOT EXISTS price_individual_beginner_inr numeric(10, 2) CHECK (price_individual_beginner_inr >= 0);
ALTER TABLE course_offers ADD COLUMN IF NOT EXISTS price_individual_beginner_eur numeric(10, 2) CHECK (price_individual_beginner_eur >= 0);
ALTER TABLE course_offers ADD COLUMN IF NOT EXISTS price_individual_advanced_inr numeric(10, 2) CHECK (price_individual_advanced_inr >= 0);
ALTER TABLE course_offers ADD COLUMN IF NOT EXISTS price_individual_advanced_eur numeric(10, 2) CHECK (price_individual_advanced_eur >= 0);
ALTER TABLE course_offers ADD COLUMN IF NOT EXISTS price_group_beginner_inr numeric(10, 2) CHECK (price_group_beginner_inr >= 0);
ALTER TABLE course_offers ADD COLUMN IF NOT EXISTS price_group_beginner_eur numeric(10, 2) CHECK (price_group_beginner_eur >= 0);
ALTER TABLE course_offers ADD COLUMN IF NOT EXISTS price_group_advanced_inr numeric(10, 2) CHECK (price_group_advanced_inr >= 0);
ALTER TABLE course_offers ADD COLUMN IF NOT EXISTS price_group_advanced_eur numeric(10, 2) CHECK (price_group_advanced_eur >= 0);
UPDATE course_offers SET
  price_individual_beginner_inr = CASE WHEN category IN ('individual', 'individual_group') THEN COALESCE(price_individual_beginner_inr, price_inr) ELSE price_individual_beginner_inr END,
  price_individual_beginner_eur = CASE WHEN category IN ('individual', 'individual_group') THEN COALESCE(price_individual_beginner_eur, price_eur) ELSE price_individual_beginner_eur END,
  price_individual_advanced_inr = CASE WHEN category IN ('individual', 'individual_group') THEN COALESCE(price_individual_advanced_inr, price_inr) ELSE price_individual_advanced_inr END,
  price_individual_advanced_eur = CASE WHEN category IN ('individual', 'individual_group') THEN COALESCE(price_individual_advanced_eur, price_eur) ELSE price_individual_advanced_eur END,
  price_group_beginner_inr = CASE WHEN category IN ('group', 'individual_group') THEN COALESCE(price_group_beginner_inr, price_inr) ELSE price_group_beginner_inr END,
  price_group_beginner_eur = CASE WHEN category IN ('group', 'individual_group') THEN COALESCE(price_group_beginner_eur, price_eur) ELSE price_group_beginner_eur END,
  price_group_advanced_inr = CASE WHEN category IN ('group', 'individual_group') THEN COALESCE(price_group_advanced_inr, price_inr) ELSE price_group_advanced_inr END,
  price_group_advanced_eur = CASE WHEN category IN ('group', 'individual_group') THEN COALESCE(price_group_advanced_eur, price_eur) ELSE price_group_advanced_eur END;
ALTER TABLE course_offers DROP COLUMN IF EXISTS difficulty;

ALTER TABLE course_offers ADD COLUMN IF NOT EXISTS subtitle_fr text NOT NULL DEFAULT '';
ALTER TABLE course_offers ADD COLUMN IF NOT EXISTS subtitle_en text NOT NULL DEFAULT '';
ALTER TABLE course_offers ADD COLUMN IF NOT EXISTS subtitle_es text NOT NULL DEFAULT '';
ALTER TABLE course_offers ADD COLUMN IF NOT EXISTS description_title_fr text NOT NULL DEFAULT '';
ALTER TABLE course_offers ADD COLUMN IF NOT EXISTS description_title_en text NOT NULL DEFAULT '';
ALTER TABLE course_offers ADD COLUMN IF NOT EXISTS description_title_es text NOT NULL DEFAULT '';
ALTER TABLE course_offers ADD COLUMN IF NOT EXISTS min_people integer NOT NULL DEFAULT 4 CHECK (min_people > 0);
ALTER TABLE course_offers ADD COLUMN IF NOT EXISTS min_people_beginner integer NOT NULL DEFAULT 4 CHECK (min_people_beginner > 0);
ALTER TABLE course_offers ADD COLUMN IF NOT EXISTS min_people_advanced integer NOT NULL DEFAULT 3 CHECK (min_people_advanced > 0);
ALTER TABLE course_offers ADD COLUMN IF NOT EXISTS min_people_other integer NOT NULL DEFAULT 4 CHECK (min_people_other > 0);
ALTER TABLE course_offers ADD COLUMN IF NOT EXISTS thoughts_fr text[] NOT NULL DEFAULT '{}';
ALTER TABLE course_offers ADD COLUMN IF NOT EXISTS thoughts_en text[] NOT NULL DEFAULT '{}';
ALTER TABLE course_offers ADD COLUMN IF NOT EXISTS skills text[] NOT NULL DEFAULT '{}';
ALTER TABLE course_offers ADD COLUMN IF NOT EXISTS final_question_fr text NOT NULL DEFAULT '';
ALTER TABLE course_offers ADD COLUMN IF NOT EXISTS final_question_en text NOT NULL DEFAULT '';
ALTER TABLE course_offers ADD COLUMN IF NOT EXISTS final_question_es text NOT NULL DEFAULT '';
ALTER TABLE course_offers ADD COLUMN IF NOT EXISTS image_data bytea;
ALTER TABLE course_offers ADD COLUMN IF NOT EXISTS image_mime_type text;
ALTER TABLE course_offers ADD COLUMN IF NOT EXISTS image_preview_data bytea;
ALTER TABLE course_offers ADD COLUMN IF NOT EXISTS photo_data bytea;
ALTER TABLE course_offers ADD COLUMN IF NOT EXISTS photo_mime_type text;
UPDATE course_offers
SET photo_data = image_data, photo_mime_type = image_mime_type
WHERE image_data IS NOT NULL AND image_mime_type IS DISTINCT FROM 'image/gif' AND photo_data IS NULL;

CREATE TABLE IF NOT EXISTS course_offer_common_points (
  category text PRIMARY KEY CHECK (category IN ('individual', 'group')),
  points_fr text[] NOT NULL DEFAULT '{}',
  points_en text[] NOT NULL DEFAULT '{}',
  points_es text[] NOT NULL DEFAULT '{}',
  updated_at timestamptz NOT NULL DEFAULT now()
);

INSERT INTO course_offer_common_points (category, points_fr)
VALUES ('group', ARRAY['Un petit groupe : jusqu’à 10 étudiants maximum', 'Un groupe = un niveau : jamais de groupe mélangé', 'Corrections et conseils personnalisés pendant la séance', 'Historique du chat Zoom après chaque cours', 'Ressources partagées sur Drive'])
ON CONFLICT (category) DO NOTHING;
INSERT INTO course_offer_common_points (category, points_fr)
VALUES ('individual', ARRAY[]::text[])
ON CONFLICT (category) DO NOTHING;
UPDATE course_offer_common_points
SET points_fr = array_replace(
  points_fr,
  'Un petit groupe : de 4 à 10 étudiants maximum',
  'Un petit groupe : jusqu’à 10 étudiants maximum'
), updated_at = now()
WHERE category = 'group'
  AND 'Un petit groupe : de 4 à 10 étudiants maximum' = ANY(points_fr);

CREATE TABLE IF NOT EXISTS course_groups (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  offer text NOT NULL,
  group_name text NOT NULL,
  schedule_description text NOT NULL,
  scheduled_slot text,
  starts_on date,
  ends_on date,
  level_min text,
  level_max text,
  is_open boolean NOT NULL DEFAULT true,
  status text NOT NULL DEFAULT 'waiting_people' CHECK (status IN ('waiting_people', 'waiting_paiements', 'started', 'full')),
  created_at timestamptz NOT NULL DEFAULT now(),
  CHECK (starts_on IS NULL OR ends_on IS NULL OR starts_on <= ends_on)
);
CREATE INDEX IF NOT EXISTS course_groups_offer_open_idx ON course_groups (offer, is_open);
ALTER TABLE course_groups ADD COLUMN IF NOT EXISTS status text;
UPDATE course_groups SET status = CASE WHEN is_open THEN 'waiting_people' ELSE 'started' END WHERE status IS NULL;
ALTER TABLE course_groups ALTER COLUMN status SET DEFAULT 'waiting_people';
ALTER TABLE course_groups ALTER COLUMN status SET NOT NULL;
ALTER TABLE course_groups DROP CONSTRAINT IF EXISTS course_groups_status_check;
ALTER TABLE course_groups ADD CONSTRAINT course_groups_status_check CHECK (status IN ('waiting_people', 'waiting_paiements', 'started', 'full'));

CREATE TABLE IF NOT EXISTS teacher_availability_slots (
  slot text PRIMARY KEY,
  course_type text NOT NULL DEFAULT 'individual' CHECK (course_type IN ('individual', 'group')),
  starts_on date,
  ends_on date,
  created_at timestamptz NOT NULL DEFAULT now(),
  CHECK ((starts_on IS NULL AND ends_on IS NULL) OR (starts_on IS NOT NULL AND ends_on IS NOT NULL AND starts_on <= ends_on))
);

CREATE TABLE IF NOT EXISTS teacher_availability_closures (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slot text NOT NULL REFERENCES teacher_availability_slots (slot) ON DELETE CASCADE,
  starts_on date NOT NULL,
  ends_on date NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  CHECK (starts_on <= ends_on),
  UNIQUE (slot, starts_on, ends_on)
);

CREATE TABLE IF NOT EXISTS reservations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  first_name text NOT NULL,
  last_name text NOT NULL,
  age smallint,
  email text NOT NULL,
  french_levels text[] NOT NULL DEFAULT '{}',
  french_level text,
  professional_status text[] NOT NULL DEFAULT '{}',
  enrolled_in_school boolean NOT NULL DEFAULT false,
  interests text NOT NULL DEFAULT '',
  discovery_sources text[] NOT NULL DEFAULT '{}',
  desired_duration text[] NOT NULL DEFAULT '{}',
  weekly_hours text[] NOT NULL DEFAULT '{}',
  availability_periods text[] NOT NULL DEFAULT '{}',
  available_immediately boolean NOT NULL DEFAULT false,
  available_from date,
  available_until date,
  no_deadline boolean NOT NULL DEFAULT false,
  payment_methods text[] NOT NULL DEFAULT '{}',
  comment text NOT NULL DEFAULT '',
  offer text NOT NULL,
  offer_difficulty text NOT NULL DEFAULT 'beginner' CHECK (offer_difficulty IN ('beginner', 'advanced')),
  offer_details text NOT NULL DEFAULT '',
  availability_slots text[] NOT NULL DEFAULT '{}',
  registration_type smallint NOT NULL CHECK (registration_type IN (1, 2, 3)),
  course_type text NOT NULL CHECK (course_type IN ('individual', 'group', 'individual_group')),
  assignment_status text NOT NULL DEFAULT 'unassigned' CHECK (assignment_status IN ('unassigned', 'individual_assigned', 'group_assigned')),
  student_status text NOT NULL DEFAULT 'waiting_list' CHECK (student_status IN ('waiting_list', 'waiting_paiement', 'paied', 'finalized', 'canceled')),
  selected_group_id uuid REFERENCES course_groups (id) ON DELETE SET NULL,
  payment_status text NOT NULL DEFAULT 'pending' CHECK (payment_status IN ('pending', 'paid')),
  course_status text NOT NULL DEFAULT 'unassigned' CHECK (course_status IN ('unassigned', 'individual', 'group_pending', 'group_assigned')),
  group_name text,
  is_demo boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  CHECK (age IS NULL OR age BETWEEN 1 AND 120),
  CHECK (registration_type = 2 OR cardinality(availability_slots) > 0)
);
ALTER TABLE reservations DROP CONSTRAINT IF EXISTS reservations_student_status_check;
UPDATE reservations
SET student_status = CASE
  WHEN student_status = 'waitlist' THEN 'waiting_list'
  WHEN student_status = 'payment_pending' THEN 'waiting_paiement'
  WHEN student_status = 'enrolled' AND registration_type = 3 THEN 'paied'
  WHEN student_status IN ('enrolled', 'finished') THEN 'finalized'
  ELSE student_status
END
WHERE student_status IN ('waitlist', 'payment_pending', 'enrolled', 'finished');
ALTER TABLE reservations ALTER COLUMN student_status SET DEFAULT 'waiting_list';
ALTER TABLE reservations ADD CONSTRAINT reservations_student_status_check CHECK (student_status IN ('waiting_list', 'waiting_paiement', 'paied', 'finalized', 'canceled'));
ALTER TABLE reservations ADD COLUMN IF NOT EXISTS offer_difficulty text NOT NULL DEFAULT 'beginner';
ALTER TABLE reservations DROP CONSTRAINT IF EXISTS reservations_offer_difficulty_check;
ALTER TABLE reservations ADD CONSTRAINT reservations_offer_difficulty_check CHECK (offer_difficulty IN ('beginner', 'advanced'));
CREATE INDEX IF NOT EXISTS reservations_normalized_email_idx ON reservations (lower(btrim(email)));
CREATE INDEX IF NOT EXISTS reservations_created_at_idx ON reservations (created_at DESC);

CREATE TABLE IF NOT EXISTS student_courses (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  student_email text NOT NULL CHECK (student_email = lower(btrim(student_email)) AND student_email <> ''),
  first_name text NOT NULL,
  last_name text NOT NULL,
  course_type text NOT NULL CHECK (course_type IN ('individual', 'group')),
  offer text NOT NULL,
  offer_details text NOT NULL DEFAULT '',
  availability_slots text[] NOT NULL DEFAULT '{}',
  selected_group_id uuid REFERENCES course_groups (id) ON DELETE SET NULL,
  comment text NOT NULL DEFAULT '',
  source_registration_id uuid NOT NULL UNIQUE,
  scheduled_slot text,
  scheduled_start_date date,
  scheduled_end_date date,
  created_at timestamptz NOT NULL DEFAULT now(),
  CHECK ((scheduled_start_date IS NULL AND scheduled_end_date IS NULL) OR (scheduled_start_date IS NOT NULL AND scheduled_end_date IS NOT NULL AND scheduled_start_date <= scheduled_end_date))
);
CREATE INDEX IF NOT EXISTS student_courses_email_idx ON student_courses (student_email);

CREATE TABLE IF NOT EXISTS course_group_members (
  group_id uuid NOT NULL REFERENCES course_groups (id) ON DELETE CASCADE,
  student_email text NOT NULL CHECK (student_email = lower(btrim(student_email)) AND student_email <> ''),
  first_name text NOT NULL,
  last_name text NOT NULL,
  status text NOT NULL DEFAULT 'enrolled' CHECK (status IN ('payment_pending', 'enrolled')),
  source_registration_id uuid UNIQUE REFERENCES reservations (id) ON DELETE SET NULL,
  added_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (group_id, student_email)
);
ALTER TABLE course_group_members ADD COLUMN IF NOT EXISTS status text NOT NULL DEFAULT 'enrolled' CHECK (status IN ('payment_pending', 'enrolled'));
ALTER TABLE course_group_members ADD COLUMN IF NOT EXISTS source_registration_id uuid UNIQUE REFERENCES reservations (id) ON DELETE SET NULL;

CREATE TABLE IF NOT EXISTS admin_student_notes (
  student_email text PRIMARY KEY CHECK (student_email = lower(btrim(student_email)) AND student_email <> ''),
  note text NOT NULL DEFAULT '',
  updated_at timestamptz NOT NULL DEFAULT now()
);

INSERT INTO course_offers (
  slug, category, name_fr, name_en, name_es,
  description_fr, description_en, description_es,
  price_inr, price_eur,
  requirements_fr, requirements_en, requirements_es,
  detail_points_fr, detail_points_en, detail_points_es
)
VALUES
  ('individuel-professionnel', 'individual', 'Sur Mesure', 'Tailor-made', 'A medida', 'Documents techniques / spécialisés', 'Technical / specialised materials', 'Documentos técnicos / especializados', 3000, 30, ARRAY['Documents techniques / spécialisés', 'Parcours unique créé pour l’étudiant', 'Accompagnement vers un objectif personnel ou professionnel personnalisé'], ARRAY['Technical / specialised materials', 'A unique course created for the student', 'Personalised support towards a personal or professional goal'], ARRAY['Documentos técnicos / especializados', 'Itinerario único creado para el estudiante', 'Acompañamiento personalizado hacia un objetivo personal o profesional'], ARRAY['Parcours unique créé pour l’étudiant', 'Accompagnement vers un objectif personnel ou professionnel personnalisé'], ARRAY['A unique course created for the student', 'Personalised support towards a personal or professional goal'], ARRAY['Itinerario único creado para el estudiante', 'Acompañamiento personalizado hacia un objetivo personal o profesional']),
  ('individuel-delf-dalf', 'individual', 'Académique', 'Academic', 'Académico', 'Préparation aux examens', 'Exam preparation', 'Preparación para los exámenes', 2500, 25, ARRAY['Préparation aux examens', 'DELF DALF', 'TCF', 'TEF'], ARRAY['Exam preparation', 'DELF DALF', 'TCF', 'TEF'], ARRAY['Preparación para los exámenes', 'DELF DALF', 'TCF', 'TEF'], ARRAY['DELF DALF', 'TCF', 'TEF'], ARRAY['DELF DALF', 'TCF', 'TEF'], ARRAY['DELF DALF', 'TCF', 'TEF']),
  ('individuel-cours-libre', 'individual', 'C’est la vie', 'C’est la vie', 'C’est la vie', 'Documents authentiques', 'Authentic materials', 'Documentos auténticos', 2500, 25, ARRAY['Documents authentiques', 'Grammaire', 'Sujets d’actualité', 'Débat'], ARRAY['Authentic materials', 'Grammar', 'Current affairs', 'Debate'], ARRAY['Documentos auténticos', 'Gramática', 'Temas de actualidad', 'Debate'], ARRAY['Grammaire', 'Sujets d’actualité', 'Débat'], ARRAY['Grammar', 'Current affairs', 'Debate'], ARRAY['Gramática', 'Temas de actualidad', 'Debate']),
  ('individuel-conversation', 'individual', 'BlaBlaBla', 'BlaBlaBla', 'BlaBlaBla', 'Conversation détendue', 'Relaxed conversation', 'Conversación relajada', 2000, 20, ARRAY['Conversation détendue', 'Focus sur la prononciation et l’aisance orale'], ARRAY['Relaxed conversation', 'Focus on pronunciation and speaking confidence'], ARRAY['Conversación relajada', 'Enfoque en la pronunciación y la soltura oral'], ARRAY['Focus sur la prononciation et l’aisance orale'], ARRAY['Focus on pronunciation and speaking confidence'], ARRAY['Enfoque en la pronunciación y la soltura oral']),
  ('groupe-delf-a1-a2-b1', 'group', 'Académique', 'Academic', 'Académico', 'Préparation aux examens', 'Exam preparation', 'Preparación para los exámenes', 1000, 10, ARRAY['Préparation aux examens', 'DELF A1 – A2 - B1'], ARRAY['Exam preparation', 'DELF A1 – A2 - B1'], ARRAY['Preparación para los exámenes', 'DELF A1 – A2 - B1'], ARRAY['DELF A1 – A2 - B1'], ARRAY['DELF A1 – A2 - B1'], ARRAY['DELF A1 – A2 - B1']),
  ('groupe-delf-b2-dalf-c1-c2', 'group', 'Académique Avancé', 'Advanced Academic', 'Académico avanzado', 'Préparation aux examens', 'Exam preparation', 'Preparación para los exámenes', 1500, 15, ARRAY['Préparation aux examens', 'DELF B2', 'DALF C1 – C2', 'TCF', 'TEF'], ARRAY['Exam preparation', 'DELF B2', 'DALF C1 – C2', 'TCF', 'TEF'], ARRAY['Preparación para los exámenes', 'DELF B2', 'DALF C1 – C2', 'TCF', 'TEF'], ARRAY['DELF B2', 'DALF C1 – C2', 'TCF', 'TEF'], ARRAY['DELF B2', 'DALF C1 – C2', 'TCF', 'TEF'], ARRAY['DELF B2', 'DALF C1 – C2', 'TCF', 'TEF']),
  ('groupe-cours-libre', 'group', 'C’est la vie', 'C’est la vie', 'C’est la vie', 'Documents authentiques', 'Authentic materials', 'Documentos auténticos', 1000, 10, ARRAY['Documents authentiques', 'Grammaire', 'Sujets d’actualité', 'Débat'], ARRAY['Authentic materials', 'Grammar', 'Current affairs', 'Debate'], ARRAY['Documentos auténticos', 'Gramática', 'Temas de actualidad', 'Debate'], ARRAY['Grammaire', 'Sujets d’actualité', 'Débat'], ARRAY['Grammar', 'Current affairs', 'Debate'], ARRAY['Gramática', 'Temas de actualidad', 'Debate']),
  ('groupe-conversation', 'group', 'BlaBlaBla', 'BlaBlaBla', 'BlaBlaBla', 'Conversation détendue', 'Relaxed conversation', 'Conversación relajada', 500, 5, ARRAY['Conversation détendue', 'Focus sur la prononciation et l’aisance orale'], ARRAY['Relaxed conversation', 'Focus on pronunciation and speaking confidence'], ARRAY['Conversación relajada', 'Enfoque en la pronunciación y la soltura oral'], ARRAY['Focus sur la prononciation et l’aisance orale'], ARRAY['Focus on pronunciation and speaking confidence'], ARRAY['Enfoque en la pronunciación y la soltura oral'])
ON CONFLICT (slug) DO NOTHING;