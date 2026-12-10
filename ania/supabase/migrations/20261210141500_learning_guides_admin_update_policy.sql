drop policy if exists ania_learning_guides_update_scoped on public.ania_learning_guides;
create policy ania_learning_guides_update_scoped on public.ania_learning_guides
 for update to authenticated using (
  private.is_platform_admin()
  or private.has_permission(institution_id,'resources.manage.institution')
  or private.has_assignment_permission(institution_id,'resources.manage.assigned',academic_group_id,subject_id,assignment_id)
 ) with check (
  (created_by=(select auth.uid()) or private.is_platform_admin() or private.has_permission(institution_id,'resources.manage.institution'))
  and exists(
   select 1 from public.ania_teacher_assignments ta
   where ta.id=ania_learning_guides.assignment_id and ta.institution_id=ania_learning_guides.institution_id
    and ta.academic_group_id=ania_learning_guides.academic_group_id and ta.subject_id=ania_learning_guides.subject_id
    and ta.assignment_status='active'
    and (private.is_platform_admin()
      or private.has_permission(ta.institution_id,'resources.manage.institution')
      or private.has_assignment_permission(ta.institution_id,'resources.manage.assigned',ta.academic_group_id,ta.subject_id,ta.id))
  )
 );