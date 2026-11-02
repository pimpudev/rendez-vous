create or replace function public.admin_set_individual_course_period(
  p_course_id uuid,
  p_scheduled_slot text,
  p_starts_on date,
  p_ends_on date
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  course_row public.student_courses%rowtype;
begin
  if not public.is_admin() then
    raise exception 'Administrator access required';
  end if;
  if p_scheduled_slot is null or btrim(p_scheduled_slot) = '' or p_starts_on is null or p_ends_on is null or p_ends_on < p_starts_on then
    raise exception 'Choose a slot and a valid course period';
  end if;

  select * into course_row
  from public.student_courses
  where id = p_course_id and course_type = 'individual'
  for update;

  if not found then
    raise exception 'Individual course was not found';
  end if;
  if course_row.scheduled_slot is null and not (p_scheduled_slot = any(coalesce(course_row.availability_slots, array[]::text[]))) then
    raise exception 'Choose one of the proposed availability slots';
  end if;

  update public.student_courses
  set scheduled_slot = p_scheduled_slot,
      scheduled_start_date = p_starts_on,
      scheduled_end_date = p_ends_on
  where id = p_course_id;
end;
$$;

revoke all on function public.admin_set_individual_course_period(uuid, text, date, date) from public;
grant execute on function public.admin_set_individual_course_period(uuid, text, date, date) to authenticated;