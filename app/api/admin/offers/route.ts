import { NextResponse } from "next/server";
import { requireAdmin } from "../../../../lib/auth-guard";
import { assertDatabaseConfigured, db } from "../../../../lib/db";
import { listCourseOffers } from "../../../../lib/course-offers-server";
import { isOfferSkill, type CourseOffer } from "../../../../lib/course-offers";
import { createOfferImagePreview, detectOfferImageType, maxOfferImageBytes } from "../../../../lib/offer-images";
import { ApiRequestError, assertTrustedOrigin, readJsonBody } from "../../../../lib/http-security";

type OfferImageUpload = { data: Buffer; mimeType: string; previewData: Buffer | null } | null;
const offerPriceKeys = [
  "price_individual_beginner_inr", "price_individual_beginner_eur",
  "price_individual_advanced_inr", "price_individual_advanced_eur",
  "price_group_beginner_inr", "price_group_beginner_eur",
  "price_group_advanced_inr", "price_group_advanced_eur",
] as const;
type OfferPriceKey = typeof offerPriceKeys[number];

function parseOfferPrices(payload: Record<string, unknown>, category: "individual" | "group" | "individual_group") {
  const prices = Object.fromEntries(offerPriceKeys.map((key) => {
    const supportsType = category === "individual_group" || category === (key.includes("individual") ? "individual" : "group");
    const value = payload[key];
    if (!supportsType) return [key, null];
    if (typeof value !== "number" || !Number.isFinite(value) || value < 0) return [key, undefined];
    return [key, value];
  })) as Record<OfferPriceKey, number | null | undefined>;
  if (Object.values(prices).some((value) => value === undefined)) return null;
  const activeInr = offerPriceKeys.filter((key) => key.endsWith("_inr")).map((key) => prices[key]).filter((value): value is number => typeof value === "number");
  const activeEur = offerPriceKeys.filter((key) => key.endsWith("_eur")).map((key) => prices[key]).filter((value): value is number => typeof value === "number");
  if (activeInr.length === 0 || activeEur.length === 0) return null;
  return {
    prices: prices as Record<OfferPriceKey, number | null>,
    baseInr: Math.min(...activeInr),
    baseEur: Math.min(...activeEur),
  };
}

function parseOfferLevel(payload: Record<string, unknown>) {
  const allowedLevels = ["beginner_intermediate", "advanced", "multi_level", "other"] as const;
  const offerLevel = payload.offer_level === undefined ? "multi_level" : payload.offer_level;
  if (typeof offerLevel !== "string" || !allowedLevels.includes(offerLevel as typeof allowedLevels[number])) return null;
  const customLevel = typeof payload.offer_level_custom === "string" ? payload.offer_level_custom.trim() : "";
  if (offerLevel !== "other") return { offerLevel, customLevel: "" };

  const range = customLevel.match(/^(A1|A2|B1|B2|C1|C2)-(A1|A2|B1|B2|C1|C2)$/);
  const levels = ["A1", "A2", "B1", "B2", "C1", "C2"];
  if (!range || levels.indexOf(range[1]) >= levels.indexOf(range[2])) return null;
  return { offerLevel, customLevel };
}

function parseGroupMinimums(payload: Record<string, unknown>, offerLevel: string) {
  const legacyMinimum = typeof payload.min_people === "number" ? payload.min_people : 4;
  const beginner = payload.min_people_beginner === undefined ? legacyMinimum : payload.min_people_beginner;
  const advanced = payload.min_people_advanced === undefined ? (legacyMinimum || 3) : payload.min_people_advanced;
  const other = payload.min_people_other === undefined ? legacyMinimum : payload.min_people_other;
  const values = [beginner, advanced, other];
  if (values.some((value) => typeof value !== "number" || !Number.isInteger(value) || value < 1)) return null;
  return {
    beginner: beginner as number,
    advanced: advanced as number,
    other: other as number,
    legacy: offerLevel === "advanced" ? advanced as number : offerLevel === "other" ? other as number : beginner as number,
  };
}

