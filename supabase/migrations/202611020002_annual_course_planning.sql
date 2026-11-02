alter table public.teacher_availability_slots
  add column if not exists starts_on date,
  add column if not exists ends_on date;

alter table public.student_courses
  add column if not exists scheduled_start_date date,
  add column if not exists scheduled_end_date date;

alter table public.course_groups
  add column if not exists starts_on date,
  add column if not exists ends_on date;

with parsed_schedules as (
  select id, regexp_match(
    schedule_description,
    '(Lundi|Mardi|Mercredi|Jeudi|Vendredi|Samedi|Dimanche)[[:space:]]+(de[[:space:]]+)?([0-2]?[0-9])([[:space:]]*[:h][[:space:]]*([0-5]?[0-9]))?[[:space:]]*(à|[-–])[[:space:]]*([0-2]?[0-9])([[:space:]]*[:h][[:space:]]*([0-5]?[0-9]))?'
  ) as parts
  from public.course_groups
  where scheduled_slot is null
)
update public.course_groups as groups
set scheduled_slot = parsed.parts[1] || ' '
  || lpad(parsed.parts[3], 2, '0') || ':' || lpad(coalesce(nullif(parsed.parts[5], ''), '0'), 2, '0')
  || '–' || lpad(parsed.parts[7], 2, '0') || ':' || lpad(coalesce(nullif(parsed.parts[9], ''), '0'), 2, '0')
from parsed_schedules as parsed
where groups.id = parsed.id and parsed.parts is not null;

do $$
begin
  if not exists (select 1 from pg_constraint where conrelid = 'public.teacher_availability_slots'::regclass and conname = 'teacher_availability_period_check') then
    alter table public.teacher_availability_slots add constraint teacher_availability_period_check
      check ((starts_on is null and ends_on is null) or (starts_on is not null and ends_on is not null and starts_on <= ends_on));
  end if;
  if not exists (select 1 from pg_constraint where conrelid = 'public.student_courses'::regclass and conname = 'student_courses_schedule_period_check') then
    alter table public.student_courses add constraint student_courses_schedule_period_check
      check ((scheduled_start_date is null and scheduled_end_date is null) or (scheduled_start_date is not null and scheduled_end_date is not null and scheduled_start_date <= scheduled_end_date));
  end if;
  if not exists (select 1 from pg_constraint where conrelid = 'public.course_groups'::regclass and conname = 'course_groups_schedule_period_check') then
    alter table public.course_groups add constraint course_groups_schedule_period_check
      check ((starts_on is null and ends_on is null) or (starts_on is not null and ends_on is not null and starts_on <= ends_on));
  end if;
end;
$$;

create or replace function public.prevent_course_schedule_overlap()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  new_period daterange;
  schedule_slot text;
begin
  if tg_table_name = 'teacher_availability_slots' then
    schedule_slot := new.slot;
    new_period := daterange(new.starts_on, new.ends_on, '[]');
  elsif tg_table_name = 'student_courses' then
    schedule_slot := new.scheduled_slot;
    new_period := daterange(new.scheduled_start_date, new.scheduled_end_date, '[]');
  else
    schedule_slot := new.scheduled_slot;
    new_period := daterange(new.starts_on, new.ends_on, '[]');
  end if;

  if schedule_slot is null or btrim(schedule_slot) = '' then
    return new;
  end if;

  perform pg_advisory_xact_lock(hashtextextended(schedule_slot, 0));

  if tg_table_name = 'course_groups' then
    if exists (
      select 1 from public.student_courses
      where course_type = 'individual'
        and scheduled_slot = schedule_slot
        and daterange(scheduled_start_date, scheduled_end_date, '[]') && new_period
    ) or exists (
      select 1 from public.course_groups
      where id <> new.id
        and scheduled_slot = schedule_slot
        and daterange(starts_on, ends_on, '[]') && new_period
    ) then
      raise exception 'The selected schedule overlaps another course';
    end if;
  elsif tg_table_name = 'student_courses' and new.course_type = 'individual' then
    if exists (
      select 1 from public.course_groups
      where scheduled_slot = schedule_slot
        and daterange(starts_on, ends_on, '[]') && new_period
    ) or exists (
      select 1 from public.student_courses
      where id <> new.id
        and course_type = 'individual'
        and scheduled_slot = schedule_slot
        and daterange(scheduled_start_date, scheduled_end_date, '[]') && new_period
    ) then
      raise exception 'The selected schedule overlaps another course';
    end if;
  elsif tg_table_name = 'teacher_availability_slots' then
    if exists (
      select 1 from public.course_groups
      where scheduled_slot = schedule_slot
        and daterange(starts_on, ends_on, '[]') && new_period
    ) or exists (
      select 1 from public.student_courses
      where course_type = 'individual'
        and scheduled_slot = schedule_slot
        and daterange(scheduled_start_date, scheduled_end_date, '[]') && new_period
    ) then
      raise exception 'The selected availability overlaps a scheduled course';
    end if;
  end if;

  return new;
end;
$$;

drop trigger if exists prevent_group_schedule_overlap on public.course_groups;
create trigger prevent_group_schedule_overlap
  before insert or update of scheduled_slot, starts_on, ends_on on public.course_groups
  for each row execute function public.prevent_course_schedule_overlap();

drop trigger if exists prevent_individual_schedule_overlap on public.student_courses;
create trigger prevent_individual_schedule_overlap
  before insert or update of scheduled_slot, course_type, scheduled_start_date, scheduled_end_date on public.student_courses
  for each row execute function public.prevent_course_schedule_overlap();

