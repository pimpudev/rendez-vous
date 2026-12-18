UPDATE course_offer_common_points
SET points_fr = array_replace(
  points_fr,
  'Un petit groupe : de 4 à 10 étudiants maximum',
  'Un petit groupe : jusqu’à 10 étudiants maximum'
), updated_at = now()
WHERE category = 'group'
  AND 'Un petit groupe : de 4 à 10 étudiants maximum' = ANY(points_fr);
