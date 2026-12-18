import "server-only";
import { assertDatabaseConfigured, db } from "./db";

export type CommonCoursePoints = {
  fr: string[];
  en: string[];
  es: string[];
};

export type CommonCourseContent = {
  group: CommonCoursePoints;
  individual: CommonCoursePoints;
};

const emptyPoints: CommonCoursePoints = { fr: [], en: [], es: [] };

export async function listCourseCommonContent(): Promise<CommonCourseContent> {
  try {
    assertDatabaseConfigured();
  } catch {
    return {
      group: { fr: ["Un petit groupe : jusqu’à 10 étudiants maximum", "Un groupe = un niveau : jamais de groupe mélangé", "Corrections et conseils personnalisés pendant la séance", "Historique du chat Zoom après chaque cours", "Ressources partagées sur Drive"], en: [], es: [] },
      individual: emptyPoints,
    };
  }

  try {
    const result = await db.query<{ category: "group" | "individual"; points_fr: string[]; points_en: string[]; points_es: string[] }>(
      "SELECT category, points_fr, points_en, points_es FROM course_offer_common_points",
    );
    const content: CommonCourseContent = { group: emptyPoints, individual: emptyPoints };
    for (const row of result.rows) {
      content[row.category] = { fr: row.points_fr ?? [], en: row.points_en ?? [], es: row.points_es ?? [] };
    }
    if (content.group.fr.length === 0) {
      content.group.fr = ["Un petit groupe : jusqu’à 10 étudiants maximum", "Un groupe = un niveau : jamais de groupe mélangé", "Corrections et conseils personnalisés pendant la séance", "Historique du chat Zoom après chaque cours", "Ressources partagées sur Drive"];
    }
    return content;
  } catch {
    return {
      group: { fr: ["Un petit groupe : jusqu’à 10 étudiants maximum", "Un groupe = un niveau : jamais de groupe mélangé", "Corrections et conseils personnalisés pendant la séance", "Historique du chat Zoom après chaque cours", "Ressources partagées sur Drive"], en: [], es: [] },
      individual: emptyPoints,
    };
  }
}
