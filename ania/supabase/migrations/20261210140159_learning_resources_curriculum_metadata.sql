alter table public.ania_learning_resources
 add column if not exists topic text,
 add column if not exists keywords text[] not null default '{}',
 add column if not exists tags text[] not null default '{}',
 add column if not exists competency_id uuid references public.ania_competencies(id) on delete set null,
 add column if not exists curriculum_unit_id uuid references public.ania_area_plan_units(id) on delete set null;
alter table public.ania_learning_resources
 add constraint ania_learning_resources_topic_length check (topic is null or length(trim(topic)) between 1 and 180),
 add constraint ania_learning_resources_keywords_limit check (cardinality(keywords) <= 30),
 add constraint ania_learning_resources_tags_limit check (cardinality(tags) <= 20);
create index if not exists ania_learning_resources_competency_idx on public.ania_learning_resources(institution_id,competency_id) where competency_id is not null;
create index if not exists ania_learning_resources_curriculum_unit_idx on public.ania_learning_resources(institution_id,curriculum_unit_id) where curriculum_unit_id is not null;
create index if not exists ania_learning_resources_tags_gin_idx on public.ania_learning_resources using gin(tags);
create or replace function private.validate_ania_learning_resource_curriculum()
returns trigger language plpgsql security invoker set search_path=public,private,pg_temp as $$
declare c public.ania_competencies%rowtype; u public.ania_area_plan_units%rowtype; p public.ania_area_plans%rowtype;
begin
 if new.competency_id is not null then
  select * into c from public.ania_competencies where id=new.competency_id and institution_id=new.institution_id
   and academic_year_id=new.academic_year_id and academic_group_id=new.academic_group_id
   and subject_id=new.subject_id and (assignment_id is null or assignment_id=new.assignment_id);
  if c.id is null then raise exception 'La competencia no corresponde al contexto académico del recurso.'; end if;
 end if;
 if new.curriculum_unit_id is not null then
  select * into u from public.ania_area_plan_units where id=new.curriculum_unit_id and institution_id=new.institution_id;
  if u.id is null then raise exception 'La unidad curricular no pertenece a esta institución.'; end if;
  select * into p from public.ania_area_plans where id=u.plan_id and institution_id=new.institution_id
   and academic_year_id=new.academic_year_id and academic_group_id=new.academic_group_id
   and subject_id=new.subject_id;
  if p.id is null then raise exception 'La unidad curricular no corresponde al grupo, año y asignatura del recurso.'; end if;
 end if;
 return new;
end; $$;
drop trigger if exists ania_learning_resources_curriculum_guard on public.ania_learning_resources;
create trigger ania_learning_resources_curriculum_guard before insert or update of institution_id,assignment_id,academic_group_id,academic_year_id,subject_id,competency_id,curriculum_unit_id on public.ania_learning_resources for each row execute function private.validate_ania_learning_resource_curriculum();
revoke all on function private.validate_ania_learning_resource_curriculum() from public,anon,authenticated;