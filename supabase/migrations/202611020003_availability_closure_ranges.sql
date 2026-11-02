create table if not exists public.teacher_availability_closures (
  id uuid primary key default gen_random_uuid(),
  slot text not null references public.teacher_availability_slots(slot) on delete cascade,
  starts_on date not null,
  ends_on date not null,
  created_at timestamptz not null default now(),
  check (starts_on <= ends_on),
  unique (slot, starts_on, ends_on)
);

alter table public.teacher_availability_closures enable row level security;
drop policy if exists "Admins can manage teacher availability closures" on public.teacher_availability_closures;
create policy "Admins can manage teacher availability closures"
  on public.teacher_availability_closures for all to authenticated
  using ((select public.is_admin()))
  with check ((select public.is_admin()));
grant select, insert, update, delete on public.teacher_availability_closures to authenticated;

create or replace function public.admin_close_teacher_availability(
  p_slot text,
  p_starts_on date,
  p_ends_on date
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  availability_start date;
  availability_end date;
  closure_start date;
  closure_end date;
  new_closure_id uuid;
  closure_period daterange;
begin
  if not public.is_admin() then
    raise exception 'Administrator access required';
  end if;
  if p_slot is null or btrim(p_slot) = '' or p_starts_on is null or p_ends_on is null or p_ends_on < p_starts_on then
    raise exception 'Choose a valid slot and closure period';
  end if;

  perform pg_advisory_xact_lock(hashtextextended(p_slot, 0));
  select starts_on, ends_on into availability_start, availability_end
  from public.teacher_availability_slots where slot = p_slot for update;
  if not found then
    raise exception 'This slot is not open';
  end if;

  closure_start := case when availability_start is null then p_starts_on else greatest(p_starts_on, availability_start) end;
  closure_end := case when availability_end is null then p_ends_on else least(p_ends_on, availability_end) end;
  if closure_end < closure_start then
    raise exception 'The selected closure is outside the open period';
  end if;
  closure_period := daterange(closure_start, closure_end, '[]');

  if exists (
    select 1 from public.student_courses
    where course_type = 'individual'
      and scheduled_slot = p_slot
      and daterange(scheduled_start_date, scheduled_end_date, '[]') && closure_period
  ) or exists (
    select 1 from public.course_groups
    where scheduled_slot = p_slot
      and daterange(starts_on, ends_on, '[]') && closure_period
  ) then
    raise exception 'The closure overlaps a scheduled course';
  end if;

  insert into public.teacher_availability_closures (slot, starts_on, ends_on)
  values (p_slot, closure_start, closure_end)
  on conflict (slot, starts_on, ends_on) do update set ends_on = excluded.ends_on
  returning id into new_closure_id;
  return new_closure_id;
end;
$$;

create or replace function public.admin_open_teacher_availability(
  p_slot text,
  p_starts_on date,
  p_ends_on date
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  availability_start date;
  availability_end date;
  closure_row public.teacher_availability_closures%rowtype;
begin
  if not public.is_admin() then
    raise exception 'Administrator access required';
  end if;
  if p_slot is null or btrim(p_slot) = '' or p_starts_on is null or p_ends_on is null or p_ends_on < p_starts_on then
    raise exception 'Choose a valid slot and opening period';
  end if;

  perform pg_advisory_xact_lock(hashtextextended(p_slot, 0));
  select starts_on, ends_on into availability_start, availability_end
  from public.teacher_availability_slots where slot = p_slot for update;

  if not found then
    insert into public.teacher_availability_slots (course_type, slot, starts_on, ends_on)
    values ('individual', p_slot, p_starts_on, p_ends_on);
  else
    if (availability_start is not null and p_starts_on < availability_start)
      or (availability_end is not null and p_ends_on > availability_end) then
      update public.teacher_availability_slots
      set starts_on = case when availability_start is null then null else least(availability_start, p_starts_on) end,
          ends_on = case when availability_end is null then null else greatest(availability_end, p_ends_on) end
      where slot = p_slot;
    end if;
  end if;

  for closure_row in
    select * from public.teacher_availability_closures
    where slot = p_slot and daterange(starts_on, ends_on, '[]') && daterange(p_starts_on, p_ends_on, '[]')
    for update
  loop
    if closure_row.starts_on < p_starts_on and closure_row.ends_on > p_ends_on then
      update public.teacher_availability_closures
      set ends_on = p_starts_on - 1
      where id = closure_row.id;
      insert into public.teacher_availability_closures (slot, starts_on, ends_on)
      values (p_slot, p_ends_on + 1, closure_row.ends_on);
    elsif closure_row.starts_on < p_starts_on then
      update public.teacher_availability_closures
      set ends_on = p_starts_on - 1
      where id = closure_row.id;
    elsif closure_row.ends_on > p_ends_on then
      update public.teacher_availability_closures
      set starts_on = p_ends_on + 1
      where id = closure_row.id;
    else
      delete from public.teacher_availability_closures where id = closure_row.id;
    end if;
  end loop;
end;
$$;

create or replace function public.prevent_scheduled_course_during_closure()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  schedule_slot text;
  schedule_period daterange;
begin
  if tg_table_name = 'student_courses' then
    if new.course_type <> 'individual' then return new; end if;
    schedule_slot := new.scheduled_slot;
    schedule_period := daterange(new.scheduled_start_date, new.scheduled_end_date, '[]');
  else
    schedule_slot := new.scheduled_slot;
    schedule_period := daterange(new.starts_on, new.ends_on, '[]');
  end if;

  if schedule_slot is not null and exists (
    select 1 from public.teacher_availability_closures
    where slot = schedule_slot and daterange(starts_on, ends_on, '[]') && schedule_period
  ) then
    raise exception 'The scheduled course overlaps a closed availability period';
  end if;
  return new;
end;
$$;

drop trigger if exists prevent_scheduled_course_during_closure on public.student_courses;
create trigger prevent_scheduled_course_during_closure
  before insert or update of scheduled_slot, course_type, scheduled_start_date, scheduled_end_date
  on public.student_courses
  for each row execute function public.prevent_scheduled_course_during_closure();

drop trigger if exists prevent_group_during_availability_closure on public.course_groups;
create trigger prevent_group_during_availability_closure
  before insert or update of scheduled_slot, starts_on, ends_on
  on public.course_groups
  for each row execute function public.prevent_scheduled_course_during_closure();

revoke all on function public.admin_close_teacher_availability(text, date, date) from public;
revoke all on function public.admin_open_teacher_availability(text, date, date) from public;
grant execute on function public.admin_close_teacher_availability(text, date, date) to authenticated;
grant execute on function public.admin_open_teacher_availability(text, date, date) to authenticated;
