import "server-only";
import { assertDatabaseConfigured, db } from "./db";
import type { CourseOffer } from "./course-offers";

export async function listCourseOffers(activeOnly = true): Promise<CourseOffer[] | null> {
  try {
    assertDatabaseConfigured();
  } catch (err) {
    console.log("Database not configured, using legacy offers");
    return null;
  }

  const activeFilter = activeOnly ? "WHERE is_active = true" : "";
  
  try {
    const result = await Promise.resolve().then(() => 
      db.query<CourseOffer>(
        `SELECT id, slug, category, name_fr, name_en, name_es,
          description_fr, description_en, description_es, price_inr, price_eur,
          requirements_fr, requirements_en, requirements_es,
          detail_points_fr, detail_points_en, detail_points_es, is_active, created_at
        FROM course_offers ${activeFilter}
        ORDER BY price_inr ASC, name_fr ASC`,
      )
    );

    if (result && result.rows && Array.isArray(result.rows) && result.rows.length > 0) {
      return result.rows.map((offer: any) => ({
        ...offer,
        price_inr: Number(offer.price_inr),
        price_eur: Number(offer.price_eur),
      }));
    }
  } catch (error: any) {
    console.error("Error fetching course offers:", error?.message || String(error));
  }
  
  return null;
}