async function readOfferRequest(request: Request): Promise<{ body: Record<string, unknown>; image: OfferImageUpload; photo: OfferImageUpload }> {
  const contentType = request.headers.get("content-type")?.split(";")[0].trim().toLowerCase();
  if (contentType !== "multipart/form-data") {
    return { body: await readJsonBody(request), image: null, photo: null };
  }

  const maxRequestBytes = maxOfferImageBytes * 2 + 32 * 1024;
  const contentLength = Number(request.headers.get("content-length"));
  if (Number.isFinite(contentLength) && contentLength > maxRequestBytes) {
    throw new ApiRequestError("Request body is too large.", 413);
  }

  const formData = await request.formData();
  const rawBody = formData.get("body");
  if (typeof rawBody !== "string" || new TextEncoder().encode(rawBody).byteLength > 16_384) {
    throw new ApiRequestError("Invalid offer data.", 400);
  }

  let body: unknown;
  try {
    body = JSON.parse(rawBody);
  } catch {
    throw new ApiRequestError("Malformed offer data.", 400);
  }
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    throw new ApiRequestError("Invalid offer data.", 400);
  }

  const readFile = async (fieldName: "image" | "photo", allowGif: boolean): Promise<OfferImageUpload> => {
    const file = formData.get(fieldName);
    if (file === null) return null;
    if (!(file instanceof File) || file.size === 0 || file.size > maxOfferImageBytes) {
      throw new ApiRequestError(`${fieldName === "image" ? "GIF" : "Photo"} must be no larger than 5 MB.`, 413);
    }
    const data = Buffer.from(await file.arrayBuffer());
    const mimeType = detectOfferImageType(data);
    if (!mimeType || (file.type && file.type !== mimeType) || (!allowGif && mimeType === "image/gif")) {
      throw new ApiRequestError(fieldName === "image" ? "Upload a valid GIF, JPEG, PNG, or WebP image." : "Upload a JPEG, PNG, or WebP photo.", 400);
    }
    const previewData = fieldName === "image" ? await createOfferImagePreview(data, mimeType) : null;
    return { data, mimeType, previewData };
  };

  const [image, photo] = await Promise.all([readFile("image", true), readFile("photo", false)]);
  return { body: body as Record<string, unknown>, image, photo };
}

function failed(error: unknown) {
  if (error instanceof Error && error.message === "Unauthorized") return NextResponse.json({ error: "Admin sign-in required." }, { status: 401 });
  if (error instanceof ApiRequestError) return NextResponse.json({ error: error.message }, { status: error.status });
  if (error instanceof Error && error.message === "Offer not found.") return NextResponse.json({ error: error.message }, { status: 404 });
  if (error instanceof Error && error.message === "Choose an active group offer.") return NextResponse.json({ error: error.message }, { status: 400 });
  return NextResponse.json({ error: "Unable to save the offer." }, { status: 500 });
}

export async function GET() {
  try {
    await requireAdmin();
    const offers = await listCourseOffers(false);
    let commonContent = {
      group: { fr: [] as string[], en: [] as string[], es: [] as string[] },
      individual: { fr: [] as string[], en: [] as string[], es: [] as string[] },
    };
    try {
      const result = await db.query<{ category: "group" | "individual"; points_fr: string[]; points_en: string[]; points_es: string[] }>(
        "SELECT category, points_fr, points_en, points_es FROM course_offer_common_points",
      );
      for (const row of result.rows) commonContent[row.category] = { fr: row.points_fr ?? [], en: row.points_en ?? [], es: row.points_es ?? [] };
    } catch {}
    if (commonContent.group.fr.length === 0) {
      commonContent.group.fr = ["Un petit groupe : jusqu’à 10 étudiants maximum", "Un groupe = un niveau : jamais de groupe mélangé", "Corrections et conseils personnalisés pendant la séance", "Historique du chat Zoom après chaque cours", "Ressources partagées sur Drive"];
    }
    return NextResponse.json({ offers, commonContent });
  } catch (error) {
    return failed(error);
  }
}

