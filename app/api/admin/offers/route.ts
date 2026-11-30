import { NextResponse } from "next/server";
import { requireAdmin } from "../../../../lib/auth-guard";
import { assertDatabaseConfigured, db } from "../../../../lib/db";
import { listCourseOffers } from "../../../../lib/course-offers-server";
import { ApiRequestError, readJsonBody } from "../../../../lib/http-security";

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
    return NextResponse.json({ offers: await listCourseOffers(false) });
  } catch (error) {
    return failed(error);
  }
}

export async function POST(request: Request) {
  try {
    await requireAdmin();
    assertDatabaseConfigured();
    const body = await readJsonBody(request);
    const payload = body.offer as Record<string, unknown> | undefined;
    if (!payload || !["individual", "group"].includes(String(payload.category)) || typeof payload.slug !== "string" || typeof payload.name_fr !== "string") {
      return NextResponse.json({ error: "Invalid offer data." }, { status: 400 });
    }
    const arrays = ["requirements_fr", "requirements_en", "requirements_es", "detail_points_fr", "detail_points_en", "detail_points_es"] as const;
    const values = arrays.map((key) => Array.isArray(payload[key]) ? payload[key] : []);
    const { rows } = await db.query(
      `INSERT INTO course_offers (
        slug, category, name_fr, name_en, name_es, description_fr, description_en, description_es,
        price_inr, price_eur, requirements_fr, requirements_en, requirements_es,
        detail_points_fr, detail_points_en, detail_points_es
      ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16) RETURNING id`,
      [payload.slug, payload.category, payload.name_fr, payload.name_en ?? "", payload.name_es ?? "",
        payload.description_fr ?? "", payload.description_en ?? "", payload.description_es ?? "",
        Number(payload.price_inr), Number(payload.price_eur), ...values],
    );
    return NextResponse.json({ id: rows[0].id }, { status: 201 });
  } catch (error) {
    return failed(error);
  }
}

export async function PATCH(request: Request) {
  try {
    await requireAdmin();
    assertDatabaseConfigured();
    const body = await readJsonBody(request);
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
    if (!payload) return NextResponse.json({ error: "Invalid offer data." }, { status: 400 });
    const old = await db.query("SELECT name_fr FROM course_offers WHERE id = $1", [body.id]);
    if (!old.rows[0]) return NextResponse.json({ error: "Offer not found." }, { status: 404 });
    const arrays = ["requirements_fr", "requirements_en", "requirements_es", "detail_points_fr", "detail_points_en", "detail_points_es"] as const;
    const values = arrays.map((key) => Array.isArray(payload[key]) ? payload[key] : []);
    const client = await db.connect();
    try {
      await client.query("BEGIN");
      await client.query(
        `UPDATE course_offers SET category=$1, name_fr=$2, name_en=$3, name_es=$4,
          description_fr=$5, description_en=$6, description_es=$7, price_inr=$8, price_eur=$9,
          requirements_fr=$10, requirements_en=$11, requirements_es=$12,
          detail_points_fr=$13, detail_points_en=$14, detail_points_es=$15, updated_at=now()
         WHERE id=$16`,
        [payload.category, payload.name_fr, payload.name_en ?? "", payload.name_es ?? "",
          payload.description_fr ?? "", payload.description_en ?? "", payload.description_es ?? "",
          Number(payload.price_inr), Number(payload.price_eur), ...values, body.id],
      );
      if (old.rows[0].name_fr !== payload.name_fr) {
        await client.query("UPDATE course_groups SET offer = $1 WHERE offer = $2", [payload.name_fr, old.rows[0].name_fr]);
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