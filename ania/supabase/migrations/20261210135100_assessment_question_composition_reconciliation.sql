-- ANIA: compose assessment drafts from published questions in the same teaching assignment.
create table if not exists public.ania_assessment_questions (
 id uuid primary key default gen_random_uuid(),
 institution_id uuid not null references public.ania_institutions(id) on delete cascade,
 assessment_id uuid not null references public.ania_assessments(id) on delete cascade,
 question_id uuid not null references public.ania_questions(id) on delete restrict,
 position integer not null check(position > 0),
 points numeric(10,2) not null check(points > 0),
 created_by uuid references auth.users(id) on delete set null,
 created_at timestamptz not null default now(),
 constraint ania_assessment_questions_unique unique(assessment_id,question_id),
 constraint ania_assessment_questions_position_unique unique(assessment_id,position)
);
create index if not exists ania_assessment_questions_institution_assessment_idx
 on public.ania_assessment_questions(institution_id,assessment_id,position);
alter table public.ania_assessment_questions enable row level security;
drop policy if exists ania_assessment_questions_read_scoped on public.ania_assessment_questions;
create policy ania_assessment_questions_read_scoped on public.ania_assessment_questions
 for select to authenticated using (
  private.has_permission(ania_assessment_questions.institution_id,'evaluations.read.institution')
  or exists(select 1 from public.ania_assessments a where a.id=ania_assessment_questions.assessment_id and a.institution_id=ania_assessment_questions.institution_id
   and private.has_assignment_permission(a.institution_id,'evaluations.manage.assigned',a.academic_group_id,a.subject_id,a.assignment_id))
 );
drop policy if exists ania_assessment_questions_insert_draft on public.ania_assessment_questions;
create policy ania_assessment_questions_insert_draft on public.ania_assessment_questions
 for insert to authenticated with check (
  ania_assessment_questions.created_by=(select auth.uid()) and exists(
   select 1 from public.ania_assessments a join public.ania_questions q on q.id=ania_assessment_questions.question_id
   join public.ania_question_banks b on b.id=q.bank_id
   where a.id=ania_assessment_questions.assessment_id and a.institution_id=ania_assessment_questions.institution_id
    and q.institution_id=a.institution_id and b.institution_id=a.institution_id
    and q.assignment_id=a.assignment_id and b.assignment_id=a.assignment_id
    and q.question_status='published' and b.bank_status='published' and a.assessment_status='draft'
    and private.has_assignment_permission(a.institution_id,'evaluations.manage.assigned',a.academic_group_id,a.subject_id,a.assignment_id)
  )
 );
drop policy if exists ania_assessment_questions_update_draft on public.ania_assessment_questions;
create policy ania_assessment_questions_update_draft on public.ania_assessment_questions
 for update to authenticated using (
  exists(select 1 from public.ania_assessments a where a.id=ania_assessment_questions.assessment_id and a.institution_id=ania_assessment_questions.institution_id
   and a.assessment_status='draft' and private.has_assignment_permission(a.institution_id,'evaluations.manage.assigned',a.academic_group_id,a.subject_id,a.assignment_id))
 ) with check (
  exists(select 1 from public.ania_assessments a join public.ania_questions q on q.id=ania_assessment_questions.question_id
   join public.ania_question_banks b on b.id=q.bank_id
   where a.id=ania_assessment_questions.assessment_id and a.institution_id=ania_assessment_questions.institution_id
    and q.institution_id=a.institution_id and b.institution_id=a.institution_id
    and q.assignment_id=a.assignment_id and b.assignment_id=a.assignment_id
    and q.question_status='published' and b.bank_status='published' and a.assessment_status='draft'
    and private.has_assignment_permission(a.institution_id,'evaluations.manage.assigned',a.academic_group_id,a.subject_id,a.assignment_id))
 );
drop policy if exists ania_assessment_questions_delete_draft on public.ania_assessment_questions;
create policy ania_assessment_questions_delete_draft on public.ania_assessment_questions
 for delete to authenticated using (
  exists(select 1 from public.ania_assessments a where a.id=ania_assessment_questions.assessment_id and a.institution_id=ania_assessment_questions.institution_id
   and a.assessment_status='draft' and private.has_assignment_permission(a.institution_id,'evaluations.manage.assigned',a.academic_group_id,a.subject_id,a.assignment_id))
 );
