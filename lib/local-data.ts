import "server-only";
import { assertDatabaseConfigured, db } from "./db";

const validLevels = new Set(["COMPLETE BEGINNER", "A1", "A2", "B1", "B2", "C1", "C2"]);

export class ReservationInputError extends Error {}
export class ReservationRateLimitError extends Error {}

export async function getOpenGroups(offer: string) {
  assertDatabaseConfigured();
  const { rows } = await db.query(
    `SELECT g.id, g.offer, g.group_name, g.schedule_description, g.starts_on, g.ends_on
     FROM course_groups g
     WHERE offer = $1 AND g.is_open = true AND g.status IN ('waiting_paiements', 'started')
       AND (SELECT count(*) FROM course_group_members m WHERE m.group_id = g.id) < 8
     ORDER BY g.created_at ASC`,
    [offer],
  );
  return rows;
}

export async function getOpenAvailability() {
  assertDatabaseConfigured();
  const [slots, closures, individualCourses, scheduledGroups] = await Promise.all([
    db.query("SELECT slot, NULL::text AS starts_on, NULL::text AS ends_on FROM teacher_availability_slots ORDER BY slot"),
    db.query("SELECT slot, NULL::text AS starts_on, NULL::text AS ends_on FROM teacher_availability_closures WHERE false"),
    db.query(`SELECT scheduled_slot, scheduled_start_date, scheduled_end_date
      FROM student_courses WHERE course_type = 'individual' AND scheduled_slot IS NOT NULL`),
    db.query(`SELECT scheduled_slot, schedule_description, starts_on, ends_on
      FROM course_groups WHERE status IN ('started', 'full')`),
  ]);

  const allWeekdays = ["Lundi", "Mardi", "Mercredi", "Jeudi", "Vendredi", "Samedi", "Dimanche"];
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const mondayOffset = (today.getDay() + 6) % 7;
  const weekStart = new Date(today.getFullYear(), today.getMonth(), today.getDate() - mondayOffset);
  const weekEnd = new Date(weekStart.getFullYear(), weekStart.getMonth(), weekStart.getDate() + 6);
  const weekStartKey = `${weekStart.getFullYear()}-${String(weekStart.getMonth() + 1).padStart(2, "0")}-${String(weekStart.getDate()).padStart(2, "0")}`;
  const weekEndKey = `${weekEnd.getFullYear()}-${String(weekEnd.getMonth() + 1).padStart(2, "0")}-${String(weekEnd.getDate()).padStart(2, "0")}`;

  const blockedSlots = new Set<string>();
  for (const closure of closures.rows) {
    blockedSlots.add(String(closure.slot));
  }
  for (const course of individualCourses.rows) {
    const start = course.scheduled_start_date ? String(course.scheduled_start_date).slice(0, 10) : null;
    const end = course.scheduled_end_date ? String(course.scheduled_end_date).slice(0, 10) : null;
    if ((!start || !end) || (start <= weekEndKey && end >= weekStartKey)) blockedSlots.add(String(course.scheduled_slot));
  }
  for (const group of scheduledGroups.rows) {
    const start = group.starts_on ? String(group.starts_on).slice(0, 10) : null;
    const end = group.ends_on ? String(group.ends_on).slice(0, 10) : null;
    if (start && end && (start > weekEndKey || end < weekStartKey)) continue;
    const schedule = String(group.scheduled_slot || group.schedule_description || "");
    const day = allWeekdays.find((weekday) => schedule.startsWith(`${weekday} `));
    if (!day) continue;
    const times = Array.from(schedule.matchAll(/(\d{1,2})(?::([0-5]\d)|\s*h(?:\s*([0-5]?\d))?)/gi));
    if (times.length < 2) continue;
    const toMinutes = (match: RegExpMatchArray) => Number(match[1]) * 60 + Number(match[2] ?? match[3] ?? 0);
    const groupStart = toMinutes(times[0]);
    const groupEnd = toMinutes(times[1]);
    for (let hour = 10; hour < 20; hour++) {
      const slotStart = hour * 60;
      const slotEnd = (hour + 1) * 60;
      if (slotStart < groupEnd && slotEnd > groupStart) {
        blockedSlots.add(`${day} ${String(hour).padStart(2, "0")}:00–${String(hour + 1).padStart(2, "0")}:00`);
      }
    }
  }

  return slots.rows
    .map((row) => String(row.slot))
    .filter((slot) => !blockedSlots.has(slot))
    .sort((a, b) => a.localeCompare(b, "fr"));
}