drop trigger if exists prevent_availability_schedule_overlap on public.teacher_availability_slots;
create trigger prevent_availability_schedule_overlap
  before insert or update of slot, starts_on, ends_on on public.teacher_availability_slots
  for each row execute function public.prevent_course_schedule_overlap();

grant update on public.teacher_availability_slots to authenticated;

drop function if exists public.create_admin_course_group(text, text, text, text, text);

create or replace function public.create_admin_course_group(
  p_offer text,
  p_group_name text,
  p_level_min text,
  p_level_max text,
  p_scheduled_slot text,
  p_starts_on date,
  p_ends_on date
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  new_group_id uuid;
begin
  if not public.is_admin() then
    raise exception 'Administrator access required';
  end if;
  if not exists (select 1 from public.course_offers where category = 'group' and is_active = true and name_fr = p_offer) then
    raise exception 'Choose an active group offer';
  end if;
  if p_scheduled_slot is null or btrim(p_scheduled_slot) = '' or p_starts_on is null or p_ends_on is null or p_ends_on < p_starts_on then
    raise exception 'Choose a schedule and a valid date period';
  end if;
  if array_position(array['COMPLETE BEGINNER', 'A1', 'A2', 'B1', 'B2', 'C1', 'C2']::text[], p_level_min) is null
    or array_position(array['COMPLETE BEGINNER', 'A1', 'A2', 'B1', 'B2', 'C1', 'C2']::text[], p_level_max) is null
    or array_position(array['COMPLETE BEGINNER', 'A1', 'A2', 'B1', 'B2', 'C1', 'C2']::text[], p_level_min)
      > array_position(array['COMPLETE BEGINNER', 'A1', 'A2', 'B1', 'B2', 'C1', 'C2']::text[], p_level_max) then
    raise exception 'Choose a valid level interval';
  end if;

  insert into public.course_groups (offer, group_name, schedule_description, scheduled_slot, level_min, level_max, starts_on, ends_on, is_open)
  values (p_offer, btrim(p_group_name), p_scheduled_slot, p_scheduled_slot, p_level_min, p_level_max, p_starts_on, p_ends_on, true)
  returning id into new_group_id;
  return new_group_id;
end;
$$;

create or replace function public.finalize_reservation(
  p_reservation_id uuid,
  p_scheduled_slot text,
  p_starts_on date,
  p_ends_on date
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  reservation_row public.reservations%rowtype;
  student_course_id uuid;
  group_starts_on date;
  group_ends_on date;
begin
  if not public.is_admin() then
    raise exception 'Administrator access required';
  end if;
  select * into reservation_row from public.reservations
    where id = p_reservation_id and is_demo = false for update;
  if not found then raise exception 'Reservation was not found'; end if;
  if reservation_row.student_status = 'enrolled' then raise exception 'Reservation is already finalized'; end if;

  if reservation_row.registration_type = 1 then
    if p_scheduled_slot is null or not (p_scheduled_slot = any(coalesce(reservation_row.availability_slots, array[]::text[]))) then
      raise exception 'Choose one of the student’s proposed availability slots';
    end if;
    if p_starts_on is null or p_ends_on is null or p_ends_on < p_starts_on then
      raise exception 'Choose a valid course date period';
    end if;
    perform 1 from public.teacher_availability_slots
      where slot = p_scheduled_slot
        and (starts_on is null or starts_on <= p_starts_on)
        and (ends_on is null or ends_on >= p_ends_on)
      for update;
    if not found then raise exception 'The selected slot is not open for the entire course period'; end if;
  elsif reservation_row.registration_type = 2 then
    select starts_on, ends_on into group_starts_on, group_ends_on
      from public.course_groups
      where id = reservation_row.selected_group_id and offer = reservation_row.offer and is_open = true;
    if not found then raise exception 'The selected group is no longer open'; end if;
  elsif p_scheduled_slot is not null or p_starts_on is not null or p_ends_on is not null then
    raise exception 'Only a scheduled course can have a fixed slot and period';
  end if;

  insert into public.student_courses (
    student_email, first_name, last_name, course_type, offer, offer_details,
    availability_slots, selected_group_id, comment, source_registration_id,
    scheduled_slot, scheduled_start_date, scheduled_end_date
  ) values (
    lower(btrim(reservation_row.email)), reservation_row.first_name, reservation_row.last_name,
    case when reservation_row.registration_type = 1 then 'individual' else 'group' end,
    reservation_row.offer, reservation_row.offer_details, reservation_row.availability_slots,
    reservation_row.selected_group_id, reservation_row.comment, reservation_row.id,
    p_scheduled_slot,
    case when reservation_row.registration_type = 1 then p_starts_on else group_starts_on end,
    case when reservation_row.registration_type = 1 then p_ends_on else group_ends_on end
  ) returning id into student_course_id;

  if p_scheduled_slot is not null then
    delete from public.teacher_availability_slots where slot = p_scheduled_slot;
  end if;
  delete from public.reservations where id = reservation_row.id;
  return student_course_id;
end;
$$;

revoke all on function public.create_admin_course_group(text, text, text, text, text, date, date) from public;
grant execute on function public.create_admin_course_group(text, text, text, text, text, date, date) to authenticated;
drop function if exists public.finalize_reservation(uuid, text);
revoke all on function public.finalize_reservation(uuid, text, date, date) from public;
grant execute on function public.finalize_reservation(uuid, text, date, date) to authenticated;