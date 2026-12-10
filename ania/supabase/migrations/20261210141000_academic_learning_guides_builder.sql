create table if not exists public.ania_learning_guides (
 id uuid primary key default gen_random_uuid(), institution_id uuid not null references public.ania_institutions(id) on delete cascade,
 assignment_id uuid not null references public.ania_teacher_assignments(id) on delete restrict,
 academic_year_id uuid not null references public.ania_academic_years(id) on delete restrict,
 academic_group_id uuid not null references public.ania_academic_groups(id) on delete restrict,
 subject_id uuid not null references public.ania_subjects(id) on delete restrict,
 competency_id uuid references public.ania_competencies(id) on delete set null,
 title text not null check(length(trim(title)) between 4 and 180),
 guide_type text not null default 'worksheet' check(guide_type in ('worksheet','reading','project','lab','recovery','practice')),
 learning_objective text not null check(length(trim(learning_objective)) between 10 and 3000),
 prior_knowledge text not null default '', instructions text not null default '', materials text not null default '',
 activity_sequence text not null check(length(trim(activity_sequence)) between 10 and 10000),
 evidence_of_learning text not null check(length(trim(evidence_of_learning)) between 5 and 4000),
 assessment_criteria text not null default '', estimated_minutes integer not null default 60 check(estimated_minutes between 5 and 600),
 guide_status text not null default 'draft' check(guide_status in ('draft','published','archived')),
 created_by uuid not null references auth.users(id) on delete restrict, created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create index if not exists ania_learning_guides_institution_created_idx on public.ania_learning_guides(institution_id,created_at desc);
create index if not exists ania_learning_guides_assignment_status_idx on public.ania_learning_guides(assignment_id,guide_status,created_at desc);
alter table public.ania_learning_guides enable row level security;
revoke all on public.ania_learning_guides from anon,public;
grant select,insert,update on public.ania_learning_guides to authenticated;
drop policy if exists ania_learning_guides_read_scoped on public.ania_learning_guides;
create policy ania_learning_guides_read_scoped on public.ania_learning_guides for select to authenticated using (
 private.is_platform_admin() or private.has_permission(institution_id,'resources.read.institution')
 or private.has_permission(institution_id,'resources.manage.institution')
 or private.has_assignment_permission(institution_id,'resources.read.assigned',academic_group_id,subject_id,assignment_id)
 or private.has_assignment_permission(institution_id,'resources.manage.assigned',academic_group_id,subject_id,assignment_id)
 or (guide_status='published' and exists(select 1 from public.ania_enrollments e where e.institution_id=ania_learning_guides.institution_id
  and e.academic_group_id=ania_learning_guides.academic_group_id and e.academic_year_id=ania_learning_guides.academic_year_id
  and e.enrollment_status='active' and private.is_student_linked_to_student(e.institution_id,e.student_id)))
);
drop policy if exists ania_learning_guides_insert_scoped on public.ania_learning_guides;
create policy ania_learning_guides_insert_scoped on public.ania_learning_guides for insert to authenticated with check (
 created_by=(select auth.uid()) and exists(select 1 from public.ania_teacher_assignments ta
  where ta.id=ania_learning_guides.assignment_id and ta.institution_id=ania_learning_guides.institution_id
   and ta.academic_group_id=ania_learning_guides.academic_group_id and ta.subject_id=ania_learning_guides.subject_id
   and ta.assignment_status='active' and (private.is_platform_admin()
    or private.has_permission(ta.institution_id,'resources.manage.institution')
    or private.has_assignment_permission(ta.institution_id,'resources.manage.assigned',ta.academic_group_id,ta.subject_id,ta.id)))
);
drop policy if exists ania_learning_guides_update_scoped on public.ania_learning_guides;
create policy ania_learning_guides_update_scoped on public.ania_learning_guides for update to authenticated using (
 private.is_platform_admin() or private.has_permission(institution_id,'resources.manage.institution')
 or private.has_assignment_permission(institution_id,'resources.manage.assigned',academic_group_id,subject_id,assignment_id)
) with check (
 created_by=(select auth.uid()) and exists(select 1 from public.ania_teacher_assignments ta
  where ta.id=ania_learning_guides.assignment_id and ta.institution_id=ania_learning_guides.institution_id
   and ta.academic_group_id=ania_learning_guides.academic_group_id and ta.subject_id=ania_learning_guides.subject_id
   and ta.assignment_status='active' and (private.is_platform_admin()
    or private.has_permission(ta.institution_id,'resources.manage.institution')
    or private.has_assignment_permission(ta.institution_id,'resources.manage.assigned',ta.academic_group_id,ta.subject_id,ta.id)))
);
create or replace function private.validate_ania_learning_guide()
returns trigger language plpgsql security invoker set search_path=public,private,pg_temp as $$
declare ta public.ania_teacher_assignments%rowtype; grp public.ania_academic_groups%rowtype; comp public.ania_competencies%rowtype;
begin
 select * into ta from public.ania_teacher_assignments where id=new.assignment_id and institution_id=new.institution_id;
 select * into grp from public.ania_academic_groups where id=new.academic_group_id and institution_id=new.institution_id;
 if ta.id is null or grp.id is null then raise exception 'La asignación o el grupo académico no existe en esta institución.'; end if;
 if ta.assignment_status<>'active' or ta.academic_group_id<>new.academic_group_id or ta.subject_id<>new.subject_id then raise exception 'La guía debe corresponder a una asignación docente activa.'; end if;
 if grp.academic_year_id is distinct from new.academic_year_id then raise exception 'El año académico no corresponde al grupo.'; end if;
 if new.competency_id is not null then
  select * into comp from public.ania_competencies where id=new.competency_id and institution_id=new.institution_id
   and assignment_id=new.assignment_id and academic_group_id=new.academic_group_id and academic_year_id=new.academic_year_id and subject_id=new.subject_id;
  if comp.id is null then raise exception 'La competencia seleccionada no pertenece a la asignación y grupo de la guía.'; end if;
 end if;
 if tg_op='INSERT' and new.created_by is distinct from (select auth.uid()) then raise exception 'El autor debe ser el usuario autenticado.'; end if;
 if tg_op='UPDATE' and (new.institution_id<>old.institution_id or new.assignment_id<>old.assignment_id
  or new.academic_year_id<>old.academic_year_id or new.academic_group_id<>old.academic_group_id
  or new.subject_id<>old.subject_id or new.created_by<>old.created_by) then raise exception 'No se puede cambiar la asignación académica ni el autor de una guía existente.'; end if;
 new.updated_at=now(); return new;
end; $$;
drop trigger if exists ania_learning_guides_validate on public.ania_learning_guides;
create trigger ania_learning_guides_validate before insert or update on public.ania_learning_guides for each row execute function private.validate_ania_learning_guide();
revoke all on function private.validate_ania_learning_guide() from public,anon,authenticated;