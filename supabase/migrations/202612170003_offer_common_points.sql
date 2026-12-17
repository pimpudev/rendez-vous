CREATE TABLE IF NOT EXISTS course_offer_common_points (
  category text PRIMARY KEY CHECK (category IN ('individual', 'group')),
  points_fr text[] NOT NULL DEFAULT '{}',
  points_en text[] NOT NULL DEFAULT '{}',
  points_es text[] NOT NULL DEFAULT '{}',
  updated_at timestamptz NOT NULL DEFAULT now()
);

INSERT INTO course_offer_common_points (category, points_fr)
VALUES ('group', ARRAY['Un petit groupe : de 4 à 10 étudiants maximum', 'Un groupe = un niveau : jamais de groupe mélangé', 'Corrections et conseils personnalisées pendant la séance', 'Historique du chat Zoom après chaque cours', 'Ressources partagées sur Drive'])
ON CONFLICT (category) DO NOTHING;

INSERT INTO course_offer_common_points (category, points_fr)
VALUES ('individual', ARRAY[]::text[])
ON CONFLICT (category) DO NOTHING;
