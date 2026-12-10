export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "17.1"
  }
  public: {
    Tables: {
      ania_academic_groups: {
        Row: {
          academic_year_id: string | null
          campus_id: string | null
          capacity: number | null
          created_at: string
          grade_level_id: string | null
          id: string
          institution_id: string
          name: string
          shift: string | null
          status: string
        }
        ComputedFields: never
        Insert: {
          academic_year_id?: string | null
          campus_id?: string | null
          capacity?: number | null
          created_at?: string
          grade_level_id?: string | null
          id?: string
          institution_id: string
          name: string
          shift?: string | null
          status?: string
        }
        Update: {
          academic_year_id?: string | null
          campus_id?: string | null
          capacity?: number | null
          created_at?: string
          grade_level_id?: string | null
          id?: string
          institution_id?: string
          name?: string
          shift?: string | null
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "ania_academic_groups_academic_year_id_fkey"
            columns: ["academic_year_id"]
            isOneToOne: false
            referencedRelation: "ania_academic_years"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ania_academic_groups_campus_id_fkey"
            columns: ["campus_id"]
            isOneToOne: false
            referencedRelation: "ania_campuses"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ania_academic_groups_grade_level_id_fkey"
            columns: ["grade_level_id"]
            isOneToOne: false
            referencedRelation: "ania_grade_levels"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ania_academic_groups_institution_id_fkey"
            columns: ["institution_id"]
            isOneToOne: false
            referencedRelation: "ania_institutions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ania_groups_campus_same_institution_fk"
            columns: ["campus_id", "institution_id"]
            isOneToOne: false
            referencedRelation: "ania_campuses"
            referencedColumns: ["id", "institution_id"]
          },
          {
            foreignKeyName: "ania_groups_grade_same_institution_fk"
            columns: ["grade_level_id", "institution_id"]
            isOneToOne: false
            referencedRelation: "ania_grade_levels"
            referencedColumns: ["id", "institution_id"]
          },
          {
            foreignKeyName: "ania_groups_year_same_institution_fk"
            columns: ["academic_year_id", "institution_id"]
            isOneToOne: false
            referencedRelation: "ania_academic_years"
            referencedColumns: ["id", "institution_id"]
          },
        ]
      }
      ania_academic_years: {
        Row: {
          created_at: string
          ends_on: string
          id: string
          institution_id: string
          is_current: boolean
          name: string
          starts_on: string
          status: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          ends_on: string
          id?: string
          institution_id: string
          is_current?: boolean
          name: string
          starts_on: string
          status?: string
        }
        Update: {
          created_at?: string
          ends_on?: string
          id?: string
          institution_id?: string
          is_current?: boolean
          name?: string
          starts_on?: string
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "ania_academic_years_institution_id_fkey"
            columns: ["institution_id"]
            isOneToOne: false
            referencedRelation: "ania_institutions"
            referencedColumns: ["id"]
          },
        ]
      }
      ania_area_plan_units: {
        Row: {
          academic_year_id: string
          assessment_evidence: string
          created_at: string
          created_by: string | null
          ends_on: string | null
          estimated_hours: number
          grading_period_id: string
          id: string
          institution_id: string
          key_contents: string
          learning_activities: string
          learning_objectives: string
          plan_id: string
          sequence_no: number
          starts_on: string | null
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          academic_year_id: string
          assessment_evidence?: string
          created_at?: string
          created_by?: string | null
          ends_on?: string | null
          estimated_hours?: number
          grading_period_id: string
          id?: string
          institution_id: string
          key_contents?: string
          learning_activities?: string
          learning_objectives?: string
          plan_id: string
          sequence_no: number
          starts_on?: string | null
          title: string
          updated_at?: string
        }
        Update: {
          academic_year_id?: string
          assessment_evidence?: string
          created_at?: string
          created_by?: string | null
          ends_on?: string | null
          estimated_hours?: number
          grading_period_id?: string
          id?: string
          institution_id?: string
          key_contents?: string
          learning_activities?: string
          learning_objectives?: string
          plan_id?: string
          sequence_no?: number
          starts_on?: string | null
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "ania_area_plan_units_institution_id_fkey"
            columns: ["institution_id"]
            isOneToOne: false
            referencedRelation: "ania_institutions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ania_area_plan_units_period_fk"
            columns: ["grading_period_id", "academic_year_id"]
            isOneToOne: false
            referencedRelation: "ania_grading_periods"
            referencedColumns: ["id", "academic_year_id"]
          },
          {
            foreignKeyName: "ania_area_plan_units_plan_fk"
            columns: ["plan_id", "institution_id", "academic_year_id"]
            isOneToOne: false
            referencedRelation: "ania_area_plans"
            referencedColumns: ["id", "institution_id", "academic_year_id"]
          },
        ]
      }
      ania_area_plans: {
        Row: {
          academic_group_id: string
          academic_year_id: string
          assessment_strategy: string
          competencies: string
          content_outline: string
          created_at: string
          created_by: string | null
          id: string
          institution_id: string
          learning_goals: string
          methodology: string
          resources: string
          review_notes: string | null
          reviewed_at: string | null
          reviewed_by: string | null
          standards: string
          subject_id: string
          submitted_at: string | null
          teacher_membership_id: string
          title: string
          updated_at: string
          workflow_status: string
        }
        ComputedFields: never
        Insert: {
          academic_group_id: string
          academic_year_id: string
          assessment_strategy?: string
          competencies?: string
          content_outline?: string
          created_at?: string
          created_by?: string | null
          id?: string
          institution_id: string
          learning_goals?: string
          methodology?: string
          resources?: string
          review_notes?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          standards?: string
          subject_id: string
          submitted_at?: string | null
          teacher_membership_id: string
          title: string
          updated_at?: string
          workflow_status?: string
        }
        Update: {
          academic_group_id?: string
          academic_year_id?: string
          assessment_strategy?: string
          competencies?: string
          content_outline?: string
          created_at?: string
          created_by?: string | null
          id?: string
          institution_id?: string
          learning_goals?: string
          methodology?: string
          resources?: string
          review_notes?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          standards?: string
          subject_id?: string
          submitted_at?: string | null
          teacher_membership_id?: string
          title?: string
          updated_at?: string
          workflow_status?: string
        }
        Relationships: [
          {
            foreignKeyName: "ania_area_plans_group_year_fk"
            columns: ["academic_group_id", "institution_id", "academic_year_id"]
            isOneToOne: false
            referencedRelation: "ania_academic_groups"
            referencedColumns: ["id", "institution_id", "academic_year_id"]
          },
          {
            foreignKeyName: "ania_area_plans_institution_id_fkey"
            columns: ["institution_id"]
            isOneToOne: false
            referencedRelation: "ania_institutions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ania_area_plans_subject_fk"
            columns: ["subject_id", "institution_id"]
            isOneToOne: false
            referencedRelation: "ania_subjects"
            referencedColumns: ["id", "institution_id"]
          },
          {
            foreignKeyName: "ania_area_plans_teacher_fk"
            columns: ["teacher_membership_id", "institution_id"]
            isOneToOne: false
            referencedRelation: "ania_memberships"
            referencedColumns: ["id", "institution_id"]
          },
        ]
      }
      ania_audit_log: {
        Row: {
          action: string
          actor_user_id: string | null
          created_at: string
          id: number
          institution_id: string | null
          metadata: NonNullable<Json>
          resource_id: string | null
          resource_type: string
        }
        ComputedFields: never
        Insert: {
          action: string
          actor_user_id?: string | null
          created_at?: string
          id?: never
          institution_id?: string | null
          metadata?: NonNullable<Json>
          resource_id?: string | null
          resource_type: string
        }
        Update: {
          action?: string
          actor_user_id?: string | null
          created_at?: string
          id?: never
          institution_id?: string | null
          metadata?: NonNullable<Json>
          resource_id?: string | null
          resource_type?: string
        }
        Relationships: [
          {
            foreignKeyName: "ania_audit_log_institution_id_fkey"
            columns: ["institution_id"]
            isOneToOne: false
            referencedRelation: "ania_institutions"
            referencedColumns: ["id"]
          },
        ]
      }
      ania_campuses: {
        Row: {
          address: string | null
          code: string | null
          created_at: string
          id: string
          institution_id: string
          name: string
          status: string
        }
        ComputedFields: never
        Insert: {
          address?: string | null
          code?: string | null
          created_at?: string
          id?: string
          institution_id: string
          name: string
          status?: string
        }
        Update: {
          address?: string | null
          code?: string | null
          created_at?: string
          id?: string
          institution_id?: string
          name?: string
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "ania_campuses_institution_id_fkey"
            columns: ["institution_id"]
            isOneToOne: false
            referencedRelation: "ania_institutions"
            referencedColumns: ["id"]
          },
        ]
      }
      ania_enrollments: {
        Row: {
          academic_group_id: string
          academic_year_id: string
          created_at: string
          created_by: string | null
          ended_on: string | null
          enrolled_on: string
          enrollment_status: string
          id: string
          institution_id: string
          notes: string | null
          student_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          academic_group_id: string
          academic_year_id: string
          created_at?: string
          created_by?: string | null
          ended_on?: string | null
          enrolled_on?: string
          enrollment_status?: string
          id?: string
          institution_id: string
          notes?: string | null
          student_id: string
          updated_at?: string
        }
        Update: {
          academic_group_id?: string
          academic_year_id?: string
          created_at?: string
          created_by?: string | null
          ended_on?: string | null
          enrolled_on?: string
          enrollment_status?: string
          id?: string
          institution_id?: string
          notes?: string | null
          student_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "ania_enrollment_group_year_fk"
            columns: ["academic_group_id", "institution_id", "academic_year_id"]
            isOneToOne: false
            referencedRelation: "ania_academic_groups"
            referencedColumns: ["id", "institution_id", "academic_year_id"]
          },
          {
            foreignKeyName: "ania_enrollment_student_fk"
            columns: ["student_id", "institution_id"]
            isOneToOne: false
            referencedRelation: "ania_students"
            referencedColumns: ["id", "institution_id"]
          },
          {
            foreignKeyName: "ania_enrollment_year_fk"
            columns: ["academic_year_id", "institution_id"]
            isOneToOne: false
            referencedRelation: "ania_academic_years"
            referencedColumns: ["id", "institution_id"]
          },
          {
            foreignKeyName: "ania_enrollments_institution_id_fkey"
            columns: ["institution_id"]
            isOneToOne: false
            referencedRelation: "ania_institutions"
            referencedColumns: ["id"]
          },
        ]
      }
      ania_grade_levels: {
        Row: {
          id: string
          institution_id: string
          level_code: string | null
          name: string
          sort_order: number
          status: string
        }
        ComputedFields: never
        Insert: {
          id?: string
          institution_id: string
          level_code?: string | null
          name: string
          sort_order?: number
          status?: string
        }
        Update: {
          id?: string
          institution_id?: string
          level_code?: string | null
          name?: string
          sort_order?: number
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "ania_grade_levels_institution_id_fkey"
            columns: ["institution_id"]
            isOneToOne: false
            referencedRelation: "ania_institutions"
            referencedColumns: ["id"]
          },
        ]
      }
      ania_grading_periods: {
        Row: {
          academic_year_id: string
          ends_on: string | null
          id: string
          name: string
          sequence_no: number
          starts_on: string | null
          status: string
        }
        ComputedFields: never
        Insert: {
          academic_year_id: string
          ends_on?: string | null
          id?: string
          name: string
          sequence_no: number
          starts_on?: string | null
          status?: string
        }
        Update: {
          academic_year_id?: string
          ends_on?: string | null
          id?: string
          name?: string
          sequence_no?: number
          starts_on?: string | null
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "ania_grading_periods_academic_year_id_fkey"
            columns: ["academic_year_id"]
            isOneToOne: false
            referencedRelation: "ania_academic_years"
            referencedColumns: ["id"]
          },
        ]
      }
      ania_guardian_student_links: {
        Row: {
          created_at: string
          created_by: string | null
          guardian_membership_id: string
          id: string
          institution_id: string
          link_status: string
          relationship: string
          student_id: string
          updated_at: string
          verified_at: string | null
          verified_by: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          guardian_membership_id: string
          id?: string
          institution_id: string
          link_status?: string
          relationship: string
          student_id: string
          updated_at?: string
          verified_at?: string | null
          verified_by?: string | null
        }
        Update: {
          created_at?: string
          created_by?: string | null
          guardian_membership_id?: string
          id?: string
          institution_id?: string
          link_status?: string
          relationship?: string
          student_id?: string
          updated_at?: string
          verified_at?: string | null
          verified_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "ania_guardian_link_membership_fk"
            columns: ["guardian_membership_id", "institution_id"]
            isOneToOne: false
            referencedRelation: "ania_memberships"
            referencedColumns: ["id", "institution_id"]
          },
          {
            foreignKeyName: "ania_guardian_link_student_fk"
            columns: ["student_id", "institution_id"]
            isOneToOne: false
            referencedRelation: "ania_students"
            referencedColumns: ["id", "institution_id"]
          },
          {
            foreignKeyName: "ania_guardian_student_links_institution_id_fkey"
            columns: ["institution_id"]
            isOneToOne: false
            referencedRelation: "ania_institutions"
            referencedColumns: ["id"]
          },
        ]
      }
      ania_institutions: {
        Row: {
          country_code: string
          created_at: string
          display_name: string
          id: string
          institution_code: string | null
          legal_name: string
          status: string
          timezone: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          country_code?: string
          created_at?: string
          display_name: string
          id?: string
          institution_code?: string | null
          legal_name: string
          status?: string
          timezone?: string
          updated_at?: string
        }
        Update: {
          country_code?: string
          created_at?: string
          display_name?: string
          id?: string
          institution_code?: string | null
          legal_name?: string
          status?: string
          timezone?: string
          updated_at?: string
        }
        Relationships: []
      }
      ania_invitations: {
        Row: {
          accepted_at: string | null
          created_at: string
          email: string
          expires_at: string
          id: string
          institution_id: string
          invited_by: string
          revoked_at: string | null
          role_key: string
          token_hash: string
        }
        ComputedFields: never
        Insert: {
          accepted_at?: string | null
          created_at?: string
          email: string
          expires_at: string
          id?: string
          institution_id: string
          invited_by: string
          revoked_at?: string | null
          role_key: string
          token_hash: string
        }
        Update: {
          accepted_at?: string | null
          created_at?: string
          email?: string
          expires_at?: string
          id?: string
          institution_id?: string
          invited_by?: string
          revoked_at?: string | null
          role_key?: string
          token_hash?: string
        }
        Relationships: [
          {
            foreignKeyName: "ania_invitations_institution_id_fkey"
            columns: ["institution_id"]
            isOneToOne: false
            referencedRelation: "ania_institutions"
            referencedColumns: ["id"]
          },
        ]
      }
      ania_membership_permission_overrides: {
        Row: {
          created_at: string
          effect: string
          expires_at: string | null
          granted_by: string | null
          id: string
          membership_id: string
          permission_key: string
          scope_id: string | null
          scope_type: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          effect: string
          expires_at?: string | null
          granted_by?: string | null
          id?: string
          membership_id: string
          permission_key: string
          scope_id?: string | null
          scope_type: string
        }
        Update: {
          created_at?: string
          effect?: string
          expires_at?: string | null
          granted_by?: string | null
          id?: string
          membership_id?: string
          permission_key?: string
          scope_id?: string | null
          scope_type?: string
        }
        Relationships: [
          {
            foreignKeyName: "ania_membership_permission_overrides_membership_id_fkey"
            columns: ["membership_id"]
            isOneToOne: false
            referencedRelation: "ania_memberships"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ania_membership_permission_overrides_permission_key_fkey"
            columns: ["permission_key"]
            isOneToOne: false
            referencedRelation: "ania_permission_catalog"
            referencedColumns: ["permission_key"]
          },
        ]
      }
      ania_memberships: {
        Row: {
          created_at: string
          id: string
          institution_id: string
          joined_at: string | null
          membership_status: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          institution_id: string
          joined_at?: string | null
          membership_status?: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          institution_id?: string
          joined_at?: string | null
          membership_status?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "ania_memberships_institution_id_fkey"
            columns: ["institution_id"]
            isOneToOne: false
            referencedRelation: "ania_institutions"
            referencedColumns: ["id"]
          },
        ]
      }
      ania_permission_catalog: {
        Row: {
          created_at: string
          description: string
          module_key: string
          permission_key: string
          scope_requirement: string
          sensitive: boolean
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          description: string
          module_key: string
          permission_key: string
          scope_requirement?: string
          sensitive?: boolean
        }
        Update: {
          created_at?: string
          description?: string
          module_key?: string
          permission_key?: string
          scope_requirement?: string
          sensitive?: boolean
        }
        Relationships: []
      }
      ania_platform_admins: {
        Row: {
          active: boolean
          created_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          created_at?: string
          user_id: string
        }
        Update: {
          active?: boolean
          created_at?: string
          user_id?: string
        }
        Relationships: []
      }
      ania_profiles: {
        Row: {
          account_status: string
          avatar_path: string | null
          created_at: string
          full_name: string | null
          phone: string | null
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          account_status?: string
          avatar_path?: string | null
          created_at?: string
          full_name?: string | null
          phone?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          account_status?: string
          avatar_path?: string | null
          created_at?: string
          full_name?: string | null
          phone?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      ania_role_assignments: {
        Row: {
          active: boolean
          assigned_by: string | null
          created_at: string
          id: string
          membership_id: string
          role_key: string
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          assigned_by?: string | null
          created_at?: string
          id?: string
          membership_id: string
          role_key: string
        }
        Update: {
          active?: boolean
          assigned_by?: string | null
          created_at?: string
          id?: string
          membership_id?: string
          role_key?: string
        }
        Relationships: [
          {
            foreignKeyName: "ania_role_assignments_membership_id_fkey"
            columns: ["membership_id"]
            isOneToOne: false
            referencedRelation: "ania_memberships"
            referencedColumns: ["id"]
          },
        ]
      }
      ania_role_permissions: {
        Row: {
          created_at: string
          granted: boolean
          permission_key: string
          role_key: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          granted?: boolean
          permission_key: string
          role_key: string
        }
        Update: {
          created_at?: string
          granted?: boolean
          permission_key?: string
          role_key?: string
        }
        Relationships: [
          {
            foreignKeyName: "ania_role_permissions_permission_key_fkey"
            columns: ["permission_key"]
            isOneToOne: false
            referencedRelation: "ania_permission_catalog"
            referencedColumns: ["permission_key"]
          },
        ]
      }
      ania_student_private_data: {
        Row: {
          birth_date: string | null
          created_at: string
          document_number: string | null
          document_type: string | null
          institution_id: string
          student_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          birth_date?: string | null
          created_at?: string
          document_number?: string | null
          document_type?: string | null
          institution_id: string
          student_id: string
          updated_at?: string
        }
        Update: {
          birth_date?: string | null
          created_at?: string
          document_number?: string | null
          document_type?: string | null
          institution_id?: string
          student_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "ania_student_private_data_student_id_institution_id_fkey"
            columns: ["student_id", "institution_id"]
            isOneToOne: true
            referencedRelation: "ania_students"
            referencedColumns: ["id", "institution_id"]
          },
        ]
      }
      ania_students: {
        Row: {
          created_at: string
          created_by: string | null
          first_names: string
          id: string
          institution_id: string
          last_names: string
          student_code: string | null
          student_status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          first_names: string
          id?: string
          institution_id: string
          last_names: string
          student_code?: string | null
          student_status?: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          first_names?: string
          id?: string
          institution_id?: string
          last_names?: string
          student_code?: string | null
          student_status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "ania_students_institution_id_fkey"
            columns: ["institution_id"]
            isOneToOne: false
            referencedRelation: "ania_institutions"
            referencedColumns: ["id"]
          },
        ]
      }
      ania_subjects: {
        Row: {
          area_name: string | null
          id: string
          institution_id: string
          name: string
          status: string
          weekly_hours: number | null
        }
        ComputedFields: never
        Insert: {
          area_name?: string | null
          id?: string
          institution_id: string
          name: string
          status?: string
          weekly_hours?: number | null
        }
        Update: {
          area_name?: string | null
          id?: string
          institution_id?: string
          name?: string
          status?: string
          weekly_hours?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "ania_subjects_institution_id_fkey"
            columns: ["institution_id"]
            isOneToOne: false
            referencedRelation: "ania_institutions"
            referencedColumns: ["id"]
          },
        ]
      }
      ania_teacher_assignments: {
        Row: {
          academic_group_id: string
          assignment_status: string
          created_at: string
          created_by: string | null
          effective_from: string | null
          effective_to: string | null
          id: string
          institution_id: string
          notes: string | null
          subject_id: string
          teacher_membership_id: string
          updated_at: string
          weekly_hours: number
        }
        ComputedFields: never
        Insert: {
          academic_group_id: string
          assignment_status?: string
          created_at?: string
          created_by?: string | null
          effective_from?: string | null
          effective_to?: string | null
          id?: string
          institution_id: string
          notes?: string | null
          subject_id: string
          teacher_membership_id: string
          updated_at?: string
          weekly_hours: number
        }
        Update: {
          academic_group_id?: string
          assignment_status?: string
          created_at?: string
          created_by?: string | null
          effective_from?: string | null
          effective_to?: string | null
          id?: string
          institution_id?: string
          notes?: string | null
          subject_id?: string
          teacher_membership_id?: string
          updated_at?: string
          weekly_hours?: number
        }
        Relationships: [
          {
            foreignKeyName: "ania_assignment_group_institution_fk"
            columns: ["academic_group_id", "institution_id"]
            isOneToOne: false
            referencedRelation: "ania_academic_groups"
            referencedColumns: ["id", "institution_id"]
          },
          {
            foreignKeyName: "ania_assignment_subject_institution_fk"
            columns: ["subject_id", "institution_id"]
            isOneToOne: false
            referencedRelation: "ania_subjects"
            referencedColumns: ["id", "institution_id"]
          },
          {
            foreignKeyName: "ania_assignment_teacher_membership_fk"
            columns: ["teacher_membership_id", "institution_id"]
            isOneToOne: false
            referencedRelation: "ania_memberships"
            referencedColumns: ["id", "institution_id"]
          },
          {
            foreignKeyName: "ania_teacher_assignments_institution_id_fkey"
            columns: ["institution_id"]
            isOneToOne: false
            referencedRelation: "ania_institutions"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      [_ in never]: never
    }
    Enums: {
      [_ in never]: never
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {},
  },
} as const
