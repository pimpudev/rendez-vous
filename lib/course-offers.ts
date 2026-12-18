export const offerSkillKeys = ["speaking", "listening", "reading", "writing"] as const;
export type OfferSkill = typeof offerSkillKeys[number];

export function isOfferSkill(value: unknown): value is OfferSkill {
  return typeof value === "string" && offerSkillKeys.some((skill) => skill === value);
}

export type CourseOffer = {
  id: string;
  slug: string;
  category: "individual" | "group";
  name_fr: string;
  name_en: string;
  name_es: string;
  subtitle_fr: string;
  subtitle_en: string;
  subtitle_es: string;
  description_fr: string;
  description_en: string;
  description_es: string;
  price_inr: number;
  price_eur: number;
  min_people: number;
  requirements_fr: string[];
  requirements_en: string[];
  requirements_es: string[];
  detail_points_fr: string[];
  detail_points_en: string[];
  detail_points_es: string[];
  thoughts_fr: string[];
  thoughts_en: string[];
  skills: OfferSkill[];
  final_question_fr: string;
  final_question_en: string;
  final_question_es: string;
  image_mime_type: string | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
};