export async function POST(request: Request) {
  try {
    await requireAdmin();
    assertTrustedOrigin(request);
    assertDatabaseConfigured();
    const { body, image, photo } = await readOfferRequest(request);
    const payload = body.offer as Record<string, unknown> | undefined;
    if (!payload || !["individual", "group", "individual_group"].includes(String(payload.category)) || typeof payload.slug !== "string" || typeof payload.name_fr !== "string") {
      return NextResponse.json({ error: "Invalid offer data." }, { status: 400 });
    }
    const category = payload.category as CourseOffer["category"];
    const offerPrices = parseOfferPrices(payload, category);
    if (!offerPrices) return NextResponse.json({ error: "Enter valid INR and EUR prices for each supported course type and difficulty." }, { status: 400 });
    const offerLevel = parseOfferLevel(payload);
    if (!offerLevel) return NextResponse.json({ error: "Choose a valid offer level and range." }, { status: 400 });
    if (payload.skills !== undefined && (!Array.isArray(payload.skills) || !payload.skills.every(isOfferSkill))) {
      return NextResponse.json({ error: "Invalid offer skills." }, { status: 400 });
    }
    const skills = Array.isArray(payload.skills) ? [...new Set(payload.skills)] : [];
    const minPeople = parseGroupMinimums(payload, offerLevel.offerLevel);
    if (!minPeople) {
      return NextResponse.json({ error: "Minimum group size must be a positive whole number." }, { status: 400 });
    }
    const arrays = ["requirements_fr", "requirements_en", "requirements_es", "detail_points_fr", "detail_points_en", "detail_points_es"] as const;
    const values = arrays.map((key) => Array.isArray(payload[key]) ? payload[key] : []);
    const subtitles = [payload.subtitle_fr, payload.subtitle_en, payload.subtitle_es].map((value) => typeof value === "string" ? value : "");
    const finalQuestions = [payload.final_question_fr, payload.final_question_en, payload.final_question_es].map((value) => typeof value === "string" ? value : "");
    const thoughts = [payload.thoughts_fr, payload.thoughts_en].map((value) => Array.isArray(value) ? value.filter((thought): thought is string => typeof thought === "string").map((thought) => thought.trim()).filter(Boolean) : []);
    const { rows } = await db.query(
      `INSERT INTO course_offers (
        slug, category, name_fr, name_en, name_es, subtitle_fr, subtitle_en, subtitle_es,
        description_fr, description_en, description_es,
        price_inr, price_eur, requirements_fr, requirements_en, requirements_es,
        detail_points_fr, detail_points_en, detail_points_es,
        final_question_fr, final_question_en, final_question_es, image_data, image_mime_type, thoughts_fr, thoughts_en, skills, min_people, image_preview_data,
        price_individual_beginner_inr, price_individual_beginner_eur, price_individual_advanced_inr, price_individual_advanced_eur,
        price_group_beginner_inr, price_group_beginner_eur, price_group_advanced_inr, price_group_advanced_eur,
        photo_data, photo_mime_type, description_title_fr, description_title_en, description_title_es,
        offer_level, offer_level_custom, min_people_beginner, min_people_advanced, min_people_other
      ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,$19,$20,$21,$22,$23,$24,$25,$26,$27,$28,$29,$30,$31,$32,$33,$34,$35,$36,$37,$38,$39,$40,$41,$42,$43,$44,$45,$46,$47) RETURNING id`,
      [payload.slug, payload.category, payload.name_fr, payload.name_en ?? "", payload.name_es ?? "", ...subtitles,
        payload.description_fr ?? "", payload.description_en ?? "", payload.description_es ?? "",
        offerPrices.baseInr, offerPrices.baseEur, ...values, ...finalQuestions, image?.data ?? null, image?.mimeType ?? null, ...thoughts, skills, minPeople.legacy, image?.previewData ?? null,
        ...offerPriceKeys.map((key) => offerPrices.prices[key]), photo?.data ?? null, photo?.mimeType ?? null,
        payload.description_title_fr ?? "", payload.description_title_en ?? "", payload.description_title_es ?? "",
        offerLevel.offerLevel, offerLevel.customLevel, minPeople.beginner, minPeople.advanced, minPeople.other],
    );
    const commonGroups = [payload.common_group_fr, payload.common_group_en].map((value) => Array.isArray(value) ? value.filter((item): item is string => typeof item === "string") : []);
    const commonIndividuals = [payload.common_individual_fr, payload.common_individual_en].map((value) => Array.isArray(value) ? value.filter((item): item is string => typeof item === "string") : []);
    await db.query("INSERT INTO course_offer_common_points (category, points_fr, points_en) VALUES ('group',$1,$2), ('individual',$3,$4) ON CONFLICT (category) DO UPDATE SET points_fr=EXCLUDED.points_fr, points_en=EXCLUDED.points_en, updated_at=now()", [...commonGroups, ...commonIndividuals]);
    return NextResponse.json({ id: rows[0].id }, { status: 201 });
  } catch (error) {
    return failed(error);
  }
}

