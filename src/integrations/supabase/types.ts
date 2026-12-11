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
    PostgrestVersion: "14.5"
  }
  public: {
    Tables: {
      ai_usage: {
        Row: {
          day: string
          kind: string
          units: number
          user_id: string
        }
        ComputedFields: never
        Insert: {
          day?: string
          kind: string
          units?: number
          user_id: string
        }
        Update: {
          day?: string
          kind?: string
          units?: number
          user_id?: string
        }
        Relationships: []
      }
      app_settings: {
        Row: {
          key: string
          updated_at: string
          value: string | null
        }
        ComputedFields: never
        Insert: {
          key: string
          updated_at?: string
          value?: string | null
        }
        Update: {
          key?: string
          updated_at?: string
          value?: string | null
        }
        Relationships: []
      }
      custom_categories: {
        Row: {
          category_id: string
          created_at: string
          icon: string
          id: string
          label_key: string
          sort_order: number
          type: string
        }
        ComputedFields: never
        Insert: {
          category_id: string
          created_at?: string
          icon?: string
          id?: string
          label_key: string
          sort_order?: number
          type: string
        }
        Update: {
          category_id?: string
          created_at?: string
          icon?: string
          id?: string
          label_key?: string
          sort_order?: number
          type?: string
        }
        Relationships: []
      }
      customer_debts: {
        Row: {
          amount: number
          created_at: string
          customer_name: string
          customer_phone: string | null
          date: string
          id: string
          user_id: string
          what: string | null
        }
        ComputedFields: never
        Insert: {
          amount: number
          created_at?: string
          customer_name: string
          customer_phone?: string | null
          date?: string
          id?: string
          user_id: string
          what?: string | null
        }
        Update: {
          amount?: number
          created_at?: string
          customer_name?: string
          customer_phone?: string | null
          date?: string
          id?: string
          user_id?: string
          what?: string | null
        }
        Relationships: []
      }
      debt_repayments: {
        Row: {
          amount: number
          created_at: string
          date: string
          debt_id: string
          id: string
          transaction_id: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          amount: number
          created_at?: string
          date?: string
          debt_id: string
          id?: string
          transaction_id?: string | null
          user_id: string
        }
        Update: {
          amount?: number
          created_at?: string
          date?: string
          debt_id?: string
          id?: string
          transaction_id?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "debt_repayments_debt_id_fkey"
            columns: ["debt_id"]
            isOneToOne: false
            referencedRelation: "customer_debts"
            referencedColumns: ["id"]
          },
        ]
      }
      demo_codes: {
        Row: {
          accepted_nda_at: string | null
          code: string
          created_at: string
          created_by: string
          expires_at: string
          id: string
          investor_email: string | null
          investor_name: string
          last_opened_at: string | null
          open_count: number
          persona: string
          revoked_at: string | null
        }
        ComputedFields: never
        Insert: {
          accepted_nda_at?: string | null
          code: string
          created_at?: string
          created_by: string
          expires_at: string
          id?: string
          investor_email?: string | null
          investor_name: string
          last_opened_at?: string | null
          open_count?: number
          persona: string
          revoked_at?: string | null
        }
        Update: {
          accepted_nda_at?: string | null
          code?: string
          created_at?: string
          created_by?: string
          expires_at?: string
          id?: string
          investor_email?: string | null
          investor_name?: string
          last_opened_at?: string | null
          open_count?: number
          persona?: string
          revoked_at?: string | null
        }
        Relationships: []
      }
      email_send_log: {
        Row: {
          created_at: string
          error_message: string | null
          id: string
          message_id: string | null
          metadata: Json | null
          recipient_email: string
          status: string
          template_name: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          error_message?: string | null
          id?: string
          message_id?: string | null
          metadata?: Json | null
          recipient_email: string
          status: string
          template_name: string
        }
        Update: {
          created_at?: string
          error_message?: string | null
          id?: string
          message_id?: string | null
          metadata?: Json | null
          recipient_email?: string
          status?: string
          template_name?: string
        }
        Relationships: []
      }
      email_send_state: {
        Row: {
          auth_email_ttl_minutes: number
          batch_size: number
          id: number
          retry_after_until: string | null
          send_delay_ms: number
          transactional_email_ttl_minutes: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          auth_email_ttl_minutes?: number
          batch_size?: number
          id?: number
          retry_after_until?: string | null
          send_delay_ms?: number
          transactional_email_ttl_minutes?: number
          updated_at?: string
        }
        Update: {
          auth_email_ttl_minutes?: number
          batch_size?: number
          id?: number
          retry_after_until?: string | null
          send_delay_ms?: number
          transactional_email_ttl_minutes?: number
          updated_at?: string
        }
        Relationships: []
      }
      email_unsubscribe_tokens: {
        Row: {
          created_at: string
          email: string
          id: string
          token_hash: string
          used_at: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          email: string
          id?: string
          token_hash: string
          used_at?: string | null
        }
        Update: {
          created_at?: string
          email?: string
          id?: string
          token_hash?: string
          used_at?: string | null
        }
        Relationships: []
      }
      health_service_reports: {
        Row: {
          created_at: string
          id: string
          note: string | null
          reason: string
          service_id: string
          status: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          note?: string | null
          reason: string
          service_id: string
          status?: string
          user_id?: string
        }
        Update: {
          created_at?: string
          id?: string
          note?: string | null
          reason?: string
          service_id?: string
          status?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "health_service_reports_service_id_fkey"
            columns: ["service_id"]
            isOneToOne: false
            referencedRelation: "health_services"
            referencedColumns: ["id"]
          },
        ]
      }
      health_services: {
        Row: {
          accepts_amu: boolean
          active: boolean
          address: string | null
          amu_note: string | null
          category: string
          checked_at: string | null
          cost_note: string | null
          created_at: string
          hours: string | null
          id: string
          name: string
          neighborhood: string | null
          next_review_at: string | null
          phone: string | null
          services_note: string | null
          source_note: string | null
          source_url: string | null
          status: string
          updated_at: string
          verified: boolean
          verified_at: string | null
          verified_by: string | null
          whatsapp: string | null
        }
        ComputedFields: never
        Insert: {
          accepts_amu?: boolean
          active?: boolean
          address?: string | null
          amu_note?: string | null
          category?: string
          checked_at?: string | null
          cost_note?: string | null
          created_at?: string
          hours?: string | null
          id?: string
          name: string
          neighborhood?: string | null
          next_review_at?: string | null
          phone?: string | null
          services_note?: string | null
          source_note?: string | null
          source_url?: string | null
          status?: string
          updated_at?: string
          verified?: boolean
          verified_at?: string | null
          verified_by?: string | null
          whatsapp?: string | null
        }
        Update: {
          accepts_amu?: boolean
          active?: boolean
          address?: string | null
          amu_note?: string | null
          category?: string
          checked_at?: string | null
          cost_note?: string | null
          created_at?: string
          hours?: string | null
          id?: string
          name?: string
          neighborhood?: string | null
          next_review_at?: string | null
          phone?: string | null
          services_note?: string | null
          source_note?: string | null
          source_url?: string | null
          status?: string
          updated_at?: string
          verified?: boolean
          verified_at?: string | null
          verified_by?: string | null
          whatsapp?: string | null
        }
        Relationships: []
      }
      insurance_records: {
        Row: {
          created_at: string
          id: string
          insurer: string
          next_payment_date: string | null
          notes: string | null
          payment_amount: number | null
          policy_number: string | null
          reminder_enabled: boolean
          renewal_date: string | null
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          insurer: string
          next_payment_date?: string | null
          notes?: string | null
          payment_amount?: number | null
          policy_number?: string | null
          reminder_enabled?: boolean
          renewal_date?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          insurer?: string
          next_payment_date?: string | null
          notes?: string | null
          payment_amount?: number | null
          policy_number?: string | null
          reminder_enabled?: boolean
          renewal_date?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      inventory_items: {
        Row: {
          alert_threshold: number
          cost_per_unit: number
          created_at: string
          id: string
          name: string
          qty: number
          unit: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          alert_threshold?: number
          cost_per_unit?: number
          created_at?: string
          id?: string
          name: string
          qty?: number
          unit?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          alert_threshold?: number
          cost_per_unit?: number
          created_at?: string
          id?: string
          name?: string
          qty?: number
          unit?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "inventory_items_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      learning_assessment_attempts: {
        Row: {
          created_at: string
          id: string
          missed_lesson_ids: string[]
          passed: boolean
          program_id: string
          score: number
          total: number
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          missed_lesson_ids?: string[]
          passed: boolean
          program_id: string
          score: number
          total: number
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          missed_lesson_ids?: string[]
          passed?: boolean
          program_id?: string
          score?: number
          total?: number
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "learning_assessment_attempts_program_id_fkey"
            columns: ["program_id"]
            isOneToOne: false
            referencedRelation: "learning_programs"
            referencedColumns: ["id"]
          },
        ]
      }
      learning_certificates: {
        Row: {
          id: string
          issued_at: string
          program_id: string
          recipient_name: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          id?: string
          issued_at?: string
          program_id: string
          recipient_name: string
          user_id: string
        }
        Update: {
          id?: string
          issued_at?: string
          program_id?: string
          recipient_name?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "learning_certificates_program_id_fkey"
            columns: ["program_id"]
            isOneToOne: false
            referencedRelation: "learning_programs"
            referencedColumns: ["id"]
          },
        ]
      }
      learning_chapters: {
        Row: {
          created_at: string
          id: string
          milestone_en: string | null
          milestone_fr: string | null
          program_id: string
          sort_order: number
          title_en: string
          title_fr: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          milestone_en?: string | null
          milestone_fr?: string | null
          program_id: string
          sort_order?: number
          title_en: string
          title_fr: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          id?: string
          milestone_en?: string | null
          milestone_fr?: string | null
          program_id?: string
          sort_order?: number
          title_en?: string
          title_fr?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "learning_chapters_program_id_fkey"
            columns: ["program_id"]
            isOneToOne: false
            referencedRelation: "learning_programs"
            referencedColumns: ["id"]
          },
        ]
      }
      learning_lessons: {
        Row: {
          chapter_id: string
          created_at: string
          desc_en: string | null
          desc_fr: string | null
          factual: boolean
          id: string
          lesson_key: string
          required: boolean
          reviewed_at: string | null
          sort_order: number
          source_url: string | null
          status: string
          title_en: string
          title_fr: string
          updated_at: string
          video_langs: string[]
          video_url: string | null
        }
        ComputedFields: never
        Insert: {
          chapter_id: string
          created_at?: string
          desc_en?: string | null
          desc_fr?: string | null
          factual?: boolean
          id?: string
          lesson_key?: string
          required?: boolean
          reviewed_at?: string | null
          sort_order?: number
          source_url?: string | null
          status?: string
          title_en: string
          title_fr: string
          updated_at?: string
          video_langs?: string[]
          video_url?: string | null
        }
        Update: {
          chapter_id?: string
          created_at?: string
          desc_en?: string | null
          desc_fr?: string | null
          factual?: boolean
          id?: string
          lesson_key?: string
          required?: boolean
          reviewed_at?: string | null
          sort_order?: number
          source_url?: string | null
          status?: string
          title_en?: string
          title_fr?: string
          updated_at?: string
          video_langs?: string[]
          video_url?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "learning_lessons_chapter_id_fkey"
            columns: ["chapter_id"]
            isOneToOne: false
            referencedRelation: "learning_chapters"
            referencedColumns: ["id"]
          },
        ]
      }
      learning_programs: {
        Row: {
          active: boolean
          certificate_awarded_en: string
          certificate_awarded_fr: string
          certificate_body_en: string
          certificate_body_fr: string
          certificate_closing_en: string
          certificate_closing_fr: string
          certificate_kicker_en: string
          certificate_kicker_fr: string
          certificate_note_en: string
          certificate_note_fr: string
          certificate_title_en: string
          certificate_title_fr: string
          created_at: string
          id: string
          intro_en: string | null
          intro_fr: string | null
          level_name_en: string
          level_name_fr: string
          level_number: number
          pass_percent: number
          slug: string
          sort_order: number
          title_en: string
          title_fr: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          certificate_awarded_en?: string
          certificate_awarded_fr?: string
          certificate_body_en: string
          certificate_body_fr: string
          certificate_closing_en?: string
          certificate_closing_fr?: string
          certificate_kicker_en?: string
          certificate_kicker_fr?: string
          certificate_note_en: string
          certificate_note_fr: string
          certificate_title_en: string
          certificate_title_fr: string
          created_at?: string
          id?: string
          intro_en?: string | null
          intro_fr?: string | null
          level_name_en?: string
          level_name_fr?: string
          level_number?: number
          pass_percent?: number
          slug: string
          sort_order?: number
          title_en: string
          title_fr: string
          updated_at?: string
        }
        Update: {
          active?: boolean
          certificate_awarded_en?: string
          certificate_awarded_fr?: string
          certificate_body_en?: string
          certificate_body_fr?: string
          certificate_closing_en?: string
          certificate_closing_fr?: string
          certificate_kicker_en?: string
          certificate_kicker_fr?: string
          certificate_note_en?: string
          certificate_note_fr?: string
          certificate_title_en?: string
          certificate_title_fr?: string
          created_at?: string
          id?: string
          intro_en?: string | null
          intro_fr?: string | null
          level_name_en?: string
          level_name_fr?: string
          level_number?: number
          pass_percent?: number
          slug?: string
          sort_order?: number
          title_en?: string
          title_fr?: string
          updated_at?: string
        }
        Relationships: []
      }
      learning_questions: {
        Row: {
          audio_key: string | null
          correct_index: number
          created_at: string
          id: string
          in_final: boolean
          lesson_id: string
          options_en: string[]
          options_fr: string[]
          question_en: string
          question_fr: string
          sort_order: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          audio_key?: string | null
          correct_index?: number
          created_at?: string
          id?: string
          in_final?: boolean
          lesson_id: string
          options_en: string[]
          options_fr: string[]
          question_en: string
          question_fr: string
          sort_order?: number
          updated_at?: string
        }
        Update: {
          audio_key?: string | null
          correct_index?: number
          created_at?: string
          id?: string
          in_final?: boolean
          lesson_id?: string
          options_en?: string[]
          options_fr?: string[]
          question_en?: string
          question_fr?: string
          sort_order?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "learning_questions_lesson_id_fkey"
            columns: ["lesson_id"]
            isOneToOne: false
            referencedRelation: "learning_lessons"
            referencedColumns: ["id"]
          },
        ]
      }
      lenders: {
        Row: {
          approval_time_max_days: number
          approval_time_min_days: number
          available_terms: number[]
          average_rating: number
          created_at: string
          description: string | null
          email: string | null
          id: string
          interest_rate: number
          logo_url: string | null
          max_loan_amount: number
          min_loan_amount: number
          name: string
          phone: string | null
          review_count: number
          sort_order: number
          status: string
          updated_at: string
          website: string | null
          whatsapp_number: string | null
        }
        ComputedFields: never
        Insert: {
          approval_time_max_days?: number
          approval_time_min_days?: number
          available_terms?: number[]
          average_rating?: number
          created_at?: string
          description?: string | null
          email?: string | null
          id?: string
          interest_rate?: number
          logo_url?: string | null
          max_loan_amount?: number
          min_loan_amount?: number
          name: string
          phone?: string | null
          review_count?: number
          sort_order?: number
          status?: string
          updated_at?: string
          website?: string | null
          whatsapp_number?: string | null
        }
        Update: {
          approval_time_max_days?: number
          approval_time_min_days?: number
          available_terms?: number[]
          average_rating?: number
          created_at?: string
          description?: string | null
          email?: string | null
          id?: string
          interest_rate?: number
          logo_url?: string | null
          max_loan_amount?: number
          min_loan_amount?: number
          name?: string
          phone?: string | null
          review_count?: number
          sort_order?: number
          status?: string
          updated_at?: string
          website?: string | null
          whatsapp_number?: string | null
        }
        Relationships: []
      }
      lesson_progress: {
        Row: {
          completed: boolean
          id: string
          lesson_id: string
          quiz_score: number | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          completed?: boolean
          id?: string
          lesson_id: string
          quiz_score?: number | null
          user_id: string
        }
        Update: {
          completed?: boolean
          id?: string
          lesson_id?: string
          quiz_score?: number | null
          user_id?: string
        }
        Relationships: []
      }
      loan_applications: {
        Row: {
          applied_at: string | null
          approved_at: string | null
          created_at: string
          expected_funding_date: string | null
          funded_at: string | null
          id: string
          lender_id: string
          loan_amount: number
          loan_purpose: string | null
          loan_purpose_details: string | null
          loan_term_months: number
          monthly_payment: number
          rejection_reason: string | null
          status: string
          total_interest: number
          total_repayment: number
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          applied_at?: string | null
          approved_at?: string | null
          created_at?: string
          expected_funding_date?: string | null
          funded_at?: string | null
          id?: string
          lender_id: string
          loan_amount: number
          loan_purpose?: string | null
          loan_purpose_details?: string | null
          loan_term_months: number
          monthly_payment?: number
          rejection_reason?: string | null
          status?: string
          total_interest?: number
          total_repayment?: number
          updated_at?: string
          user_id: string
        }
        Update: {
          applied_at?: string | null
          approved_at?: string | null
          created_at?: string
          expected_funding_date?: string | null
          funded_at?: string | null
          id?: string
          lender_id?: string
          loan_amount?: number
          loan_purpose?: string | null
          loan_purpose_details?: string | null
          loan_term_months?: number
          monthly_payment?: number
          rejection_reason?: string | null
          status?: string
          total_interest?: number
          total_repayment?: number
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "loan_applications_lender_id_fkey"
            columns: ["lender_id"]
            isOneToOne: false
            referencedRelation: "lenders"
            referencedColumns: ["id"]
          },
        ]
      }
      loan_deferments: {
        Row: {
          approved_at: string | null
          created_at: string
          id: string
          lender_response: string | null
          loan_application_id: string
          payment_number: number | null
          reason: string
          reason_details: string | null
          requested_deferment_months: number
          status: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          approved_at?: string | null
          created_at?: string
          id?: string
          lender_response?: string | null
          loan_application_id: string
          payment_number?: number | null
          reason: string
          reason_details?: string | null
          requested_deferment_months?: number
          status?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          approved_at?: string | null
          created_at?: string
          id?: string
          lender_response?: string | null
          loan_application_id?: string
          payment_number?: number | null
          reason?: string
          reason_details?: string | null
          requested_deferment_months?: number
          status?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "loan_deferments_loan_application_id_fkey"
            columns: ["loan_application_id"]
            isOneToOne: false
            referencedRelation: "loan_applications"
            referencedColumns: ["id"]
          },
        ]
      }
      loan_payments: {
        Row: {
          amount: number
          created_at: string
          due_date: string
          id: string
          loan_application_id: string
          paid_amount: number | null
          paid_date: string | null
          payment_method: string | null
          payment_number: number
          status: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          amount: number
          created_at?: string
          due_date: string
          id?: string
          loan_application_id: string
          paid_amount?: number | null
          paid_date?: string | null
          payment_method?: string | null
          payment_number: number
          status?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          amount?: number
          created_at?: string
          due_date?: string
          id?: string
          loan_application_id?: string
          paid_amount?: number | null
          paid_date?: string | null
          payment_method?: string | null
          payment_number?: number
          status?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "loan_payments_loan_application_id_fkey"
            columns: ["loan_application_id"]
            isOneToOne: false
            referencedRelation: "loan_applications"
            referencedColumns: ["id"]
          },
        ]
      }
      login_attempts: {
        Row: {
          fail_count: number
          first_failed_at: string
          last_failed_at: string
          locked_until: string | null
          phone: string
        }
        ComputedFields: never
        Insert: {
          fail_count?: number
          first_failed_at?: string
          last_failed_at?: string
          locked_until?: string | null
          phone: string
        }
        Update: {
          fail_count?: number
          first_failed_at?: string
          last_failed_at?: string
          locked_until?: string | null
          phone?: string
        }
        Relationships: []
      }
      mfi_invites: {
        Row: {
          accepted_at: string | null
          created_at: string
          email: string
          expires_at: string
          id: string
          invited_by: string
          org_id: string
          seat_role: string
          token: string
        }
        ComputedFields: never
        Insert: {
          accepted_at?: string | null
          created_at?: string
          email: string
          expires_at?: string
          id?: string
          invited_by: string
          org_id: string
          seat_role?: string
          token: string
        }
        Update: {
          accepted_at?: string | null
          created_at?: string
          email?: string
          expires_at?: string
          id?: string
          invited_by?: string
          org_id?: string
          seat_role?: string
          token?: string
        }
        Relationships: [
          {
            foreignKeyName: "mfi_invites_org_id_fkey"
            columns: ["org_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      mfi_staff_orgs: {
        Row: {
          created_at: string
          id: string
          org_id: string
          seat_role: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          org_id: string
          seat_role?: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          org_id?: string
          seat_role?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "mfi_staff_orgs_org_id_fkey"
            columns: ["org_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      nuse_score_inquiries: {
        Row: {
          checklist: NonNullable<Json>
          client_id: string
          created_at: string
          estimated_score_at_review: number
          id: string
          notes: string | null
          org_id: string
          reviewed_at: string
          reviewer_id: string
          reviewer_name: string | null
          status: string
          updated_at: string
          valid_until: string
          verified_score: number
        }
        ComputedFields: never
        Insert: {
          checklist?: NonNullable<Json>
          client_id: string
          created_at?: string
          estimated_score_at_review?: number
          id?: string
          notes?: string | null
          org_id: string
          reviewed_at?: string
          reviewer_id: string
          reviewer_name?: string | null
          status?: string
          updated_at?: string
          valid_until?: string
          verified_score?: number
        }
        Update: {
          checklist?: NonNullable<Json>
          client_id?: string
          created_at?: string
          estimated_score_at_review?: number
          id?: string
          notes?: string | null
          org_id?: string
          reviewed_at?: string
          reviewer_id?: string
          reviewer_name?: string | null
          status?: string
          updated_at?: string
          valid_until?: string
          verified_score?: number
        }
        Relationships: [
          {
            foreignKeyName: "nuse_score_inquiries_org_id_fkey"
            columns: ["org_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      nuse_scores: {
        Row: {
          avg_monthly_expense: number
          avg_monthly_income: number
          avg_monthly_profit: number
          breakdown: NonNullable<Json>
          computed_at: string
          created_at: string
          days_tracked: number
          id: string
          recommended_max: number
          recommended_min: number
          score: number
          tier: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          avg_monthly_expense?: number
          avg_monthly_income?: number
          avg_monthly_profit?: number
          breakdown?: NonNullable<Json>
          computed_at?: string
          created_at?: string
          days_tracked?: number
          id?: string
          recommended_max?: number
          recommended_min?: number
          score?: number
          tier?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          avg_monthly_expense?: number
          avg_monthly_income?: number
          avg_monthly_profit?: number
          breakdown?: NonNullable<Json>
          computed_at?: string
          created_at?: string
          days_tracked?: number
          id?: string
          recommended_max?: number
          recommended_min?: number
          score?: number
          tier?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      organizations: {
        Row: {
          address_city: string | null
          address_country: string | null
          address_street: string | null
          client_count_estimate: number | null
          contact_email: string | null
          contact_phone: string | null
          created_at: string
          description: string | null
          id: string
          license_number: string | null
          logo_url: string | null
          name: string
          registration_number: string | null
          slug: string
          staff_count: number | null
          status: string
          updated_at: string
          website: string | null
        }
        ComputedFields: never
        Insert: {
          address_city?: string | null
          address_country?: string | null
          address_street?: string | null
          client_count_estimate?: number | null
          contact_email?: string | null
          contact_phone?: string | null
          created_at?: string
          description?: string | null
          id?: string
          license_number?: string | null
          logo_url?: string | null
          name: string
          registration_number?: string | null
          slug: string
          staff_count?: number | null
          status?: string
          updated_at?: string
          website?: string | null
        }
        Update: {
          address_city?: string | null
          address_country?: string | null
          address_street?: string | null
          client_count_estimate?: number | null
          contact_email?: string | null
          contact_phone?: string | null
          created_at?: string
          description?: string | null
          id?: string
          license_number?: string | null
          logo_url?: string | null
          name?: string
          registration_number?: string | null
          slug?: string
          staff_count?: number | null
          status?: string
          updated_at?: string
          website?: string | null
        }
        Relationships: []
      }
      partner_requests: {
        Row: {
          admin_note: string | null
          created_at: string | null
          email: string
          id: string
          message: string | null
          name: string
          organization: string
          phone: string | null
          reviewed_at: string | null
          status: string
        }
        ComputedFields: never
        Insert: {
          admin_note?: string | null
          created_at?: string | null
          email: string
          id?: string
          message?: string | null
          name: string
          organization: string
          phone?: string | null
          reviewed_at?: string | null
          status?: string
        }
        Update: {
          admin_note?: string | null
          created_at?: string | null
          email?: string
          id?: string
          message?: string | null
          name?: string
          organization?: string
          phone?: string | null
          reviewed_at?: string | null
          status?: string
        }
        Relationships: []
      }
      pharmacy_duty_entries: {
        Row: {
          created_at: string
          id: string
          neighborhood: string | null
          pharmacy_name: string
          phone: string | null
          roster_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          neighborhood?: string | null
          pharmacy_name: string
          phone?: string | null
          roster_id: string
        }
        Update: {
          created_at?: string
          id?: string
          neighborhood?: string | null
          pharmacy_name?: string
          phone?: string | null
          roster_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "pharmacy_duty_entries_roster_id_fkey"
            columns: ["roster_id"]
            isOneToOne: false
            referencedRelation: "pharmacy_duty_rosters"
            referencedColumns: ["id"]
          },
        ]
      }
      pharmacy_duty_rosters: {
        Row: {
          checked_at: string
          created_at: string
          created_by: string | null
          id: string
          note: string | null
          source_url: string
          valid_from: string
          valid_through: string
        }
        ComputedFields: never
        Insert: {
          checked_at: string
          created_at?: string
          created_by?: string | null
          id?: string
          note?: string | null
          source_url: string
          valid_from: string
          valid_through: string
        }
        Update: {
          checked_at?: string
          created_at?: string
          created_by?: string | null
          id?: string
          note?: string | null
          source_url?: string
          valid_from?: string
          valid_through?: string
        }
        Relationships: []
      }
      phone_verifications: {
        Row: {
          attempts: number
          code_hash: string
          code_plain: string | null
          created_at: string
          expires_at: string
          id: string
          phone: string
          request_token_hash: string | null
          verified_at: string | null
        }
        ComputedFields: never
        Insert: {
          attempts?: number
          code_hash: string
          code_plain?: string | null
          created_at?: string
          expires_at: string
          id?: string
          phone: string
          request_token_hash?: string | null
          verified_at?: string | null
        }
        Update: {
          attempts?: number
          code_hash?: string
          code_plain?: string | null
          created_at?: string
          expires_at?: string
          id?: string
          phone?: string
          request_token_hash?: string | null
          verified_at?: string | null
        }
        Relationships: []
      }
      pin_credentials: {
        Row: {
          created_at: string
          failed_attempts: number
          failed_since_login: number
          locked_until: string | null
          lockouts: number
          pin_hash: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          failed_attempts?: number
          failed_since_login?: number
          locked_until?: string | null
          lockouts?: number
          pin_hash: string
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          failed_attempts?: number
          failed_since_login?: number
          locked_until?: string | null
          lockouts?: number
          pin_hash?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      pin_reset_requests: {
        Row: {
          created_at: string
          handled_at: string | null
          handled_by: string | null
          id: string
          name: string
          note: string | null
          phone: string
          status: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          handled_at?: string | null
          handled_by?: string | null
          id?: string
          name: string
          note?: string | null
          phone: string
          status?: string
        }
        Update: {
          created_at?: string
          handled_at?: string | null
          handled_by?: string | null
          id?: string
          name?: string
          note?: string | null
          phone?: string
          status?: string
        }
        Relationships: []
      }
      pro_goals: {
        Row: {
          created_at: string
          id: string
          target: number
          type: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          target: number
          type: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          target?: number
          type?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "pro_goals_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      pro_lessons: {
        Row: {
          active: boolean
          created_at: string
          description_en: string
          description_fr: string
          duration_label: string
          id: string
          order_index: number
          tags: string[]
          thumbnail_url: string | null
          title_en: string
          title_fr: string
          updated_at: string
          video_url: string | null
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          created_at?: string
          description_en?: string
          description_fr?: string
          duration_label?: string
          id?: string
          order_index?: number
          tags?: string[]
          thumbnail_url?: string | null
          title_en: string
          title_fr: string
          updated_at?: string
          video_url?: string | null
        }
        Update: {
          active?: boolean
          created_at?: string
          description_en?: string
          description_fr?: string
          duration_label?: string
          id?: string
          order_index?: number
          tags?: string[]
          thumbnail_url?: string | null
          title_en?: string
          title_fr?: string
          updated_at?: string
          video_url?: string | null
        }
        Relationships: []
      }
      product_sales: {
        Row: {
          amount: number
          created_at: string
          date: string
          id: string
          on_credit: boolean
          product_id: string
          qty: number
          unit_cost: number | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          amount: number
          created_at?: string
          date?: string
          id?: string
          on_credit?: boolean
          product_id: string
          qty: number
          unit_cost?: number | null
          user_id: string
        }
        Update: {
          amount?: number
          created_at?: string
          date?: string
          id?: string
          on_credit?: boolean
          product_id?: string
          qty?: number
          unit_cost?: number | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "product_sales_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
        ]
      }
      products: {
        Row: {
          cost_price: number | null
          created_at: string
          id: string
          name: string
          photo_path: string | null
          price: number | null
          quantity: number
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          cost_price?: number | null
          created_at?: string
          id?: string
          name: string
          photo_path?: string | null
          price?: number | null
          quantity?: number
          updated_at?: string
          user_id: string
        }
        Update: {
          cost_price?: number | null
          created_at?: string
          id?: string
          name?: string
          photo_path?: string | null
          price?: number | null
          quantity?: number
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      profiles: {
        Row: {
          avatar_path: string | null
          business_types: string[] | null
          consent_at: string | null
          consent_version: string | null
          created_at: string
          currency: string
          id: string
          language: string
          mfi_id: string | null
          must_change_pin: boolean
          name: string
          onboarding_complete: boolean
          phone: string
          shop_name: string | null
          tier: string
          work_location: string | null
        }
        ComputedFields: never
        Insert: {
          avatar_path?: string | null
          business_types?: string[] | null
          consent_at?: string | null
          consent_version?: string | null
          created_at?: string
          currency?: string
          id: string
          language?: string
          mfi_id?: string | null
          must_change_pin?: boolean
          name?: string
          onboarding_complete?: boolean
          phone?: string
          shop_name?: string | null
          tier?: string
          work_location?: string | null
        }
        Update: {
          avatar_path?: string | null
          business_types?: string[] | null
          consent_at?: string | null
          consent_version?: string | null
          created_at?: string
          currency?: string
          id?: string
          language?: string
          mfi_id?: string | null
          must_change_pin?: boolean
          name?: string
          onboarding_complete?: boolean
          phone?: string
          shop_name?: string | null
          tier?: string
          work_location?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "profiles_mfi_id_fkey"
            columns: ["mfi_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      savings_contributions: {
        Row: {
          amount: number
          created_at: string
          date: string
          goal_id: string
          id: string
          transaction_id: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          amount: number
          created_at?: string
          date?: string
          goal_id: string
          id?: string
          transaction_id?: string | null
          user_id: string
        }
        Update: {
          amount?: number
          created_at?: string
          date?: string
          goal_id?: string
          id?: string
          transaction_id?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "savings_contributions_goal_id_fkey"
            columns: ["goal_id"]
            isOneToOne: false
            referencedRelation: "savings_goals"
            referencedColumns: ["id"]
          },
        ]
      }
      savings_goals: {
        Row: {
          archived: boolean
          created_at: string
          goal_type: string
          id: string
          name: string
          next_reminder_date: string | null
          reminder_enabled: boolean
          rhythm: string
          rhythm_amount: number | null
          target_amount: number
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          archived?: boolean
          created_at?: string
          goal_type?: string
          id?: string
          name: string
          next_reminder_date?: string | null
          reminder_enabled?: boolean
          rhythm?: string
          rhythm_amount?: number | null
          target_amount?: number
          updated_at?: string
          user_id: string
        }
        Update: {
          archived?: boolean
          created_at?: string
          goal_type?: string
          id?: string
          name?: string
          next_reminder_date?: string | null
          reminder_enabled?: boolean
          rhythm?: string
          rhythm_amount?: number | null
          target_amount?: number
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      self_declared_loans: {
        Row: {
          amount: number
          created_at: string
          frequency: string
          id: string
          lender_name: string
          monthly_payment: number | null
          next_due_date: string | null
          notes: string | null
          reminder_offset_days: number | null
          started_on: string | null
          status: string
          term_months: number | null
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          amount?: number
          created_at?: string
          frequency?: string
          id?: string
          lender_name: string
          monthly_payment?: number | null
          next_due_date?: string | null
          notes?: string | null
          reminder_offset_days?: number | null
          started_on?: string | null
          status?: string
          term_months?: number | null
          updated_at?: string
          user_id: string
        }
        Update: {
          amount?: number
          created_at?: string
          frequency?: string
          id?: string
          lender_name?: string
          monthly_payment?: number | null
          next_due_date?: string | null
          notes?: string | null
          reminder_offset_days?: number | null
          started_on?: string | null
          status?: string
          term_months?: number | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      suppressed_emails: {
        Row: {
          created_at: string
          email: string
          id: string
          metadata: Json | null
          reason: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          email: string
          id?: string
          metadata?: Json | null
          reason: string
        }
        Update: {
          created_at?: string
          email?: string
          id?: string
          metadata?: Json | null
          reason?: string
        }
        Relationships: []
      }
      transactions: {
        Row: {
          amount: number
          category: string | null
          created_at: string
          date: string
          description: string | null
          id: string
          type: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          amount: number
          category?: string | null
          created_at?: string
          date?: string
          description?: string | null
          id?: string
          type: string
          user_id: string
        }
        Update: {
          amount?: number
          category?: string | null
          created_at?: string
          date?: string
          description?: string | null
          id?: string
          type?: string
          user_id?: string
        }
        Relationships: []
      }
      user_roles: {
        Row: {
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
      voice_corrections: {
        Row: {
          audio_path: string | null
          consent_to_training: boolean
          corrected_transcript: string
          created_at: string
          id: string
          language: string
          original_transcript: string
          reviewed_for_training: boolean
          training_approved_at: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          audio_path?: string | null
          consent_to_training?: boolean
          corrected_transcript: string
          created_at?: string
          id?: string
          language: string
          original_transcript?: string
          reviewed_for_training?: boolean
          training_approved_at?: string | null
          user_id: string
        }
        Update: {
          audio_path?: string | null
          consent_to_training?: boolean
          corrected_transcript?: string
          created_at?: string
          id?: string
          language?: string
          original_transcript?: string
          reviewed_for_training?: boolean
          training_approved_at?: string | null
          user_id?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      admin_get_pending_phone_code: {
        Args: { _phone: string }
        Returns: {
          attempts: number
          code: string
          expires_at: string
        }[]
      }
      claim_pin_attempt: { Args: { _user_id: string }; Returns: Json }
      clear_login_attempts: { Args: { _phone: string }; Returns: undefined }
      complete_lesson: {
        Args: { _answers: Json; _lesson_key: string }
        Returns: number
      }
      current_score_status: { Args: { _client_id: string }; Returns: string }
      current_user_has_role: {
        Args: { _role: Database["public"]["Enums"]["app_role"] }
        Returns: boolean
      }
      current_user_org_id: { Args: Record<PropertyKey, never>; Returns: string }
      delete_email: {
        Args: { message_id: number; queue_name: string }
        Returns: boolean
      }
      email_queue_dispatch: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      enqueue_email: {
        Args: { payload: Json; queue_name: string }
        Returns: number
      }
      get_admin_whatsapp: { Args: Record<PropertyKey, never>; Returns: string }
      get_lenders_public: {
        Args: Record<PropertyKey, never>
        Returns: {
          approval_time_max_days: number
          approval_time_min_days: number
          available_terms: number[]
          average_rating: number
          created_at: string
          description: string
          id: string
          interest_rate: number
          logo_url: string
          max_loan_amount: number
          min_loan_amount: number
          name: string
          review_count: number
          sort_order: number
          status: string
          updated_at: string
          website: string
          whatsapp_number: string
        }[]
      }
      get_support_whatsapp: {
        Args: Record<PropertyKey, never>
        Returns: string
      }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      is_learning_admin: { Args: Record<PropertyKey, never>; Returns: boolean }
      is_mfi_owner_of_org: { Args: { _org_id: string }; Returns: boolean }
      is_mfi_staff_for_client: {
        Args: { _client_id: string }
        Returns: boolean
      }
      is_super_admin: { Args: { _user_id: string }; Returns: boolean }
      link_client_to_org: {
        Args: { _org_id: string; _phone: string }
        Returns: string
      }
      loan_request_status: { Args: { _user_id: string }; Returns: Json }
      login_attempt_status: { Args: { _phone: string }; Returns: Json }
      move_to_dlq: {
        Args: {
          dlq_name: string
          message_id: number
          payload: Json
          source_queue: string
        }
        Returns: number
      }
      pin_login_succeeded: { Args: { _user_id: string }; Returns: number }
      read_email_batch: {
        Args: { batch_size: number; queue_name: string; vt: number }
        Returns: {
          message: Json
          msg_id: number
          read_ct: number
        }[]
      }
      record_financial_operation: {
        Args: { _kind: string; _operation_id: string; _payload: Json }
        Returns: undefined
      }
      record_login_failure: { Args: { _phone: string }; Returns: Json }
      record_stock_sale: {
        Args: {
          _amount: number
          _date: string
          _on_credit: boolean
          _product_id: string
          _qty: number
          _sale_id: string
          _unit_cost: number
        }
        Returns: number
      }
      sell_product: {
        Args: { _product_id: string; _qty: number }
        Returns: number
      }
      submit_final_assessment: {
        Args: { _answers: Json; _program_id: string }
        Returns: Json
      }
      transaction_overview: {
        Args: { _user_id?: string }
        Returns: {
          amount: number
          category: string
          created_at: string
          date: string
          description: string
          entry_count: number
          id: string
          type: string
          user_id: string
        }[]
      }
      unlink_client_from_org: {
        Args: { _client_id: string }
        Returns: undefined
      }
      use_ai_quota: {
        Args: {
          _kind: string
          _limit: number
          _units: number
          _user_id: string
        }
        Returns: boolean
      }
      withdraw_loan_application: {
        Args: { _application_id: string }
        Returns: undefined
      }
    }
    Enums: {
      app_role: "admin" | "user" | "super_admin" | "mfi_staff"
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
    Enums: {
      app_role: ["admin", "user", "super_admin", "mfi_staff"],
    },
  },
} as const
