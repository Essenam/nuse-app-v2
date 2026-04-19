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
      app_settings: {
        Row: {
          key: string
          updated_at: string
          value: string | null
        }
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
          {
            foreignKeyName: "loan_applications_lender_id_fkey"
            columns: ["lender_id"]
            isOneToOne: false
            referencedRelation: "lenders_admin"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "loan_applications_lender_id_fkey"
            columns: ["lender_id"]
            isOneToOne: false
            referencedRelation: "lenders_public"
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
      nuse_scores: {
        Row: {
          avg_monthly_expense: number
          avg_monthly_income: number
          avg_monthly_profit: number
          breakdown: Json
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
        Insert: {
          avg_monthly_expense?: number
          avg_monthly_income?: number
          avg_monthly_profit?: number
          breakdown?: Json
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
          breakdown?: Json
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
      profiles: {
        Row: {
          business_types: string[] | null
          created_at: string
          id: string
          language: string
          must_change_pin: boolean
          name: string
          onboarding_complete: boolean
          phone: string
          work_location: string | null
        }
        Insert: {
          business_types?: string[] | null
          created_at?: string
          id: string
          language?: string
          must_change_pin?: boolean
          name?: string
          onboarding_complete?: boolean
          phone?: string
          work_location?: string | null
        }
        Update: {
          business_types?: string[] | null
          created_at?: string
          id?: string
          language?: string
          must_change_pin?: boolean
          name?: string
          onboarding_complete?: boolean
          phone?: string
          work_location?: string | null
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
          corrected_transcript: string
          created_at: string
          id: string
          language: string
          original_transcript: string
          user_id: string
        }
        Insert: {
          audio_path?: string | null
          corrected_transcript: string
          created_at?: string
          id?: string
          language: string
          original_transcript?: string
          user_id: string
        }
        Update: {
          audio_path?: string | null
          corrected_transcript?: string
          created_at?: string
          id?: string
          language?: string
          original_transcript?: string
          user_id?: string
        }
        Relationships: []
      }
    }
    Views: {
      lenders_admin: {
        Row: {
          approval_time_max_days: number | null
          approval_time_min_days: number | null
          available_terms: number[] | null
          average_rating: number | null
          created_at: string | null
          description: string | null
          email: string | null
          id: string | null
          interest_rate: number | null
          logo_url: string | null
          max_loan_amount: number | null
          min_loan_amount: number | null
          name: string | null
          phone: string | null
          review_count: number | null
          sort_order: number | null
          status: string | null
          updated_at: string | null
          website: string | null
          whatsapp_number: string | null
        }
        Insert: {
          approval_time_max_days?: number | null
          approval_time_min_days?: number | null
          available_terms?: number[] | null
          average_rating?: number | null
          created_at?: string | null
          description?: string | null
          email?: string | null
          id?: string | null
          interest_rate?: number | null
          logo_url?: string | null
          max_loan_amount?: number | null
          min_loan_amount?: number | null
          name?: string | null
          phone?: string | null
          review_count?: number | null
          sort_order?: number | null
          status?: string | null
          updated_at?: string | null
          website?: string | null
          whatsapp_number?: string | null
        }
        Update: {
          approval_time_max_days?: number | null
          approval_time_min_days?: number | null
          available_terms?: number[] | null
          average_rating?: number | null
          created_at?: string | null
          description?: string | null
          email?: string | null
          id?: string | null
          interest_rate?: number | null
          logo_url?: string | null
          max_loan_amount?: number | null
          min_loan_amount?: number | null
          name?: string | null
          phone?: string | null
          review_count?: number | null
          sort_order?: number | null
          status?: string | null
          updated_at?: string | null
          website?: string | null
          whatsapp_number?: string | null
        }
        Relationships: []
      }
      lenders_public: {
        Row: {
          approval_time_max_days: number | null
          approval_time_min_days: number | null
          available_terms: number[] | null
          average_rating: number | null
          created_at: string | null
          description: string | null
          id: string | null
          interest_rate: number | null
          logo_url: string | null
          max_loan_amount: number | null
          min_loan_amount: number | null
          name: string | null
          review_count: number | null
          sort_order: number | null
          status: string | null
          updated_at: string | null
          website: string | null
          whatsapp_number: string | null
        }
        Insert: {
          approval_time_max_days?: number | null
          approval_time_min_days?: number | null
          available_terms?: number[] | null
          average_rating?: number | null
          created_at?: string | null
          description?: string | null
          id?: string | null
          interest_rate?: number | null
          logo_url?: string | null
          max_loan_amount?: number | null
          min_loan_amount?: number | null
          name?: string | null
          review_count?: number | null
          sort_order?: number | null
          status?: string | null
          updated_at?: string | null
          website?: string | null
          whatsapp_number?: string | null
        }
        Update: {
          approval_time_max_days?: number | null
          approval_time_min_days?: number | null
          available_terms?: number[] | null
          average_rating?: number | null
          created_at?: string | null
          description?: string | null
          id?: string | null
          interest_rate?: number | null
          logo_url?: string | null
          max_loan_amount?: number | null
          min_loan_amount?: number | null
          name?: string | null
          review_count?: number | null
          sort_order?: number | null
          status?: string | null
          updated_at?: string | null
          website?: string | null
          whatsapp_number?: string | null
        }
        Relationships: []
      }
    }
    Functions: {
      current_user_has_role: {
        Args: { _role: Database["public"]["Enums"]["app_role"] }
        Returns: boolean
      }
      get_admin_whatsapp: { Args: never; Returns: string }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      is_super_admin: { Args: { _user_id: string }; Returns: boolean }
      withdraw_loan_application: {
        Args: { _application_id: string }
        Returns: undefined
      }
    }
    Enums: {
      app_role: "admin" | "user" | "super_admin"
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never,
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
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
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never,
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
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never,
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
      app_role: ["admin", "user", "super_admin"],
    },
  },
} as const
