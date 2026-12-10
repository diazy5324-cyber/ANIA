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
create policy ania_assessment_questions_read_scoped on public.ania_assessment_questions
 for select to authenticated using (
  private.has_permission(ania_assessment_questions.institution_id,'evaluations.read.institution')
  or exists(select 1 from public.ania_assessments a where a.id=ania_assessment_questions.assessment_id and a.institution_id=ania_assessment_questions.institution_id
   and private.has_assignment_permission(a.institution_id,'evaluations.manage.assigned',a.academic_group_id,a.subject_id,a.assignment_id))
 );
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
create trigger ania_assessment_question_points_validate before insert or update of points,assessment_id,institution_id
 on public.ania_assessment_questions for each row execute function private.validate_ania_assessment_question_points();