export async function PATCH(request: Request) {
  try {
    await requireAdmin();
    assertTrustedOrigin(request);
    assertDatabaseConfigured();
    const { body, image, photo } = await readOfferRequest(request);
    if (body.action === "save-common") {
      const arrayValue = (value: unknown) => Array.isArray(value)
        ? value.filter((item): item is string => typeof item === "string").map((item) => item.trim()).filter(Boolean)
        : [];
      const commonGroups = [arrayValue(body.common_group_fr), arrayValue(body.common_group_en)];
      const commonIndividuals = [arrayValue(body.common_individual_fr), arrayValue(body.common_individual_en)];
      await db.query("INSERT INTO course_offer_common_points (category, points_fr, points_en) VALUES ('group',$1,$2), ('individual',$3,$4) ON CONFLICT (category) DO UPDATE SET points_fr=EXCLUDED.points_fr, points_en=EXCLUDED.points_en, updated_at=now()", [...commonGroups, ...commonIndividuals]);
      return NextResponse.json({ ok: true });
    }
    if (typeof body.id !== "string") return NextResponse.json({ error: "Offer not found." }, { status: 404 });
    if (body.action === "archive" || body.action === "restore") {
      const isActive = body.action === "restore";
      const client = await db.connect();
      try {
        await client.query("BEGIN");
        const result = await client.query("UPDATE course_offers SET is_active = $1, updated_at = now() WHERE id = $2 RETURNING name_fr", [isActive, body.id]);
        if (!result.rows[0]) throw new Error("Offer not found.");
        if (!isActive) await client.query("UPDATE course_groups SET is_open = false WHERE offer = $1 AND is_open = true", [result.rows[0].name_fr]);
        await client.query("COMMIT");
      } catch (error) {
        await client.query("ROLLBACK");
        throw error;
      } finally {
        client.release();
      }
      return NextResponse.json({ ok: true });
    }

    const payload = body.offer as Record<string, unknown> | undefined;
    if (!payload || !["individual", "group", "individual_group"].includes(String(payload.category))) {
      return NextResponse.json({ error: "Invalid offer data." }, { status: 400 });
    }
    const category = payload.category as CourseOffer["category"];
    const offerPrices = parseOfferPrices(payload, category);
    if (!offerPrices) return NextResponse.json({ error: "Enter valid INR and EUR prices for each supported course type and difficulty." }, { status: 400 });
    const offerLevel = parseOfferLevel(payload);
    if (!offerLevel) return NextResponse.json({ error: "Choose a valid offer level and range." }, { status: 400 });
    if (payload.skills !== undefined && (!Array.isArray(payload.skills) || !payload.skills.every(isOfferSkill))) {
      return NextResponse.json({ error: "Invalid offer skills." }, { status: 400 });
    }
    const skills = Array.isArray(payload.skills) ? [...new Set(payload.skills)] : null;
    const minPeople = parseGroupMinimums(payload, offerLevel.offerLevel);
    if (!minPeople) {
      return NextResponse.json({ error: "Minimum group size must be a positive whole number." }, { status: 400 });
    }
    const subtitles = [payload.subtitle_fr, payload.subtitle_en, payload.subtitle_es].map((value) => typeof value === "string" ? value : "");
    const finalQuestions = [payload.final_question_fr, payload.final_question_en, payload.final_question_es].map((value) => typeof value === "string" ? value : "");
    const thoughts = [payload.thoughts_fr, payload.thoughts_en].map((value) => Array.isArray(value) ? value.filter((thought): thought is string => typeof thought === "string").map((thought) => thought.trim()).filter(Boolean) : null);
    const old = await db.query("SELECT name_fr FROM course_offers WHERE id = $1", [body.id]);
    if (!old.rows[0]) return NextResponse.json({ error: "Offer not found." }, { status: 404 });
    const arrays = ["requirements_fr", "requirements_en", "requirements_es", "detail_points_fr", "detail_points_en", "detail_points_es"] as const;
    const values = arrays.map((key) => Array.isArray(payload[key]) ? payload[key] : []);
    const client = await db.connect();
    try {
      await client.query("BEGIN");
      await client.query(
        `UPDATE course_offers SET category=$1, name_fr=$2, name_en=$3, name_es=$4,
          subtitle_fr=$5, subtitle_en=$6, subtitle_es=$7,
          description_fr=$8, description_en=$9, description_es=$10, price_inr=$11, price_eur=$12,
          requirements_fr=$13, requirements_en=$14, requirements_es=$15,
          detail_points_fr=$16, detail_points_en=$17, detail_points_es=$18,
          final_question_fr=$19, final_question_en=$20, final_question_es=$21,
          image_data=COALESCE($22::bytea, image_data), image_mime_type=COALESCE($23::text, image_mime_type),
          thoughts_fr=COALESCE($25::text[], thoughts_fr), thoughts_en=COALESCE($26::text[], thoughts_en),
          skills=COALESCE($27::text[], skills), min_people=$28,
          image_preview_data=COALESCE($29::bytea, image_preview_data),
          price_individual_beginner_inr=$30, price_individual_beginner_eur=$31,
          price_individual_advanced_inr=$32, price_individual_advanced_eur=$33,
          price_group_beginner_inr=$34, price_group_beginner_eur=$35,
          price_group_advanced_inr=$36, price_group_advanced_eur=$37,
          photo_data=COALESCE($38::bytea, photo_data), photo_mime_type=COALESCE($39::text, photo_mime_type),
          description_title_fr=$40, description_title_en=$41, description_title_es=$42,
          offer_level=$43, offer_level_custom=$44,
          min_people_beginner=$45, min_people_advanced=$46, min_people_other=$47,
          updated_at=now()
         WHERE id=$24`,
        [payload.category, payload.name_fr, payload.name_en ?? "", payload.name_es ?? "", ...subtitles,
          payload.description_fr ?? "", payload.description_en ?? "", payload.description_es ?? "",
          offerPrices.baseInr, offerPrices.baseEur, ...values, ...finalQuestions,
          image?.data ?? null, image?.mimeType ?? null, body.id, ...thoughts, skills, minPeople.legacy, image?.previewData ?? null,
          ...offerPriceKeys.map((key) => offerPrices.prices[key]), photo?.data ?? null, photo?.mimeType ?? null,
          payload.description_title_fr ?? "", payload.description_title_en ?? "", payload.description_title_es ?? "",
          offerLevel.offerLevel, offerLevel.customLevel, minPeople.beginner, minPeople.advanced, minPeople.other],
      );
      if (old.rows[0].name_fr !== payload.name_fr) {
        await client.query("UPDATE course_groups SET offer = $1 WHERE offer = $2", [payload.name_fr, old.rows[0].name_fr]);
      }
      const commonGroups = [payload.common_group_fr, payload.common_group_en].map((value) => Array.isArray(value) ? value.filter((item): item is string => typeof item === "string") : null);
      const commonIndividuals = [payload.common_individual_fr, payload.common_individual_en].map((value) => Array.isArray(value) ? value.filter((item): item is string => typeof item === "string") : null);
      if (commonGroups[0] !== null && commonGroups[1] !== null && commonIndividuals[0] !== null && commonIndividuals[1] !== null) {
        await client.query("INSERT INTO course_offer_common_points (category, points_fr, points_en) VALUES ('group',$1,$2), ('individual',$3,$4) ON CONFLICT (category) DO UPDATE SET points_fr=EXCLUDED.points_fr, points_en=EXCLUDED.points_en, updated_at=now()", [...commonGroups, ...commonIndividuals]);
      }
      await client.query("COMMIT");
    } catch (error) {
      await client.query("ROLLBACK");
      throw error;
    } finally {
      client.release();
    }
    return NextResponse.json({ ok: true });
  } catch (error) {
    return failed(error);
  }
}