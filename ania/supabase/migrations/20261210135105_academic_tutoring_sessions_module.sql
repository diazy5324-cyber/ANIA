
-- ANIA · academic tutoring sessions scoped to a teacher assignment and active student enrollment.
insert into public.ania_permission_catalog(permission_key,module_key,description,scope_requirement,sensitive)
values
 ('tutoring.manage.assigned','tutoring','Programar y gestionar tutorías de asignaciones docentes propias','assignment',false),
 ('tutoring.read.assigned','tutoring','Consultar tutorías de asignaciones docentes propias','assignment',false),
 ('tutoring.manage.institution','tutoring','Programar y gestionar tutorías institucionales','institution',false),
 ('tutoring.read.institution','tutoring','Consultar tutorías institucionales','institution',false),
 ('student.tutoring.read.own','tutoring','Consultar tutorías de la propia vinculación académica','self',false),
 ('guardian.tutoring.read.children','tutoring','Consultar tutorías de estudiantes vinculados con verificación familiar','self',false)
on conflict(permission_key) do update set module_key=excluded.module_key,description=excluded.description,scope_requirement=excluded.scope_requirement,sensitive=excluded.sensitive;
insert into public.ania_role_permissions(role_key,permission_key,granted)
values
 ('teacher','tutoring.manage.assigned',true),('teacher','tutoring.read.assigned',true),
 ('institution_admin','tutoring.manage.institution',true),('institution_admin','tutoring.read.institution',true),
 ('academic_coordinator','tutoring.manage.institution',true),('academic_coordinator','tutoring.read.institution',true),
 ('administrative_staff','tutoring.read.institution',true),
 ('student','student.tutoring.read.own',true),
 ('guardian','guardian.tutoring.read.children',true)
on conflict(role_key,permission_key) do update set granted=excluded.granted;
create table if not exists public.ania_tutoring_sessions (
 id uuid primary key default gen_random_uuid(),
 institution_id uuid not null references public.ania_institutions(id) on delete cascade,
 assignment_id uuid not null references public.ania_teacher_assignments(id) on delete restrict,
 academic_year_id uuid not null references public.ania_academic_years(id) on delete restrict,
 academic_group_id uuid not null references public.ania_academic_groups(id) on delete restrict,
 subject_id uuid not null references public.ania_subjects(id) on delete restrict,
 enrollment_id uuid not null references public.ania_enrollments(id) on delete restrict,
 tutor_membership_id uuid not null references public.ania_memberships(id) on delete restrict,
 scheduled_start timestamptz not null,
 scheduled_end timestamptz not null,
 session_mode text not null default 'in_person' check(session_mode in ('in_person','virtual')),
 location text not null default '',
 meeting_url text not null default '',
 topic text not null check(length(trim(topic)) between 3 and 180),
 objective text not null default '',
 session_notes text not null default '',
 outcome text not null default '',
 session_status text not null default 'scheduled' check(session_status in ('scheduled','completed','cancelled')),
 created_by uuid not null references auth.users(id) on delete restrict,
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now(),
 constraint ania_tutoring_time_order check(scheduled_end>scheduled_start)
);
create index if not exists ania_tutoring_sessions_institution_start_idx on public.ania_tutoring_sessions(institution_id,scheduled_start desc);
create index if not exists ania_tutoring_sessions_assignment_start_idx on public.ania_tutoring_sessions(assignment_id,scheduled_start desc);
create index if not exists ania_tutoring_sessions_enrollment_start_idx on public.ania_tutoring_sessions(enrollment_id,scheduled_start desc);
alter table public.ania_tutoring_sessions enable row level security;
revoke all on public.ania_tutoring_sessions from anon,public;
grant select,insert,update on public.ania_tutoring_sessions to authenticated;
drop policy if exists ania_tutoring_sessions_read_scoped on public.ania_tutoring_sessions;
create policy ania_tutoring_sessions_read_scoped on public.ania_tutoring_sessions
 for select to authenticated using (
  private.has_permission(institution_id,'tutoring.read.institution')
  or private.has_assignment_permission(institution_id,'tutoring.read.assigned',academic_group_id,subject_id,assignment_id)
  or exists(select 1 from public.ania_enrollments e where e.id=ania_tutoring_sessions.enrollment_id
    and e.institution_id=ania_tutoring_sessions.institution_id and e.enrollment_status='active'
    and private.is_student_linked_to_student(e.institution_id,e.student_id))
  or exists(select 1 from public.ania_enrollments e
    join public.ania_guardian_student_links gl on gl.student_id=e.student_id and gl.institution_id=e.institution_id
    join public.ania_memberships gm on gm.id=gl.guardian_membership_id and gm.institution_id=gl.institution_id
    join public.ania_role_assignments ra on ra.membership_id=gm.id and ra.active and ra.role_key='guardian'
    join public.ania_role_permissions rp on rp.role_key=ra.role_key and rp.permission_key='guardian.tutoring.read.children' and rp.granted
    where e.id=ania_tutoring_sessions.enrollment_id and e.institution_id=ania_tutoring_sessions.institution_id
     and e.enrollment_status='active' and gl.link_status='active' and gl.verified_at is not null
     and gm.user_id=(select auth.uid()) and gm.membership_status='active')
 );
