delete from public.teacher_availability_slots as available
using public.course_groups as scheduled_group
where scheduled_group.scheduled_slot is not null
  and available.slot = scheduled_group.scheduled_slot;

create or replace function public.close_group_schedule_availability()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.scheduled_slot is not null then
    delete from public.teacher_availability_slots
    where slot = new.scheduled_slot;
  end if;
  return new;
end;
$$;

drop trigger if exists close_group_schedule_availability on public.course_groups;
create trigger close_group_schedule_availability
  after insert or update of scheduled_slot on public.course_groups
  for each row execute function public.close_group_schedule_availability();

do $$
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime')
    and not exists (
      select 1 from pg_publication_tables
      where pubname = 'supabase_realtime'
        and schemaname = 'public'
        and tablename = 'course_groups'
    ) then
    alter publication supabase_realtime add table public.course_groups;
  end if;
end;
$$;