export async function submitReservation(input: unknown) {
  assertDatabaseConfigured();
  if (!input || typeof input !== "object" || Array.isArray(input)) {
    throw new ReservationInputError("Données de réservation invalides.");
  }

  const payload = input as Record<string, unknown>;
  const firstName = typeof payload.first_name === "string" ? payload.first_name.trim() : "";
  const lastName = typeof payload.last_name === "string" ? payload.last_name.trim() : "";
  const email = typeof payload.email === "string" ? payload.email.trim().toLowerCase() : "";
  const level = typeof payload.french_level === "string" ? payload.french_level.trim() : "";
  const offer = typeof payload.offer === "string" ? payload.offer.trim() : "";
  const offerDifficulty = payload.offer_difficulty === undefined ? "beginner" : payload.offer_difficulty;
  const comment = typeof payload.comment === "string" ? payload.comment.trim() : "";
  const registrationType = payload.registration_type;
  const selectedGroupId = typeof payload.selected_group_id === "string" ? payload.selected_group_id : null;
  const availabilitySlots = Array.isArray(payload.availability_slots)
    ? [...new Set(payload.availability_slots.filter((slot): slot is string => typeof slot === "string"))]
    : [];

  if (!firstName || !offer || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw new ReservationInputError("Renseignez un nom et une adresse e-mail valides.");
  }
  if (firstName.length > 100 || lastName.length > 100 || email.length > 254 || offer.length > 200 || comment.length > 4000) {
    throw new ReservationInputError("Un ou plusieurs champs dépassent la longueur autorisée.");
  }
  if (!validLevels.has(level) && level !== "NIVEAU INCONNU") throw new ReservationInputError("Choisissez un niveau de français valide.");
  if (offerDifficulty !== "beginner" && offerDifficulty !== "advanced") {
    throw new ReservationInputError("Choisissez une difficulté valide.");
  }
  const beginnerLevels = new Set(["COMPLETE BEGINNER", "A1", "A2", "B1"]);
  const advancedLevels = new Set(["B2", "C1", "C2"]);
  if (level !== "NIVEAU INCONNU" && ((offerDifficulty === "beginner" && !beginnerLevels.has(level)) || (offerDifficulty === "advanced" && !advancedLevels.has(level)))) {
    throw new ReservationInputError("Le niveau choisi ne correspond pas à la difficulté sélectionnée.");
  }
  if (registrationType !== 1 && registrationType !== 2 && registrationType !== 3) {
    throw new ReservationInputError("Type de réservation invalide.");
  }
  if (registrationType === 2 && (!selectedGroupId || !/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(selectedGroupId))) {
    throw new ReservationInputError("Choisissez un groupe ouvert valide.");
  }
  if (availabilitySlots.length > 35 || availabilitySlots.some((slot) => slot.length > 80)) {
    throw new ReservationInputError("Les disponibilités sélectionnées sont invalides.");
  }
  if (registrationType !== 2 && availabilitySlots.length === 0) {
    throw new ReservationInputError("Sélectionnez au moins un créneau disponible.");
  }

  const limit = await db.query(
    `INSERT INTO public_request_limits (scope, key_hash, count, window_started_at)
     VALUES ('reservation', encode(digest(lower(btrim($1)), 'sha256'), 'hex'), 1, now())
     ON CONFLICT (scope, key_hash) DO UPDATE
     SET count = CASE
           WHEN public_request_limits.window_started_at < now() - interval '10 minutes' THEN 1
           ELSE public_request_limits.count + 1
         END,
         window_started_at = CASE
           WHEN public_request_limits.window_started_at < now() - interval '10 minutes' THEN now()
           ELSE public_request_limits.window_started_at
         END
     RETURNING count`,
    [email],
  );
  const limitCount = limit.rows[0]?.count;
  if (typeof limitCount === "number" && limitCount > 5) {
    throw new ReservationRateLimitError("Too many reservation requests.");
  }

  const client = await db.connect();
  try {
    await client.query("BEGIN");

    const expectedCategories = registrationType === 1 ? ["individual", "individual_group"] : ["group", "individual_group"];
    const offerResult = await client.query<{ offer_level: string; offer_level_custom: string }>(
      "SELECT offer_level, offer_level_custom FROM course_offers WHERE name_fr = $1 AND category = ANY($2::text[]) AND is_active = true LIMIT 1",
      [offer, expectedCategories],
    );
    if (offerResult.rowCount === 0) throw new ReservationInputError("Ce cours n’est plus disponible.");
    if (level !== "NIVEAU INCONNU") {
      const offerLevel = offerResult.rows[0].offer_level;
      const offerLevelCustom = offerResult.rows[0].offer_level_custom;
      if (offerLevel === "beginner_intermediate" && !beginnerLevels.has(level)) {
        throw new ReservationInputError("Cette offre est réservée aux niveaux débutant et intermédiaire.");
      }
      if (offerLevel === "advanced" && !advancedLevels.has(level)) {
        throw new ReservationInputError("Cette offre est réservée aux niveaux avancés.");
      }
      if (offerLevel === "other") {
        const range = offerLevelCustom.match(/^(A1|A2|B1|B2|C1|C2)-(A1|A2|B1|B2|C1|C2)$/);
        const levels = ["COMPLETE BEGINNER", "A1", "A2", "B1", "B2", "C1", "C2"];
        const levelIndex = levels.indexOf(level);
        const startIndex = range ? levels.indexOf(range[1]) : -1;
        const endIndex = range ? levels.indexOf(range[2]) : -1;
        if (!range || levelIndex < startIndex || levelIndex > endIndex) {
          throw new ReservationInputError("Le niveau choisi n’est pas inclus dans cette offre.");
        }
      }
    }

    let offerDetails: string;
    if (registrationType === 2) {
      if (!selectedGroupId) throw new ReservationInputError("Choisissez un groupe ouvert.");
      const groupResult = await client.query(
        `SELECT group_name, schedule_description FROM course_groups g
         WHERE id = $1 AND offer = $2 AND is_open = true AND status IN ('waiting_paiements', 'started')
           AND (SELECT count(*) FROM course_group_members m WHERE m.group_id = g.id) < 8
         FOR UPDATE`,
        [selectedGroupId, offer],
      );
      if (groupResult.rowCount === 0) throw new ReservationInputError("Ce groupe n’est plus ouvert.");
      offerDetails = `Groupe ${groupResult.rows[0].group_name} – ${groupResult.rows[0].schedule_description}`;
    } else {
      if (selectedGroupId) throw new ReservationInputError("La réservation sélectionnée est invalide.");
      const openSlots = await getOpenAvailability();
      if (availabilitySlots.some((slot) => !openSlots.includes(slot))) {
        throw new ReservationInputError("Un ou plusieurs créneaux ne sont plus disponibles.");
      }
      offerDetails = `Disponibilités : ${availabilitySlots.join(" ; ")}`;
    }

    const courseType = registrationType === 1 ? "individual" : "group";
    const studentStatus = "waiting_list";
    const { rows } = await client.query(
      `INSERT INTO reservations (
        first_name, last_name, email, french_level, french_levels, offer, interests,
        offer_difficulty, offer_details, availability_slots, registration_type, course_type,
        student_status, selected_group_id, comment
      ) VALUES ($1, $2, $3, $4, ARRAY[$4]::text[], $5, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14)
      RETURNING id`,
      [firstName, lastName, email, level, offer, offerDifficulty, offerDetails, availabilitySlots, registrationType, courseType, studentStatus, selectedGroupId, comment],
    );

    await client.query("COMMIT");
    return rows[0].id as string;
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
}