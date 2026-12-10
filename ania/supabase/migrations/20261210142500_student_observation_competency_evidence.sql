alter table public.ania_student_observations
  add column if not exists competency_id uuid
  references public.ania_competencies(id) on delete set null;

create index if not exists ania_student_observations_competency_idx
  on public.ania_student_observations (institution_id, competency_id)
  where competency_id is not null;

create or replace function private.validate_ania_student_observation_competency()
returns trigger
language plpgsql
security invoker
set search_path = public, private, pg_temp
as $function$
declare
  competency_matches boolean;
begin
  if new.competency_id is null then
    return new;
  end if;

  select exists (
    select 1
    from public.ania_competencies c
    where c.id = new.competency_id
      and c.institution_id = new.institution_id
      and c.academic_year_id = new.academic_year_id
      and c.academic_group_id = new.academic_group_id
      and (new.subject_id is null or c.subject_id = new.subject_id)
      and (new.assignment_id is null or c.assignment_id is null or c.assignment_id = new.assignment_id)
  ) into competency_matches;

  if not competency_matches then
    raise exception 'La competencia debe corresponder a la institución, año, grupo y asignatura del seguimiento.'
      using errcode = '23514';
  end if;

  return new;
end;
$function$;

drop trigger if exists ania_student_observations_competency_guard on public.ania_student_observations;
create trigger ania_student_observations_competency_guard
before insert or update of institution_id, academic_year_id, academic_group_id, subject_id, assignment_id, competency_id
on public.ania_student_observations
for each row execute function private.validate_ania_student_observation_competency();

revoke all on function private.validate_ania_student_observation_competency() from public;