drop policy if exists ania_tutoring_sessions_insert_scoped on public.ania_tutoring_sessions;
create policy ania_tutoring_sessions_insert_scoped on public.ania_tutoring_sessions
 for insert to authenticated with check (
  created_by=(select auth.uid()) and exists(
   select 1 from public.ania_teacher_assignments ta
   join public.ania_enrollments e on e.id=ania_tutoring_sessions.enrollment_id
   where ta.id=ania_tutoring_sessions.assignment_id and ta.institution_id=ania_tutoring_sessions.institution_id
    and ta.academic_group_id=ania_tutoring_sessions.academic_group_id and ta.subject_id=ania_tutoring_sessions.subject_id
    and ta.teacher_membership_id=ania_tutoring_sessions.tutor_membership_id and ta.assignment_status='active'
    and e.institution_id=ta.institution_id and e.academic_year_id=ania_tutoring_sessions.academic_year_id
    and e.academic_group_id=ta.academic_group_id and e.enrollment_status='active'
    and (private.has_assignment_permission(ta.institution_id,'tutoring.manage.assigned',ta.academic_group_id,ta.subject_id,ta.id)
      or private.has_permission(ta.institution_id,'tutoring.manage.institution'))
  )
 );
drop policy if exists ania_tutoring_sessions_update_scoped on public.ania_tutoring_sessions;
create policy ania_tutoring_sessions_update_scoped on public.ania_tutoring_sessions
 for update to authenticated using (
  private.has_assignment_permission(institution_id,'tutoring.manage.assigned',academic_group_id,subject_id,assignment_id)
  or private.has_permission(institution_id,'tutoring.manage.institution')
 ) with check (
  exists(select 1 from public.ania_teacher_assignments ta
   join public.ania_enrollments e on e.id=ania_tutoring_sessions.enrollment_id
   where ta.id=ania_tutoring_sessions.assignment_id and ta.institution_id=ania_tutoring_sessions.institution_id
    and ta.academic_group_id=ania_tutoring_sessions.academic_group_id and ta.subject_id=ania_tutoring_sessions.subject_id
    and ta.teacher_membership_id=ania_tutoring_sessions.tutor_membership_id
    and e.institution_id=ta.institution_id and e.academic_year_id=ania_tutoring_sessions.academic_year_id
    and e.academic_group_id=ta.academic_group_id
    and (private.has_assignment_permission(ta.institution_id,'tutoring.manage.assigned',ta.academic_group_id,ta.subject_id,ta.id)
      or private.has_permission(ta.institution_id,'tutoring.manage.institution'))
  )
 );
create or replace function private.validate_ania_tutoring_session()
returns trigger language plpgsql security invoker set search_path=public,private,pg_temp as $$
declare ta public.ania_teacher_assignments%rowtype; e public.ania_enrollments%rowtype;
begin
 select * into ta from public.ania_teacher_assignments where id=new.assignment_id and institution_id=new.institution_id;
 select * into e from public.ania_enrollments where id=new.enrollment_id and institution_id=new.institution_id;
 if ta.id is null or e.id is null then raise exception 'La asignación docente o vinculación académica no existe.'; end if;
 if ta.assignment_status<>'active' or ta.academic_group_id<>new.academic_group_id or ta.subject_id<>new.subject_id
  or ta.teacher_membership_id<>new.tutor_membership_id then raise exception 'La tutoría debe corresponder a una asignación docente activa.'; end if;
 if e.enrollment_status<>'active' or e.academic_group_id<>ta.academic_group_id or e.academic_year_id<>new.academic_year_id then
  raise exception 'El estudiante no tiene vinculación académica activa en el grupo y año seleccionados.'; end if;
 if new.scheduled_end<=new.scheduled_start then raise exception 'La hora final debe ser posterior a la inicial.'; end if;
 if new.session_mode='virtual' and (new.meeting_url !~* '^https://' or length(new.meeting_url)>1000) then
  raise exception 'La tutoría virtual requiere un enlace HTTPS válido.'; end if;
 if new.session_mode='in_person' and length(trim(new.location))<2 then
  raise exception 'Indica el lugar de la tutoría presencial.'; end if;
 if tg_op='INSERT' and new.created_by is distinct from (select auth.uid()) then raise exception 'El creador debe ser el usuario autenticado.'; end if;
 if tg_op='UPDATE' and (new.institution_id<>old.institution_id or new.assignment_id<>old.assignment_id
  or new.academic_year_id<>old.academic_year_id or new.academic_group_id<>old.academic_group_id
  or new.subject_id<>old.subject_id or new.enrollment_id<>old.enrollment_id
  or new.tutor_membership_id<>old.tutor_membership_id or new.created_by<>old.created_by) then
  raise exception 'No se puede cambiar la identidad académica de una tutoría existente.'; end if;
 new.updated_at=now(); return new;
end; $$;
drop trigger if exists ania_tutoring_sessions_validate on public.ania_tutoring_sessions;
create trigger ania_tutoring_sessions_validate before insert or update on public.ania_tutoring_sessions
 for each row execute function private.validate_ania_tutoring_session();
revoke all on function private.validate_ania_tutoring_session() from public,anon,authenticated;
