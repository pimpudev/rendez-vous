import "server-only";
import { assertDatabaseConfigured, db } from "./db";
import type { CourseOffer } from "./course-offers";

export async function listCourseOffers(activeOnly = true): Promise<CourseOffer[]> {
  assertDatabaseConfigured();
  const activeFilter = activeOnly ? "WHERE is_active = true" : "";
  const { rows } = await db.query<CourseOffer>(
    `SELECT id, slug, category, name_fr, name_en, name_es,
      description_fr, description_en, description_es, price_inr, price_eur,
      requirements_fr, requirements_en, requirements_es,
      detail_points_fr, detail_points_en, detail_points_es, is_active, created_at
    FROM course_offers ${activeFilter}
    ORDER BY price_inr ASC, name_fr ASC`,
  );
  return rows.map((offer) => ({
    ...offer,
    price_inr: Number(offer.price_inr),
    price_eur: Number(offer.price_eur),
  }));
}