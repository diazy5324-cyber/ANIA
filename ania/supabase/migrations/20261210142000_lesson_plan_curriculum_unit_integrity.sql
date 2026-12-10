create or replace function private.validate_ania_lesson_plan_curriculum()
returns trigger
language plpgsql
security invoker
set search_path = public, private, pg_temp
as $function$
declare
  unit_matches boolean;
begin
  if new.area_plan_unit_id is null then
    return new;
  end if;

  select exists (
    select 1
    from public.ania_area_plan_units u
    join public.ania_area_plans p
      on p.id = u.plan_id
     and p.institution_id = u.institution_id
    where u.id = new.area_plan_unit_id
      and u.institution_id = new.institution_id
      and p.academic_year_id = new.academic_year_id
      and p.academic_group_id = new.academic_group_id
      and p.subject_id = new.subject_id
      and (u.grading_period_id is null or u.grading_period_id = new.grading_period_id)
  ) into unit_matches;

  if not unit_matches then
    raise exception 'La unidad curricular debe pertenecer a la misma institución, año, grupo, asignatura y periodo de la clase.'
      using errcode = '23514';
  end if;

  return new;
end;
$function$;

drop trigger if exists ania_lesson_plans_curriculum_guard on public.ania_lesson_plans;
create trigger ania_lesson_plans_curriculum_guard
before insert or update of institution_id, academic_year_id, academic_group_id, subject_id, grading_period_id, area_plan_unit_id
on public.ania_lesson_plans
for each row execute function private.validate_ania_lesson_plan_curriculum();

revoke all on function private.validate_ania_lesson_plan_curriculum() from public;