revoke all on public.ania_assessment_questions from anon,public;
grant select,insert,update,delete on public.ania_assessment_questions to authenticated;
create or replace function private.validate_ania_assessment_question_points()
returns trigger language plpgsql security invoker set search_path=public,private as $$
declare v_max numeric; v_sum numeric;
begin
 select max_score into v_max from public.ania_assessments
 where id=new.assessment_id and institution_id=new.institution_id and assessment_status='draft';
 if v_max is null then raise exception 'Solo se pueden editar preguntas de una evaluación en borrador.'; end if;
 select coalesce(sum(points),0) into v_sum from public.ania_assessment_questions
 where assessment_id=new.assessment_id and institution_id=new.institution_id and id<>coalesce(new.id,'00000000-0000-0000-0000-000000000000'::uuid);
 if v_sum+new.points>v_max then raise exception 'La suma de los puntos de las preguntas supera el puntaje máximo de la evaluación.'; end if;
 return new;
end; $$;
drop trigger if exists ania_assessment_question_points_validate on public.ania_assessment_questions;
create trigger ania_assessment_question_points_validate before insert or update of points,assessment_id,institution_id
 on public.ania_assessment_questions for each row execute function private.validate_ania_assessment_question_points();

-- Atomic, permission-checked batch composition for guided question selection.
create or replace function public.ania_compose_assessment_questions(
 p_institution_id uuid,
 p_assessment_id uuid,
 p_questions jsonb
) returns integer
language plpgsql security invoker set search_path=''
as $$
declare v_assessment public.ania_assessments%rowtype; v_count integer; v_total numeric; v_existing numeric; v_start integer;
begin
 if auth.uid() is null then raise exception 'Debes iniciar sesión.'; end if;
 if jsonb_typeof(p_questions) is distinct from 'array' then raise exception 'La propuesta de preguntas no es válida.'; end if;
 v_count:=jsonb_array_length(p_questions);
 if v_count<1 or v_count>50 then raise exception 'La propuesta debe contener entre 1 y 50 preguntas.'; end if;
 select * into v_assessment from public.ania_assessments a
 where a.id=p_assessment_id and a.institution_id=p_institution_id and a.assessment_status='draft';
 if not found then raise exception 'La evaluación no existe o ya no está en borrador.'; end if;
 if not private.has_assignment_permission(v_assessment.institution_id,'evaluations.manage.assigned',v_assessment.academic_group_id,v_assessment.subject_id,v_assessment.assignment_id) then raise exception 'No tienes permiso para editar esta evaluación.'; end if;
 if exists(select 1 from jsonb_array_elements(p_questions) x where coalesce(x->>'question_id','') !~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' or coalesce((x->>'points')::numeric,0)<=0) then raise exception 'Cada pregunta debe tener un identificador y un puntaje positivo.'; end if;
 if (select count(distinct x->>'question_id') from jsonb_array_elements(p_questions) x)<>v_count then raise exception 'La propuesta contiene preguntas repetidas.'; end if;
 if exists(select 1 from jsonb_array_elements(p_questions) x where exists(select 1 from public.ania_assessment_questions aq where aq.assessment_id=p_assessment_id and aq.question_id=(x->>'question_id')::uuid)) then raise exception 'La propuesta incluye preguntas que ya están en la evaluación.'; end if;
 if exists(select 1 from jsonb_array_elements(p_questions) x where not exists(select 1 from public.ania_questions q join public.ania_question_banks b on b.id=q.bank_id where q.id=(x->>'question_id')::uuid and q.institution_id=p_institution_id and b.institution_id=p_institution_id and q.assignment_id=v_assessment.assignment_id and b.assignment_id=v_assessment.assignment_id and q.question_status='published' and b.bank_status='published')) then raise exception 'Todas las preguntas deben estar publicadas y pertenecer a la misma asignación.'; end if;
 select coalesce(sum(aq.points),0) into v_existing from public.ania_assessment_questions aq where aq.assessment_id=p_assessment_id and aq.institution_id=p_institution_id;
 select coalesce(sum((x->>'points')::numeric),0) into v_total from jsonb_array_elements(p_questions) x;
 if v_existing+v_total>v_assessment.max_score then raise exception 'La suma de puntos supera el máximo de la evaluación.'; end if;
 select coalesce(max(aq.position),0) into v_start from public.ania_assessment_questions aq where aq.assessment_id=p_assessment_id and aq.institution_id=p_institution_id;
 insert into public.ania_assessment_questions(institution_id,assessment_id,question_id,position,points,created_by)
 select p_institution_id,p_assessment_id,(x->>'question_id')::uuid,v_start+ord::integer,(x->>'points')::numeric,(select auth.uid())
 from jsonb_array_elements(p_questions) with ordinality as items(x,ord);
 return v_count;
end; $$;
revoke all on function public.ania_compose_assessment_questions(uuid,uuid,jsonb) from public,anon;
grant execute on function public.ania_compose_assessment_questions(uuid,uuid,jsonb) to authenticated;
