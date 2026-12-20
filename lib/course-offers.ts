export const offerSkillKeys = ["speaking", "listening", "reading", "writing"] as const;
export type OfferSkill = typeof offerSkillKeys[number];
export type OfferLevel = "beginner_intermediate" | "advanced" | "multi_level" | "other";

export function isOfferSkill(value: unknown): value is OfferSkill {
  return typeof value === "string" && offerSkillKeys.some((skill) => skill === value);
}

export type CourseOffer = {
  id: string;
  slug: string;
  category: "individual" | "group" | "individual_group";
  offer_level: OfferLevel;
  offer_level_custom: string;
  name_fr: string;
  name_en: string;
  name_es: string;
  subtitle_fr: string;
  subtitle_en: string;
  subtitle_es: string;
  description_fr: string;
  description_en: string;
  description_es: string;
  description_title_fr: string;
  description_title_en: string;
  description_title_es: string;
  price_inr: number;
  price_eur: number;
  price_individual_beginner_inr: number | null;
  price_individual_beginner_eur: number | null;
  price_individual_advanced_inr: number | null;
  price_individual_advanced_eur: number | null;
  price_group_beginner_inr: number | null;
  price_group_beginner_eur: number | null;
  price_group_advanced_inr: number | null;
  price_group_advanced_eur: number | null;
  min_people: number;
  min_people_beginner: number;
  min_people_advanced: number;
  min_people_other: number;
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
  photo_mime_type: string | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
};

export type OfferPriceMatrix = Pick<CourseOffer,
  | "price_individual_beginner_inr" | "price_individual_beginner_eur"
  | "price_individual_advanced_inr" | "price_individual_advanced_eur"
  | "price_group_beginner_inr" | "price_group_beginner_eur"
  | "price_group_advanced_inr" | "price_group_advanced_eur"
>;
