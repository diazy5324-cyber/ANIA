
-- ANIA: secure per-criterion rubric scores for published assessments.
create table if not exists public.ania_rubric_scores (
 id uuid primary key default gen_random_uuid(),
 institution_id uuid not null references public.ania_institutions(id) on delete cascade,
 assessment_id uuid not null references public.ania_assessments(id) on delete cascade,
 rubric_id uuid not null references public.ania_rubrics(id) on delete restrict,
 enrollment_id uuid not null references public.ania_enrollments(id) on delete restrict,
 criterion_id uuid not null references public.ania_rubric_criteria(id) on delete restrict,
 level_key text not null,
 score numeric(10,3) not null check(score >= 0),
 feedback text not null default '',
 graded_by uuid not null references auth.users(id) on delete restrict,
 graded_at timestamptz not null default now(),
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now(),
 constraint ania_rubric_scores_once unique(assessment_id,enrollment_id,criterion_id)
);
create index if not exists ania_rubric_scores_institution_assessment_idx
 on public.ania_rubric_scores(institution_id,assessment_id,enrollment_id);
alter table public.ania_rubric_scores enable row level security;
revoke all on public.ania_rubric_scores from anon,public;
grant select,insert,update on public.ania_rubric_scores to authenticated;
drop policy if exists ania_rubric_scores_read on public.ania_rubric_scores;
create policy ania_rubric_scores_read on public.ania_rubric_scores
 for select to authenticated using (
  private.has_permission(institution_id,'grades.read.institution')
  or exists(select 1 from public.ania_assessments a where a.id=ania_rubric_scores.assessment_id
   and a.institution_id=ania_rubric_scores.institution_id
   and private.has_assignment_permission(a.institution_id,'grades.manage.assigned',a.academic_group_id,a.subject_id,a.assignment_id))
  or exists(select 1 from public.ania_enrollments e where e.id=ania_rubric_scores.enrollment_id
   and e.institution_id=ania_rubric_scores.institution_id and e.enrollment_status='active'
   and private.is_student_linked_to_student(e.institution_id,e.student_id))
  or exists(select 1 from public.ania_enrollments e
   join public.ania_guardian_student_links gl on gl.student_id=e.student_id and gl.institution_id=e.institution_id
   join public.ania_memberships gm on gm.id=gl.guardian_membership_id
   join public.ania_role_assignments ra on ra.membership_id=gm.id and ra.active and ra.role_key='guardian'
   join public.ania_role_permissions rp on rp.role_key=ra.role_key and rp.permission_key='guardian.results.read' and rp.granted
   where e.id=ania_rubric_scores.enrollment_id and e.institution_id=ania_rubric_scores.institution_id
    and gl.link_status='active' and gl.verified_at is not null and gm.user_id=(select auth.uid())
    and gm.membership_status='active')
 );
drop policy if exists ania_rubric_scores_insert_assigned on public.ania_rubric_scores;
create policy ania_rubric_scores_insert_assigned on public.ania_rubric_scores
 for insert to authenticated with check (
  graded_by=(select auth.uid()) and exists(
   select 1 from public.ania_assessments a
   join public.ania_enrollments e on e.id=ania_rubric_scores.enrollment_id
    and e.institution_id=a.institution_id and e.academic_year_id=a.academic_year_id
    and e.academic_group_id=a.academic_group_id and e.enrollment_status='active'
   where a.id=ania_rubric_scores.assessment_id and a.institution_id=ania_rubric_scores.institution_id
    and a.rubric_id=ania_rubric_scores.rubric_id and a.assessment_status='published'
    and private.has_assignment_permission(a.institution_id,'grades.manage.assigned',a.academic_group_id,a.subject_id,a.assignment_id)
  )
 );
drop policy if exists ania_rubric_scores_update_assigned on public.ania_rubric_scores;
create policy ania_rubric_scores_update_assigned on public.ania_rubric_scores
 for update to authenticated using (
  exists(select 1 from public.ania_assessments a where a.id=ania_rubric_scores.assessment_id
   and a.institution_id=ania_rubric_scores.institution_id and a.assessment_status='published'
   and private.has_assignment_permission(a.institution_id,'grades.manage.assigned',a.academic_group_id,a.subject_id,a.assignment_id))
 ) with check (
  graded_by=(select auth.uid()) and exists(
   select 1 from public.ania_assessments a
   join public.ania_enrollments e on e.id=ania_rubric_scores.enrollment_id
    and e.institution_id=a.institution_id and e.academic_year_id=a.academic_year_id
    and e.academic_group_id=a.academic_group_id and e.enrollment_status='active'
   where a.id=ania_rubric_scores.assessment_id and a.institution_id=ania_rubric_scores.institution_id
    and a.rubric_id=ania_rubric_scores.rubric_id and a.assessment_status='published'
    and private.has_assignment_permission(a.institution_id,'grades.manage.assigned',a.academic_group_id,a.subject_id,a.assignment_id)
  )
 );
create or replace function private.validate_ania_rubric_score()
returns trigger language plpgsql security invoker set search_path=public,private,pg_temp as $$
declare a public.ania_assessments%rowtype; r public.ania_rubrics%rowtype;
 c public.ania_rubric_criteria%rowtype; e public.ania_enrollments%rowtype;
begin
 select * into a from public.ania_assessments where id=new.assessment_id and institution_id=new.institution_id;
 select * into r from public.ania_rubrics where id=new.rubric_id and institution_id=new.institution_id;
 select * into c from public.ania_rubric_criteria where id=new.criterion_id and rubric_id=new.rubric_id and institution_id=new.institution_id;
 select * into e from public.ania_enrollments where id=new.enrollment_id and institution_id=new.institution_id;
 if a.id is null or r.id is null or c.id is null or e.id is null then raise exception 'La evaluación, rúbrica, criterio o vinculación académica no corresponde.'; end if;
 if a.rubric_id is distinct from r.id or r.status <> 'published' then raise exception 'La evaluación debe tener asociada una rúbrica publicada.'; end if;
 if a.assessment_status <> 'published' then raise exception 'Solo se califican evaluaciones publicadas.'; end if;
 if e.enrollment_status <> 'active' or e.academic_year_id <> a.academic_year_id or e.academic_group_id <> a.academic_group_id then raise exception 'El estudiante no pertenece al grupo y año de la evaluación.'; end if;
 if new.score > r.scale_max then raise exception 'El puntaje supera la escala máxima de la rúbrica.'; end if;
 if not exists(select 1 from jsonb_array_elements(c.performance_levels) p where p->>'key'=new.level_key) then raise exception 'El nivel de desempeño no pertenece al criterio.'; end if;
 if new.graded_by is distinct from (select auth.uid()) then raise exception 'El evaluador debe ser el usuario autenticado.'; end if;
 new.updated_at=now(); new.graded_at=now(); return new;
end; $$;
drop trigger if exists ania_validate_rubric_score on public.ania_rubric_scores;
create trigger ania_validate_rubric_score before insert or update on public.ania_rubric_scores
 for each row execute function private.validate_ania_rubric_score();
revoke all on function private.validate_ania_rubric_score() from public,anon,authenticated;
