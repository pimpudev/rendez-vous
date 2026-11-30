import "server-only";
import type { PoolClient } from "pg";

export class ScheduleConflictError extends Error {}

export async function assertScheduleAvailable(
  client: PoolClient,
  slot: string,
  startsOn: string,
  endsOn: string,
  options: { groupId?: string; courseId?: string; checkClosures?: boolean } = {},
) {
  await client.query("SELECT pg_advisory_xact_lock(hashtext($1))", [slot]);
  const { rows } = await client.query(
    `SELECT 1 FROM course_groups
       WHERE scheduled_slot = $1 AND ($4::uuid IS NULL OR id <> $4)
         AND daterange(starts_on, ends_on, '[]') && daterange($2::date, $3::date, '[]')
     UNION ALL
     SELECT 1 FROM student_courses
       WHERE course_type = 'individual' AND scheduled_slot = $1 AND ($5::uuid IS NULL OR id <> $5)
         AND daterange(scheduled_start_date, scheduled_end_date, '[]') && daterange($2::date, $3::date, '[]')
     UNION ALL
     SELECT 1 FROM teacher_availability_closures
       WHERE $6::boolean AND slot = $1 AND daterange(starts_on, ends_on, '[]') && daterange($2::date, $3::date, '[]')
     LIMIT 1`,
    [slot, startsOn, endsOn, options.groupId ?? null, options.courseId ?? null, options.checkClosures ?? true],
  );
  if (rows.length) throw new ScheduleConflictError("The selected schedule overlaps another course or closure.");
}