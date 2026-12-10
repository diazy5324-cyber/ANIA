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
      ania_activity_submissions: {
        Row: {
          academic_group_id: string
          academic_year_id: string
          activity_id: string
          content: string
          created_at: string
          enrollment_id: string
          feedback: string | null
          graded_at: string | null
          graded_by: string | null
          id: string
          institution_id: string
          score: number | null
          student_user_id: string
          submission_status: string
          submitted_at: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          academic_group_id: string
          academic_year_id: string
          activity_id: string
          content: string
          created_at?: string
          enrollment_id: string
          feedback?: string | null
          graded_at?: string | null
          graded_by?: string | null
          id?: string
          institution_id: string
          score?: number | null
          student_user_id?: string
          submission_status?: string
          submitted_at?: string | null
          updated_at?: string
        }
        Update: {
          academic_group_id?: string
          academic_year_id?: string
          activity_id?: string
          content?: string
          created_at?: string
          enrollment_id?: string
          feedback?: string | null
          graded_at?: string | null
          graded_by?: string | null
          id?: string
          institution_id?: string
          score?: number | null
          student_user_id?: string
          submission_status?: string
          submitted_at?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "ania_activity_submissions_activity_fk"
            columns: [
              "activity_id",
              "institution_id",
              "academic_group_id",
              "academic_year_id",
            ]
            isOneToOne: false
            referencedRelation: "ania_learning_activities"
            referencedColumns: [
              "id",
              "institution_id",
              "academic_group_id",
              "academic_year_id",
            ]
          },
          {
            foreignKeyName: "ania_activity_submissions_enrollment_fk"
            columns: [
              "enrollment_id",
              "institution_id",
              "academic_group_id",
              "academic_year_id",
            ]
            isOneToOne: false
            referencedRelation: "ania_enrollments"
            referencedColumns: [
              "id",
              "institution_id",
              "academic_group_id",
              "academic_year_id",
            ]
          },
          {
            foreignKeyName: "ania_activity_submissions_institution_id_fkey"
            columns: ["institution_id"]
            isOneToOne: false
            referencedRelation: "ania_institutions"
            referencedColumns: ["id"]
          },
        ]
      }
      ania_announcement_messages: {
        Row: {
          announcement_id: string
          body: string
          created_at: string
          id: string
          institution_id: string
          sender_user_id: string
        }
        ComputedFields: never
        Insert: {
          announcement_id: string
          body: string
          created_at?: string
          id?: string
          institution_id: string
          sender_user_id?: string
        }
        Update: {
          announcement_id?: string
          body?: string
          created_at?: string
          id?: string
          institution_id?: string
          sender_user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "ania_announcement_messages_announcement_id_fkey"
            columns: ["announcement_id"]
            isOneToOne: false
            referencedRelation: "ania_announcements"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ania_announcement_messages_institution_id_fkey"
            columns: ["institution_id"]
            isOneToOne: false
            referencedRelation: "ania_institutions"
            referencedColumns: ["id"]
          },
        ]
      }
      ania_announcement_reads: {
        Row: {
          announcement_id: string
          id: string
          institution_id: string
          read_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          announcement_id: string
          id?: string
          institution_id: string
          read_at?: string
          user_id?: string
        }
        Update: {
          announcement_id?: string
          id?: string
          institution_id?: string
          read_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "ania_announcement_reads_announcement_id_fkey"
            columns: ["announcement_id"]
            isOneToOne: false
            referencedRelation: "ania_announcements"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ania_announcement_reads_institution_id_fkey"
            columns: ["institution_id"]
            isOneToOne: false
            referencedRelation: "ania_institutions"
            referencedColumns: ["id"]
          },
        ]
      }
      ania_announcements: {
        Row: {
          academic_group_id: string | null
          academic_year_id: string | null
          announcement_status: string
          body: string
          created_at: string
          created_by: string
          expires_at: string | null
          id: string
          institution_id: string
          priority: string
          published_at: string | null
          target_type: string
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          academic_group_id?: string | null
          academic_year_id?: string | null
          announcement_status?: string
          body: string
          created_at?: string
          created_by?: string
          expires_at?: string | null
          id?: string
          institution_id: string
          priority?: string
          published_at?: string | null
          target_type: string
          title: string
          updated_at?: string
        }
        Update: {
          academic_group_id?: string | null
          academic_year_id?: string | null
          announcement_status?: string
          body?: string
          created_at?: string
          created_by?: string
          expires_at?: string | null
          id?: string
          institution_id?: string
          priority?: string
          published_at?: string | null
          target_type?: string
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "ania_announcements_group_fk"
            columns: ["academic_group_id", "institution_id", "academic_year_id"]
            isOneToOne: false
            referencedRelation: "ania_academic_groups"
            referencedColumns: ["id", "institution_id", "academic_year_id"]
          },
          {
            foreignKeyName: "ania_announcements_institution_id_fkey"
            columns: ["institution_id"]
            isOneToOne: false
            referencedRelation: "ania_institutions"
            referencedColumns: ["id"]
          },
        ]
      }
      ania_answer_sheet_reviews: {
        Row: {
          academic_group_id: string
          academic_year_id: string
          assignment_id: string
          attempt_id: string | null
          created_at: string
          created_by: string
          enrollment_id: string | null
          exam_id: string
          feedback: string
          id: string
          institution_id: string
          manual_score: number | null
          mime_type: string
          original_filename: string
          review_status: string
          reviewed_at: string | null
          reviewed_by: string | null
          size_bytes: number
          storage_path: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          academic_group_id: string
          academic_year_id: string
          assignment_id: string
          attempt_id?: string | null
          created_at?: string
          created_by?: string
          enrollment_id?: string | null
          exam_id: string
          feedback?: string
          id?: string
          institution_id: string
          manual_score?: number | null
          mime_type: string
          original_filename: string
          review_status?: string
          reviewed_at?: string | null
          reviewed_by?: string | null
          size_bytes: number
          storage_path: string
          updated_at?: string
        }
        Update: {
          academic_group_id?: string
          academic_year_id?: string
          assignment_id?: string
          attempt_id?: string | null
          created_at?: string
          created_by?: string
          enrollment_id?: string | null
          exam_id?: string
          feedback?: string
          id?: string
          institution_id?: string
          manual_score?: number | null
          mime_type?: string
          original_filename?: string
          review_status?: string
          reviewed_at?: string | null
          reviewed_by?: string | null
          size_bytes?: number
          storage_path?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "ania_answer_sheet_reviews_academic_group_id_fkey"
            columns: ["academic_group_id"]
            isOneToOne: false
            referencedRelation: "ania_academic_groups"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ania_answer_sheet_reviews_assignment_id_fkey"
            columns: ["assignment_id"]
            isOneToOne: false
            referencedRelation: "ania_teacher_assignments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ania_answer_sheet_reviews_attempt_id_fkey"
            columns: ["attempt_id"]
            isOneToOne: false
            referencedRelation: "ania_mock_exam_attempts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ania_answer_sheet_reviews_enrollment_id_fkey"
            columns: ["enrollment_id"]
            isOneToOne: false
            referencedRelation: "ania_enrollments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ania_answer_sheet_reviews_exam_id_fkey"
            columns: ["exam_id"]
            isOneToOne: false
            referencedRelation: "ania_mock_exams"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ania_answer_sheet_reviews_institution_id_fkey"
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
      ania_assessment_results: {
        Row: {
          academic_group_id: string
          academic_year_id: string
          assessment_id: string
          created_at: string
          enrollment_id: string
          feedback: string
          graded_at: string
          graded_by: string | null
          id: string
          institution_id: string
          score: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          academic_group_id: string
          academic_year_id: string
          assessment_id: string
          created_at?: string
          enrollment_id: string
          feedback?: string
          graded_at?: string
          graded_by?: string | null
          id?: string
          institution_id: string
          score: number
          updated_at?: string
        }
        Update: {
          academic_group_id?: string
          academic_year_id?: string
          assessment_id?: string
          created_at?: string
          enrollment_id?: string
          feedback?: string
          graded_at?: string
          graded_by?: string | null
          id?: string
          institution_id?: string
          score?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "ania_assessment_results_assessment_scope_fk"
            columns: [
              "assessment_id",
              "institution_id",
              "academic_year_id",
              "academic_group_id",
            ]
            isOneToOne: false
            referencedRelation: "ania_assessments"
            referencedColumns: [
              "id",
              "institution_id",
              "academic_year_id",
              "academic_group_id",
            ]
          },
          {
            foreignKeyName: "ania_assessment_results_enrollment_id_fkey"
            columns: ["enrollment_id"]
            isOneToOne: false
            referencedRelation: "ania_enrollments"
            referencedColumns: ["id"]
          },
        ]
      }
      ania_assessments: {
        Row: {
          academic_group_id: string
          academic_year_id: string
          assessment_status: string
          assessment_type: string
          assignment_id: string
          created_at: string
          created_by: string | null
          description: string
          due_date: string | null
          grading_period_id: string
          id: string
          institution_id: string
          max_score: number
          subject_id: string
          teacher_membership_id: string
          title: string
          updated_at: string
          weight: number
        }
        ComputedFields: never
        Insert: {
          academic_group_id: string
          academic_year_id: string
          assessment_status?: string
          assessment_type?: string
          assignment_id: string
          created_at?: string
          created_by?: string | null
          description?: string
          due_date?: string | null
          grading_period_id: string
          id?: string
          institution_id: string
          max_score?: number
          subject_id: string
          teacher_membership_id: string
          title: string
          updated_at?: string
          weight?: number
        }
        Update: {
          academic_group_id?: string
          academic_year_id?: string
          assessment_status?: string
          assessment_type?: string
          assignment_id?: string
          created_at?: string
          created_by?: string | null
          description?: string
          due_date?: string | null
          grading_period_id?: string
          id?: string
          institution_id?: string
          max_score?: number
          subject_id?: string
          teacher_membership_id?: string
          title?: string
          updated_at?: string
          weight?: number
        }
        Relationships: [
          {
            foreignKeyName: "ania_assessments_assignment_scope_fk"
            columns: [
              "assignment_id",
              "institution_id",
              "teacher_membership_id",
              "academic_group_id",
              "subject_id",
            ]
            isOneToOne: false
            referencedRelation: "ania_teacher_assignments"
            referencedColumns: [
              "id",
              "institution_id",
              "teacher_membership_id",
              "academic_group_id",
              "subject_id",
            ]
          },
          {
            foreignKeyName: "ania_assessments_group_scope_fk"
            columns: ["academic_group_id", "institution_id", "academic_year_id"]
            isOneToOne: false
            referencedRelation: "ania_academic_groups"
            referencedColumns: ["id", "institution_id", "academic_year_id"]
          },
          {
            foreignKeyName: "ania_assessments_institution_id_fkey"
            columns: ["institution_id"]
            isOneToOne: false
            referencedRelation: "ania_institutions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ania_assessments_period_scope_fk"
            columns: ["grading_period_id", "academic_year_id"]
            isOneToOne: false
            referencedRelation: "ania_grading_periods"
            referencedColumns: ["id", "academic_year_id"]
          },
          {
            foreignKeyName: "ania_assessments_subject_scope_fk"
            columns: ["subject_id", "institution_id"]
            isOneToOne: false
            referencedRelation: "ania_subjects"
            referencedColumns: ["id", "institution_id"]
          },
        ]
      }
      ania_attendance_records: {
        Row: {
          academic_group_id: string
          academic_year_id: string
          arrival_time: string | null
          assignment_id: string
          attendance_status: string
          created_at: string
          enrollment_id: string
          id: string
          institution_id: string
          lesson_plan_id: string
          notes: string
          recorded_by: string | null
          subject_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          academic_group_id: string
          academic_year_id: string
          arrival_time?: string | null
          assignment_id: string
          attendance_status: string
          created_at?: string
          enrollment_id: string
          id?: string
          institution_id: string
          lesson_plan_id: string
          notes?: string
          recorded_by?: string | null
          subject_id: string
          updated_at?: string
        }
        Update: {
          academic_group_id?: string
          academic_year_id?: string
          arrival_time?: string | null
          assignment_id?: string
          attendance_status?: string
          created_at?: string
          enrollment_id?: string
          id?: string
          institution_id?: string
          lesson_plan_id?: string
          notes?: string
          recorded_by?: string | null
          subject_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "ania_attendance_enrollment_scope_fk"
            columns: [
              "enrollment_id",
              "institution_id",
              "academic_group_id",
              "academic_year_id",
            ]
            isOneToOne: false
            referencedRelation: "ania_enrollments"
            referencedColumns: [
              "id",
              "institution_id",
              "academic_group_id",
              "academic_year_id",
            ]
          },
          {
            foreignKeyName: "ania_attendance_lesson_assignment_fk"
            columns: ["lesson_plan_id", "subject_id", "assignment_id"]
            isOneToOne: false
            referencedRelation: "ania_lesson_plans"
            referencedColumns: ["id", "subject_id", "assignment_id"]
          },
          {
            foreignKeyName: "ania_attendance_lesson_scope_fk"
            columns: [
              "lesson_plan_id",
              "institution_id",
              "academic_group_id",
              "academic_year_id",
            ]
            isOneToOne: false
            referencedRelation: "ania_lesson_plans"
            referencedColumns: [
              "id",
              "institution_id",
              "academic_group_id",
              "academic_year_id",
            ]
          },
          {
            foreignKeyName: "ania_attendance_records_institution_id_fkey"
            columns: ["institution_id"]
            isOneToOne: false
            referencedRelation: "ania_institutions"
            referencedColumns: ["id"]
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
      ania_calendar_events: {
        Row: {
          academic_group_id: string | null
          academic_year_id: string | null
          created_at: string
          created_by: string
          description: string | null
          ends_at: string
          event_status: string
          event_type: string
          id: string
          institution_id: string
          location: string | null
          starts_at: string
          target_type: string
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          academic_group_id?: string | null
          academic_year_id?: string | null
          created_at?: string
          created_by?: string
          description?: string | null
          ends_at: string
          event_status?: string
          event_type: string
          id?: string
          institution_id: string
          location?: string | null
          starts_at: string
          target_type: string
          title: string
          updated_at?: string
        }
        Update: {
          academic_group_id?: string | null
          academic_year_id?: string | null
          created_at?: string
          created_by?: string
          description?: string | null
          ends_at?: string
          event_status?: string
          event_type?: string
          id?: string
          institution_id?: string
          location?: string | null
          starts_at?: string
          target_type?: string
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "ania_calendar_events_group_fk"
            columns: ["academic_group_id", "institution_id", "academic_year_id"]
            isOneToOne: false
            referencedRelation: "ania_academic_groups"
            referencedColumns: ["id", "institution_id", "academic_year_id"]
          },
          {
            foreignKeyName: "ania_calendar_events_institution_id_fkey"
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
      ania_class_schedules: {
        Row: {
          academic_group_id: string
          academic_year_id: string
          assignment_id: string
          campus_id: string | null
          created_at: string
          created_by: string
          ends_at: string
          id: string
          institution_id: string
          room: string | null
          schedule_status: string
          starts_at: string
          subject_id: string
          updated_at: string
          valid_from: string
          valid_until: string | null
          weekday: number
        }
        ComputedFields: never
        Insert: {
          academic_group_id: string
          academic_year_id: string
          assignment_id: string
          campus_id?: string | null
          created_at?: string
          created_by?: string
          ends_at: string
          id?: string
          institution_id: string
          room?: string | null
          schedule_status?: string
          starts_at: string
          subject_id: string
          updated_at?: string
          valid_from: string
          valid_until?: string | null
          weekday: number
        }
        Update: {
          academic_group_id?: string
          academic_year_id?: string
          assignment_id?: string
          campus_id?: string | null
          created_at?: string
          created_by?: string
          ends_at?: string
          id?: string
          institution_id?: string
          room?: string | null
          schedule_status?: string
          starts_at?: string
          subject_id?: string
          updated_at?: string
          valid_from?: string
          valid_until?: string | null
          weekday?: number
        }
        Relationships: [
          {
            foreignKeyName: "ania_class_schedules_assignment_fk"
            columns: [
              "assignment_id",
              "institution_id",
              "academic_group_id",
              "subject_id",
            ]
            isOneToOne: false
            referencedRelation: "ania_teacher_assignments"
            referencedColumns: [
              "id",
              "institution_id",
              "academic_group_id",
              "subject_id",
            ]
          },
          {
            foreignKeyName: "ania_class_schedules_campus_fk"
            columns: ["campus_id", "institution_id"]
            isOneToOne: false
            referencedRelation: "ania_campuses"
            referencedColumns: ["id", "institution_id"]
          },
          {
            foreignKeyName: "ania_class_schedules_group_fk"
            columns: ["academic_group_id", "institution_id", "academic_year_id"]
            isOneToOne: false
            referencedRelation: "ania_academic_groups"
            referencedColumns: ["id", "institution_id", "academic_year_id"]
          },
          {
            foreignKeyName: "ania_class_schedules_institution_id_fkey"
            columns: ["institution_id"]
            isOneToOne: false
            referencedRelation: "ania_institutions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ania_class_schedules_subject_fk"
            columns: ["subject_id", "institution_id"]
            isOneToOne: false
            referencedRelation: "ania_subjects"
            referencedColumns: ["id", "institution_id"]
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
      ania_issued_documents: {
        Row: {
          academic_group_id: string
          academic_year_id: string
          created_at: string
          document_number: string
          document_status: string
          document_type: string
          enrollment_id: string
          id: string
          institution_id: string
          issued_at: string
          issued_by: string
          revocation_reason: string | null
          revoked_at: string | null
          revoked_by: string | null
          student_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          academic_group_id: string
          academic_year_id: string
          created_at?: string
          document_number: string
          document_status?: string
          document_type: string
          enrollment_id: string
          id?: string
          institution_id: string
          issued_at?: string
          issued_by: string
          revocation_reason?: string | null
          revoked_at?: string | null
          revoked_by?: string | null
          student_id: string
          updated_at?: string
        }
        Update: {
          academic_group_id?: string
          academic_year_id?: string
          created_at?: string
          document_number?: string
          document_status?: string
          document_type?: string
          enrollment_id?: string
          id?: string
          institution_id?: string
          issued_at?: string
          issued_by?: string
          revocation_reason?: string | null
          revoked_at?: string | null
          revoked_by?: string | null
          student_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "ania_issued_documents_enrollment_fk"
            columns: [
              "enrollment_id",
              "institution_id",
              "student_id",
              "academic_group_id",
              "academic_year_id",
            ]
            isOneToOne: false
            referencedRelation: "ania_enrollments"
            referencedColumns: [
              "id",
              "institution_id",
              "student_id",
              "academic_group_id",
              "academic_year_id",
            ]
          },
          {
            foreignKeyName: "ania_issued_documents_institution_id_fkey"
            columns: ["institution_id"]
            isOneToOne: false
            referencedRelation: "ania_institutions"
            referencedColumns: ["id"]
          },
        ]
      }
      ania_learning_activities: {
        Row: {
          academic_group_id: string
          academic_year_id: string
          activity_status: string
          activity_type: string
          assignment_id: string
          created_at: string
          created_by: string
          due_at: string | null
          id: string
          institution_id: string
          instructions: string
          max_score: number | null
          subject_id: string
          teacher_membership_id: string
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          academic_group_id: string
          academic_year_id: string
          activity_status?: string
          activity_type?: string
          assignment_id: string
          created_at?: string
          created_by?: string
          due_at?: string | null
          id?: string
          institution_id: string
          instructions: string
          max_score?: number | null
          subject_id: string
          teacher_membership_id: string
          title: string
          updated_at?: string
        }
        Update: {
          academic_group_id?: string
          academic_year_id?: string
          activity_status?: string
          activity_type?: string
          assignment_id?: string
          created_at?: string
          created_by?: string
          due_at?: string | null
          id?: string
          institution_id?: string
          instructions?: string
          max_score?: number | null
          subject_id?: string
          teacher_membership_id?: string
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "ania_learning_activities_assignment_fk"
            columns: [
              "assignment_id",
              "institution_id",
              "academic_group_id",
              "subject_id",
            ]
            isOneToOne: false
            referencedRelation: "ania_teacher_assignments"
            referencedColumns: [
              "id",
              "institution_id",
              "academic_group_id",
              "subject_id",
            ]
          },
          {
            foreignKeyName: "ania_learning_activities_assignment_teacher_fk"
            columns: [
              "assignment_id",
              "institution_id",
              "academic_group_id",
              "subject_id",
              "teacher_membership_id",
            ]
            isOneToOne: false
            referencedRelation: "ania_teacher_assignments"
            referencedColumns: [
              "id",
              "institution_id",
              "academic_group_id",
              "subject_id",
              "teacher_membership_id",
            ]
          },
          {
            foreignKeyName: "ania_learning_activities_group_fk"
            columns: ["academic_group_id", "institution_id", "academic_year_id"]
            isOneToOne: false
            referencedRelation: "ania_academic_groups"
            referencedColumns: ["id", "institution_id", "academic_year_id"]
          },
          {
            foreignKeyName: "ania_learning_activities_institution_id_fkey"
            columns: ["institution_id"]
            isOneToOne: false
            referencedRelation: "ania_institutions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ania_learning_activities_subject_fk"
            columns: ["subject_id", "institution_id"]
            isOneToOne: false
            referencedRelation: "ania_subjects"
            referencedColumns: ["id", "institution_id"]
          },
        ]
      }
      ania_learning_resources: {
        Row: {
          academic_group_id: string
          academic_year_id: string
          assignment_id: string
          created_at: string
          created_by: string
          description: string | null
          external_url: string | null
          file_name: string | null
          id: string
          institution_id: string
          mime_type: string | null
          resource_status: string
          resource_type: string
          size_bytes: number | null
          storage_path: string | null
          subject_id: string
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          academic_group_id: string
          academic_year_id: string
          assignment_id: string
          created_at?: string
          created_by?: string
          description?: string | null
          external_url?: string | null
          file_name?: string | null
          id?: string
          institution_id: string
          mime_type?: string | null
          resource_status?: string
          resource_type?: string
          size_bytes?: number | null
          storage_path?: string | null
          subject_id: string
          title: string
          updated_at?: string
        }
        Update: {
          academic_group_id?: string
          academic_year_id?: string
          assignment_id?: string
          created_at?: string
          created_by?: string
          description?: string | null
          external_url?: string | null
          file_name?: string | null
          id?: string
          institution_id?: string
          mime_type?: string | null
          resource_status?: string
          resource_type?: string
          size_bytes?: number | null
          storage_path?: string | null
          subject_id?: string
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "ania_learning_resources_assignment_id_fkey"
            columns: ["assignment_id"]
            isOneToOne: false
            referencedRelation: "ania_teacher_assignments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ania_learning_resources_assignment_scope_fk"
            columns: [
              "assignment_id",
              "institution_id",
              "academic_group_id",
              "subject_id",
            ]
            isOneToOne: false
            referencedRelation: "ania_teacher_assignments"
            referencedColumns: [
              "id",
              "institution_id",
              "academic_group_id",
              "subject_id",
            ]
          },
          {
            foreignKeyName: "ania_learning_resources_group_scope_fk"
            columns: ["academic_group_id", "institution_id", "academic_year_id"]
            isOneToOne: false
            referencedRelation: "ania_academic_groups"
            referencedColumns: ["id", "institution_id", "academic_year_id"]
          },
          {
            foreignKeyName: "ania_learning_resources_institution_id_fkey"
            columns: ["institution_id"]
            isOneToOne: false
            referencedRelation: "ania_institutions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ania_learning_resources_subject_scope_fk"
            columns: ["subject_id", "institution_id"]
            isOneToOne: false
            referencedRelation: "ania_subjects"
            referencedColumns: ["id", "institution_id"]
          },
        ]
      }
      ania_lesson_plans: {
        Row: {
          academic_group_id: string
          academic_year_id: string
          activities: string
          area_plan_unit_id: string | null
          assessment_evidence: string
          assignment_id: string
          completion_notes: string
          created_at: string
          created_by: string | null
          ends_at: string | null
          grading_period_id: string
          id: string
          institution_id: string
          learning_objective: string
          lesson_sequence: string
          lesson_status: string
          resources: string
          scheduled_on: string | null
          starts_at: string | null
          subject_id: string
          teacher_membership_id: string
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          academic_group_id: string
          academic_year_id: string
          activities?: string
          area_plan_unit_id?: string | null
          assessment_evidence?: string
          assignment_id: string
          completion_notes?: string
          created_at?: string
          created_by?: string | null
          ends_at?: string | null
          grading_period_id: string
          id?: string
          institution_id: string
          learning_objective?: string
          lesson_sequence?: string
          lesson_status?: string
          resources?: string
          scheduled_on?: string | null
          starts_at?: string | null
          subject_id: string
          teacher_membership_id: string
          title: string
          updated_at?: string
        }
        Update: {
          academic_group_id?: string
          academic_year_id?: string
          activities?: string
          area_plan_unit_id?: string | null
          assessment_evidence?: string
          assignment_id?: string
          completion_notes?: string
          created_at?: string
          created_by?: string | null
          ends_at?: string | null
          grading_period_id?: string
          id?: string
          institution_id?: string
          learning_objective?: string
          lesson_sequence?: string
          lesson_status?: string
          resources?: string
          scheduled_on?: string | null
          starts_at?: string | null
          subject_id?: string
          teacher_membership_id?: string
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "ania_lesson_assignment_scope_fk"
            columns: [
              "assignment_id",
              "institution_id",
              "teacher_membership_id",
              "academic_group_id",
              "subject_id",
            ]
            isOneToOne: false
            referencedRelation: "ania_teacher_assignments"
            referencedColumns: [
              "id",
              "institution_id",
              "teacher_membership_id",
              "academic_group_id",
              "subject_id",
            ]
          },
          {
            foreignKeyName: "ania_lesson_group_scope_fk"
            columns: ["academic_group_id", "institution_id", "academic_year_id"]
            isOneToOne: false
            referencedRelation: "ania_academic_groups"
            referencedColumns: ["id", "institution_id", "academic_year_id"]
          },
          {
            foreignKeyName: "ania_lesson_period_scope_fk"
            columns: ["grading_period_id", "academic_year_id"]
            isOneToOne: false
            referencedRelation: "ania_grading_periods"
            referencedColumns: ["id", "academic_year_id"]
          },
          {
            foreignKeyName: "ania_lesson_plans_academic_group_id_fkey"
            columns: ["academic_group_id"]
            isOneToOne: false
            referencedRelation: "ania_academic_groups"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ania_lesson_plans_academic_year_id_fkey"
            columns: ["academic_year_id"]
            isOneToOne: false
            referencedRelation: "ania_academic_years"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ania_lesson_plans_area_plan_unit_id_fkey"
            columns: ["area_plan_unit_id"]
            isOneToOne: false
            referencedRelation: "ania_area_plan_units"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ania_lesson_plans_assignment_id_fkey"
            columns: ["assignment_id"]
            isOneToOne: false
            referencedRelation: "ania_teacher_assignments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ania_lesson_plans_grading_period_id_fkey"
            columns: ["grading_period_id"]
            isOneToOne: false
            referencedRelation: "ania_grading_periods"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ania_lesson_plans_institution_id_fkey"
            columns: ["institution_id"]
            isOneToOne: false
            referencedRelation: "ania_institutions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ania_lesson_plans_subject_id_fkey"
            columns: ["subject_id"]
            isOneToOne: false
            referencedRelation: "ania_subjects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ania_lesson_plans_teacher_membership_id_fkey"
            columns: ["teacher_membership_id"]
            isOneToOne: false
            referencedRelation: "ania_memberships"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ania_lesson_subject_scope_fk"
            columns: ["subject_id", "institution_id"]
            isOneToOne: false
            referencedRelation: "ania_subjects"
            referencedColumns: ["id", "institution_id"]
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
      ania_mock_exam_attempts: {
        Row: {
          academic_group_id: string
          academic_year_id: string
          attempt_no: number
          attempt_status: string
          created_at: string
          enrollment_id: string
          exam_id: string
          id: string
          institution_id: string
          max_score: number | null
          score: number | null
          started_at: string
          student_membership_id: string
          submitted_at: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          academic_group_id: string
          academic_year_id: string
          attempt_no: number
          attempt_status?: string
          created_at?: string
          enrollment_id: string
          exam_id: string
          id?: string
          institution_id: string
          max_score?: number | null
          score?: number | null
          started_at?: string
          student_membership_id: string
          submitted_at?: string | null
          updated_at?: string
        }
        Update: {
          academic_group_id?: string
          academic_year_id?: string
          attempt_no?: number
          attempt_status?: string
          created_at?: string
          enrollment_id?: string
          exam_id?: string
          id?: string
          institution_id?: string
          max_score?: number | null
          score?: number | null
          started_at?: string
          student_membership_id?: string
          submitted_at?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "ania_mock_exam_attempts_enrollment_fk"
            columns: [
              "enrollment_id",
              "institution_id",
              "academic_group_id",
              "academic_year_id",
            ]
            isOneToOne: false
            referencedRelation: "ania_enrollments"
            referencedColumns: [
              "id",
              "institution_id",
              "academic_group_id",
              "academic_year_id",
            ]
          },
          {
            foreignKeyName: "ania_mock_exam_attempts_exam_fk"
            columns: ["exam_id", "institution_id"]
            isOneToOne: false
            referencedRelation: "ania_mock_exams"
            referencedColumns: ["id", "institution_id"]
          },
          {
            foreignKeyName: "ania_mock_exam_attempts_membership_fk"
            columns: ["student_membership_id", "institution_id"]
            isOneToOne: false
            referencedRelation: "ania_memberships"
            referencedColumns: ["id", "institution_id"]
          },
        ]
      }
      ania_mock_exam_items: {
        Row: {
          created_at: string
          exam_id: string
          id: string
          institution_id: string
          points: number
          position: number
          question_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          exam_id: string
          id?: string
          institution_id: string
          points?: number
          position?: number
          question_id: string
        }
        Update: {
          created_at?: string
          exam_id?: string
          id?: string
          institution_id?: string
          points?: number
          position?: number
          question_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "ania_mock_exam_items_exam_fk"
            columns: ["exam_id", "institution_id"]
            isOneToOne: false
            referencedRelation: "ania_mock_exams"
            referencedColumns: ["id", "institution_id"]
          },
          {
            foreignKeyName: "ania_mock_exam_items_question_fk"
            columns: ["question_id", "institution_id"]
            isOneToOne: false
            referencedRelation: "ania_questions"
            referencedColumns: ["id", "institution_id"]
          },
        ]
      }
      ania_mock_exam_responses: {
        Row: {
          answer: NonNullable<Json>
          attempt_id: string
          awarded_points: number | null
          created_at: string
          exam_item_id: string
          id: string
          institution_id: string
          is_correct: boolean | null
          question_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          answer: NonNullable<Json>
          attempt_id: string
          awarded_points?: number | null
          created_at?: string
          exam_item_id: string
          id?: string
          institution_id: string
          is_correct?: boolean | null
          question_id: string
          updated_at?: string
        }
        Update: {
          answer?: NonNullable<Json>
          attempt_id?: string
          awarded_points?: number | null
          created_at?: string
          exam_item_id?: string
          id?: string
          institution_id?: string
          is_correct?: boolean | null
          question_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "ania_mock_exam_responses_attempt_fk"
            columns: ["attempt_id", "institution_id"]
            isOneToOne: false
            referencedRelation: "ania_mock_exam_attempts"
            referencedColumns: ["id", "institution_id"]
          },
          {
            foreignKeyName: "ania_mock_exam_responses_item_fk"
            columns: ["exam_item_id", "institution_id"]
            isOneToOne: false
            referencedRelation: "ania_mock_exam_items"
            referencedColumns: ["id", "institution_id"]
          },
          {
            foreignKeyName: "ania_mock_exam_responses_question_fk"
            columns: ["question_id", "institution_id"]
            isOneToOne: false
            referencedRelation: "ania_questions"
            referencedColumns: ["id", "institution_id"]
          },
        ]
      }
      ania_mock_exams: {
        Row: {
          academic_group_id: string
          academic_year_id: string
          assignment_id: string
          attempts_allowed: number
          available_from: string | null
          available_to: string | null
          created_at: string
          created_by: string | null
          description: string
          duration_minutes: number
          exam_status: string
          grading_period_id: string | null
          id: string
          institution_id: string
          shuffle_questions: boolean
          subject_id: string
          teacher_membership_id: string
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          academic_group_id: string
          academic_year_id: string
          assignment_id: string
          attempts_allowed?: number
          available_from?: string | null
          available_to?: string | null
          created_at?: string
          created_by?: string | null
          description?: string
          duration_minutes?: number
          exam_status?: string
          grading_period_id?: string | null
          id?: string
          institution_id: string
          shuffle_questions?: boolean
          subject_id: string
          teacher_membership_id: string
          title: string
          updated_at?: string
        }
        Update: {
          academic_group_id?: string
          academic_year_id?: string
          assignment_id?: string
          attempts_allowed?: number
          available_from?: string | null
          available_to?: string | null
          created_at?: string
          created_by?: string | null
          description?: string
          duration_minutes?: number
          exam_status?: string
          grading_period_id?: string | null
          id?: string
          institution_id?: string
          shuffle_questions?: boolean
          subject_id?: string
          teacher_membership_id?: string
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "ania_mock_exams_assignment_fk"
            columns: [
              "assignment_id",
              "institution_id",
              "teacher_membership_id",
              "academic_group_id",
              "subject_id",
            ]
            isOneToOne: false
            referencedRelation: "ania_teacher_assignments"
            referencedColumns: [
              "id",
              "institution_id",
              "teacher_membership_id",
              "academic_group_id",
              "subject_id",
            ]
          },
          {
            foreignKeyName: "ania_mock_exams_group_year_fk"
            columns: ["academic_group_id", "institution_id", "academic_year_id"]
            isOneToOne: false
            referencedRelation: "ania_academic_groups"
            referencedColumns: ["id", "institution_id", "academic_year_id"]
          },
          {
            foreignKeyName: "ania_mock_exams_institution_fk"
            columns: ["institution_id"]
            isOneToOne: false
            referencedRelation: "ania_institutions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ania_mock_exams_period_fk"
            columns: ["grading_period_id", "academic_year_id"]
            isOneToOne: false
            referencedRelation: "ania_grading_periods"
            referencedColumns: ["id", "academic_year_id"]
          },
          {
            foreignKeyName: "ania_mock_exams_subject_fk"
            columns: ["subject_id", "institution_id"]
            isOneToOne: false
            referencedRelation: "ania_subjects"
            referencedColumns: ["id", "institution_id"]
          },
          {
            foreignKeyName: "ania_mock_exams_teacher_fk"
            columns: ["teacher_membership_id", "institution_id"]
            isOneToOne: false
            referencedRelation: "ania_memberships"
            referencedColumns: ["id", "institution_id"]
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
      ania_question_answer_keys: {
        Row: {
          correct_answer: NonNullable<Json>
          created_at: string
          created_by: string | null
          explanation: string
          id: string
          institution_id: string
          question_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          correct_answer: NonNullable<Json>
          created_at?: string
          created_by?: string | null
          explanation?: string
          id?: string
          institution_id: string
          question_id: string
          updated_at?: string
        }
        Update: {
          correct_answer?: NonNullable<Json>
          created_at?: string
          created_by?: string | null
          explanation?: string
          id?: string
          institution_id?: string
          question_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "ania_question_answer_keys_question_fk"
            columns: ["question_id", "institution_id"]
            isOneToOne: false
            referencedRelation: "ania_questions"
            referencedColumns: ["id", "institution_id"]
          },
        ]
      }
      ania_question_banks: {
        Row: {
          academic_group_id: string
          academic_year_id: string
          assignment_id: string
          bank_status: string
          created_at: string
          created_by: string | null
          description: string
          grade_level_id: string | null
          id: string
          institution_id: string
          subject_id: string
          teacher_membership_id: string
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          academic_group_id: string
          academic_year_id: string
          assignment_id: string
          bank_status?: string
          created_at?: string
          created_by?: string | null
          description?: string
          grade_level_id?: string | null
          id?: string
          institution_id: string
          subject_id: string
          teacher_membership_id: string
          title: string
          updated_at?: string
        }
        Update: {
          academic_group_id?: string
          academic_year_id?: string
          assignment_id?: string
          bank_status?: string
          created_at?: string
          created_by?: string | null
          description?: string
          grade_level_id?: string | null
          id?: string
          institution_id?: string
          subject_id?: string
          teacher_membership_id?: string
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "ania_question_banks_assignment_fk"
            columns: [
              "assignment_id",
              "institution_id",
              "teacher_membership_id",
              "academic_group_id",
              "subject_id",
            ]
            isOneToOne: false
            referencedRelation: "ania_teacher_assignments"
            referencedColumns: [
              "id",
              "institution_id",
              "teacher_membership_id",
              "academic_group_id",
              "subject_id",
            ]
          },
          {
            foreignKeyName: "ania_question_banks_grade_fk"
            columns: ["grade_level_id", "institution_id"]
            isOneToOne: false
            referencedRelation: "ania_grade_levels"
            referencedColumns: ["id", "institution_id"]
          },
          {
            foreignKeyName: "ania_question_banks_group_year_fk"
            columns: ["academic_group_id", "institution_id", "academic_year_id"]
            isOneToOne: false
            referencedRelation: "ania_academic_groups"
            referencedColumns: ["id", "institution_id", "academic_year_id"]
          },
          {
            foreignKeyName: "ania_question_banks_institution_fk"
            columns: ["institution_id"]
            isOneToOne: false
            referencedRelation: "ania_institutions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ania_question_banks_subject_fk"
            columns: ["subject_id", "institution_id"]
            isOneToOne: false
            referencedRelation: "ania_subjects"
            referencedColumns: ["id", "institution_id"]
          },
          {
            foreignKeyName: "ania_question_banks_teacher_fk"
            columns: ["teacher_membership_id", "institution_id"]
            isOneToOne: false
            referencedRelation: "ania_memberships"
            referencedColumns: ["id", "institution_id"]
          },
        ]
      }
      ania_questions: {
        Row: {
          assignment_id: string
          bank_id: string
          cognitive_level: string
          created_at: string
          created_by: string | null
          difficulty: string
          id: string
          institution_id: string
          options: NonNullable<Json>
          position: number
          prompt: string
          question_status: string
          question_type: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          assignment_id: string
          bank_id: string
          cognitive_level?: string
          created_at?: string
          created_by?: string | null
          difficulty?: string
          id?: string
          institution_id: string
          options?: NonNullable<Json>
          position?: number
          prompt: string
          question_status?: string
          question_type: string
          updated_at?: string
        }
        Update: {
          assignment_id?: string
          bank_id?: string
          cognitive_level?: string
          created_at?: string
          created_by?: string | null
          difficulty?: string
          id?: string
          institution_id?: string
          options?: NonNullable<Json>
          position?: number
          prompt?: string
          question_status?: string
          question_type?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "ania_questions_bank_scope_fk"
            columns: ["bank_id", "institution_id", "assignment_id"]
            isOneToOne: false
            referencedRelation: "ania_question_banks"
            referencedColumns: ["id", "institution_id", "assignment_id"]
          },
        ]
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
      ania_student_improvement_plans: {
        Row: {
          academic_group_id: string
          academic_year_id: string
          action_plan: string
          assignment_id: string
          created_at: string
          created_by: string
          ends_on: string | null
          enrollment_id: string
          evidence_of_progress: string
          id: string
          improvement_needs: string
          institution_id: string
          learning_goal: string
          plan_status: string
          review_on: string | null
          starts_on: string
          strengths: string
          student_id: string
          subject_id: string
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          academic_group_id: string
          academic_year_id: string
          action_plan: string
          assignment_id: string
          created_at?: string
          created_by?: string
          ends_on?: string | null
          enrollment_id: string
          evidence_of_progress?: string
          id?: string
          improvement_needs: string
          institution_id: string
          learning_goal: string
          plan_status?: string
          review_on?: string | null
          starts_on: string
          strengths?: string
          student_id: string
          subject_id: string
          title: string
          updated_at?: string
        }
        Update: {
          academic_group_id?: string
          academic_year_id?: string
          action_plan?: string
          assignment_id?: string
          created_at?: string
          created_by?: string
          ends_on?: string | null
          enrollment_id?: string
          evidence_of_progress?: string
          id?: string
          improvement_needs?: string
          institution_id?: string
          learning_goal?: string
          plan_status?: string
          review_on?: string | null
          starts_on?: string
          strengths?: string
          student_id?: string
          subject_id?: string
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "ania_improvement_plan_assignment_fk"
            columns: [
              "assignment_id",
              "institution_id",
              "academic_group_id",
              "subject_id",
            ]
            isOneToOne: false
            referencedRelation: "ania_teacher_assignments"
            referencedColumns: [
              "id",
              "institution_id",
              "academic_group_id",
              "subject_id",
            ]
          },
          {
            foreignKeyName: "ania_improvement_plan_enrollment_fk"
            columns: [
              "enrollment_id",
              "institution_id",
              "student_id",
              "academic_group_id",
              "academic_year_id",
            ]
            isOneToOne: false
            referencedRelation: "ania_enrollments"
            referencedColumns: [
              "id",
              "institution_id",
              "student_id",
              "academic_group_id",
              "academic_year_id",
            ]
          },
          {
            foreignKeyName: "ania_student_improvement_plans_institution_id_fkey"
            columns: ["institution_id"]
            isOneToOne: false
            referencedRelation: "ania_institutions"
            referencedColumns: ["id"]
          },
        ]
      }
      ania_student_membership_links: {
        Row: {
          created_at: string
          created_by: string | null
          id: string
          institution_id: string
          link_status: string
          student_id: string
          student_membership_id: string
          updated_at: string
          verified_at: string | null
          verified_by: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          id?: string
          institution_id: string
          link_status?: string
          student_id: string
          student_membership_id: string
          updated_at?: string
          verified_at?: string | null
          verified_by?: string | null
        }
        Update: {
          created_at?: string
          created_by?: string | null
          id?: string
          institution_id?: string
          link_status?: string
          student_id?: string
          student_membership_id?: string
          updated_at?: string
          verified_at?: string | null
          verified_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "ania_student_link_institution_fk"
            columns: ["institution_id"]
            isOneToOne: false
            referencedRelation: "ania_institutions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ania_student_link_membership_fk"
            columns: ["student_membership_id", "institution_id"]
            isOneToOne: false
            referencedRelation: "ania_memberships"
            referencedColumns: ["id", "institution_id"]
          },
          {
            foreignKeyName: "ania_student_link_student_fk"
            columns: ["student_id", "institution_id"]
            isOneToOne: false
            referencedRelation: "ania_students"
            referencedColumns: ["id", "institution_id"]
          },
        ]
      }
      ania_student_observations: {
        Row: {
          academic_group_id: string
          academic_year_id: string
          assignment_id: string | null
          created_at: string
          details: string
          enrollment_id: string
          follow_up_due: string | null
          follow_up_status: string
          guardian_visible: boolean
          id: string
          institution_id: string
          observation_type: string
          recorded_by: string
          severity: string
          student_id: string
          subject_id: string | null
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          academic_group_id: string
          academic_year_id: string
          assignment_id?: string | null
          created_at?: string
          details: string
          enrollment_id: string
          follow_up_due?: string | null
          follow_up_status?: string
          guardian_visible?: boolean
          id?: string
          institution_id: string
          observation_type: string
          recorded_by?: string
          severity?: string
          student_id: string
          subject_id?: string | null
          title: string
          updated_at?: string
        }
        Update: {
          academic_group_id?: string
          academic_year_id?: string
          assignment_id?: string | null
          created_at?: string
          details?: string
          enrollment_id?: string
          follow_up_due?: string | null
          follow_up_status?: string
          guardian_visible?: boolean
          id?: string
          institution_id?: string
          observation_type?: string
          recorded_by?: string
          severity?: string
          student_id?: string
          subject_id?: string | null
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "ania_student_observations_assignment_fk"
            columns: [
              "assignment_id",
              "institution_id",
              "academic_group_id",
              "subject_id",
            ]
            isOneToOne: false
            referencedRelation: "ania_teacher_assignments"
            referencedColumns: [
              "id",
              "institution_id",
              "academic_group_id",
              "subject_id",
            ]
          },
          {
            foreignKeyName: "ania_student_observations_group_fk"
            columns: ["academic_group_id", "institution_id", "academic_year_id"]
            isOneToOne: false
            referencedRelation: "ania_academic_groups"
            referencedColumns: ["id", "institution_id", "academic_year_id"]
          },
          {
            foreignKeyName: "ania_student_observations_institution_id_fkey"
            columns: ["institution_id"]
            isOneToOne: false
            referencedRelation: "ania_institutions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ania_student_observations_student_fk"
            columns: [
              "enrollment_id",
              "institution_id",
              "student_id",
              "academic_group_id",
              "academic_year_id",
            ]
            isOneToOne: false
            referencedRelation: "ania_enrollments"
            referencedColumns: [
              "id",
              "institution_id",
              "student_id",
              "academic_group_id",
              "academic_year_id",
            ]
          },
          {
            foreignKeyName: "ania_student_observations_subject_fk"
            columns: ["subject_id", "institution_id"]
            isOneToOne: false
            referencedRelation: "ania_subjects"
            referencedColumns: ["id", "institution_id"]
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
      ania_student_recognitions: {
        Row: {
          academic_group_id: string
          academic_year_id: string
          created_at: string
          created_by: string
          description: string
          enrollment_id: string
          id: string
          institution_id: string
          issued_at: string | null
          issued_by: string | null
          recognition_status: string
          recognition_type: string
          revocation_reason: string | null
          revoked_at: string | null
          revoked_by: string | null
          student_id: string
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          academic_group_id: string
          academic_year_id: string
          created_at?: string
          created_by?: string
          description?: string
          enrollment_id: string
          id?: string
          institution_id: string
          issued_at?: string | null
          issued_by?: string | null
          recognition_status?: string
          recognition_type: string
          revocation_reason?: string | null
          revoked_at?: string | null
          revoked_by?: string | null
          student_id: string
          title: string
          updated_at?: string
        }
        Update: {
          academic_group_id?: string
          academic_year_id?: string
          created_at?: string
          created_by?: string
          description?: string
          enrollment_id?: string
          id?: string
          institution_id?: string
          issued_at?: string | null
          issued_by?: string | null
          recognition_status?: string
          recognition_type?: string
          revocation_reason?: string | null
          revoked_at?: string | null
          revoked_by?: string | null
          student_id?: string
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "ania_student_recognitions_academic_group_id_fkey"
            columns: ["academic_group_id"]
            isOneToOne: false
            referencedRelation: "ania_academic_groups"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ania_student_recognitions_academic_year_id_fkey"
            columns: ["academic_year_id"]
            isOneToOne: false
            referencedRelation: "ania_academic_years"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ania_student_recognitions_enrollment_id_fkey"
            columns: ["enrollment_id"]
            isOneToOne: false
            referencedRelation: "ania_enrollments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ania_student_recognitions_institution_id_fkey"
            columns: ["institution_id"]
            isOneToOne: false
            referencedRelation: "ania_institutions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ania_student_recognitions_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "ania_students"
            referencedColumns: ["id"]
          },
        ]
      }
      ania_student_study_goals: {
        Row: {
          academic_group_id: string
          academic_year_id: string
          completed_at: string | null
          created_at: string
          created_by: string
          enrollment_id: string
          goal_description: string
          goal_status: string
          id: string
          institution_id: string
          student_id: string
          subject_id: string | null
          target_date: string | null
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          academic_group_id: string
          academic_year_id: string
          completed_at?: string | null
          created_at?: string
          created_by?: string
          enrollment_id: string
          goal_description: string
          goal_status?: string
          id?: string
          institution_id: string
          student_id: string
          subject_id?: string | null
          target_date?: string | null
          title: string
          updated_at?: string
        }
        Update: {
          academic_group_id?: string
          academic_year_id?: string
          completed_at?: string | null
          created_at?: string
          created_by?: string
          enrollment_id?: string
          goal_description?: string
          goal_status?: string
          id?: string
          institution_id?: string
          student_id?: string
          subject_id?: string | null
          target_date?: string | null
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "ania_student_study_goals_academic_group_id_fkey"
            columns: ["academic_group_id"]
            isOneToOne: false
            referencedRelation: "ania_academic_groups"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ania_student_study_goals_academic_year_id_fkey"
            columns: ["academic_year_id"]
            isOneToOne: false
            referencedRelation: "ania_academic_years"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ania_student_study_goals_enrollment_id_fkey"
            columns: ["enrollment_id"]
            isOneToOne: false
            referencedRelation: "ania_enrollments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ania_student_study_goals_institution_id_fkey"
            columns: ["institution_id"]
            isOneToOne: false
            referencedRelation: "ania_institutions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ania_student_study_goals_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "ania_students"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ania_student_study_goals_subject_id_fkey"
            columns: ["subject_id"]
            isOneToOne: false
            referencedRelation: "ania_subjects"
            referencedColumns: ["id"]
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
      ania_virtual_sessions: {
        Row: {
          academic_group_id: string
          academic_year_id: string
          assignment_id: string
          created_at: string
          created_by: string
          description: string
          ends_at: string
          id: string
          institution_id: string
          meeting_url: string
          session_status: string
          starts_at: string
          subject_id: string
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          academic_group_id: string
          academic_year_id: string
          assignment_id: string
          created_at?: string
          created_by?: string
          description?: string
          ends_at: string
          id?: string
          institution_id: string
          meeting_url: string
          session_status?: string
          starts_at: string
          subject_id: string
          title: string
          updated_at?: string
        }
        Update: {
          academic_group_id?: string
          academic_year_id?: string
          assignment_id?: string
          created_at?: string
          created_by?: string
          description?: string
          ends_at?: string
          id?: string
          institution_id?: string
          meeting_url?: string
          session_status?: string
          starts_at?: string
          subject_id?: string
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "ania_virtual_session_assignment_fk"
            columns: [
              "assignment_id",
              "institution_id",
              "academic_group_id",
              "subject_id",
            ]
            isOneToOne: false
            referencedRelation: "ania_teacher_assignments"
            referencedColumns: [
              "id",
              "institution_id",
              "academic_group_id",
              "subject_id",
            ]
          },
          {
            foreignKeyName: "ania_virtual_session_group_year_fk"
            columns: ["academic_group_id", "institution_id", "academic_year_id"]
            isOneToOne: false
            referencedRelation: "ania_academic_groups"
            referencedColumns: ["id", "institution_id", "academic_year_id"]
          },
          {
            foreignKeyName: "ania_virtual_sessions_institution_id_fkey"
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
      ania_create_question: {
        Args: {
          p_bank_id: string
          p_cognitive_level: string
          p_correct_answer: Json
          p_difficulty: string
          p_explanation: string
          p_institution_id: string
          p_options: Json
          p_prompt: string
          p_question_type: string
        }
        Returns: string
      }
      ania_guardian_mock_exam_results: {
        Args: { p_institution_id: string }
        Returns: {
          attempt_no: number
          attempt_status: string
          exam_title: string
          max_score: number
          score: number
          started_at: string
          student_id: string
          submitted_at: string
        }[]
      }
      ania_guardian_results: {
        Args: { p_institution_id: string }
        Returns: {
          assessment_title: string
          due_date: string
          feedback: string
          graded_at: string
          max_score: number
          period_name: string
          score: number
          student_id: string
          subject_name: string
        }[]
      }
      ania_import_students_and_enrollments: {
        Args: {
          p_academic_group_id: string
          p_academic_year_id: string
          p_institution_id: string
          p_rows: Json
        }
        Returns: Json
      }
      ania_issue_student_document: {
        Args: { p_document_type: string; p_enrollment_id: string }
        Returns: Json
      }
      ania_revoke_student_document: {
        Args: { p_document_id: string; p_reason: string }
        Returns: boolean
      }
      ania_save_mock_exam_response: {
        Args: { p_answer: Json; p_attempt_id: string; p_exam_item_id: string }
        Returns: string
      }
      ania_start_mock_exam: { Args: { p_exam_id: string }; Returns: string }
      ania_submit_mock_exam: {
        Args: { p_attempt_id: string }
        Returns: {
          attempt_status: string
          max_score: number
          score: number
        }[]
      }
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
