// Generated from the database. Do not edit by hand; see docs/architecture.md.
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
    PostgrestVersion: "17.2"
  }
  public: {
    Tables: {
      commands: {
        Row: {
          created_at: string
          created_by: string | null
          device_id: string
          done_at: string | null
          expires_at: string
          id: number
          note: string | null
          received_at: string | null
          status: string
          type: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          device_id: string
          done_at?: string | null
          expires_at?: string
          id?: never
          note?: string | null
          received_at?: string | null
          status?: string
          type: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          device_id?: string
          done_at?: string | null
          expires_at?: string
          id?: never
          note?: string | null
          received_at?: string | null
          status?: string
          type?: string
        }
        Relationships: [
          {
            foreignKeyName: "commands_device_id_fkey"
            columns: ["device_id"]
            isOneToOne: false
            referencedRelation: "devices"
            referencedColumns: ["id"]
          },
        ]
      }
      detections: {
        Row: {
          bearing: number | null
          confidence: number
          created_at: string
          detected_at: string
          device_id: string
          distance: number | null
          id: number
          label: string
          lat: number | null
          lng: number | null
          photo_path: string | null
        }
        ComputedFields: never
        Insert: {
          bearing?: number | null
          confidence: number
          created_at?: string
          detected_at: string
          device_id: string
          distance?: number | null
          id?: never
          label: string
          lat?: number | null
          lng?: number | null
          photo_path?: string | null
        }
        Update: {
          bearing?: number | null
          confidence?: number
          created_at?: string
          detected_at?: string
          device_id?: string
          distance?: number | null
          id?: never
          label?: string
          lat?: number | null
          lng?: number | null
          photo_path?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "detections_device_id_fkey"
            columns: ["device_id"]
            isOneToOne: false
            referencedRelation: "devices"
            referencedColumns: ["id"]
          },
        ]
      }
      devices: {
        Row: {
          boat_user_id: string | null
          created_at: string
          id: string
          name: string
          operator_ids: string[]
        }
        ComputedFields: never
        Insert: {
          boat_user_id?: string | null
          created_at?: string
          id: string
          name: string
          operator_ids?: string[]
        }
        Update: {
          boat_user_id?: string | null
          created_at?: string
          id?: string
          name?: string
          operator_ids?: string[]
        }
        Relationships: []
      }
      telemetry: {
        Row: {
          battery: number | null
          device_id: string
          heading: number | null
          id: number
          lat: number
          lng: number
          mode: string
          received_at: string
          recorded_at: string
          speed: number | null
          turbidity: number | null
        }
        ComputedFields: never
        Insert: {
          battery?: number | null
          device_id: string
          heading?: number | null
          id?: never
          lat: number
          lng: number
          mode: string
          received_at?: string
          recorded_at: string
          speed?: number | null
          turbidity?: number | null
        }
        Update: {
          battery?: number | null
          device_id?: string
          heading?: number | null
          id?: never
          lat?: number
          lng?: number
          mode?: string
          received_at?: string
          recorded_at?: string
          speed?: number | null
          turbidity?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "telemetry_device_id_fkey"
            columns: ["device_id"]
            isOneToOne: false
            referencedRelation: "devices"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      claim_commands: {
        Args: { p_device: string }
        Returns: {
          created_at: string
          created_by: string | null
          device_id: string
          done_at: string | null
          expires_at: string
          id: number
          note: string | null
          received_at: string | null
          status: string
          type: string
        }[]
        SetofOptions: {
          from: "*"
          to: "commands"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      finish_command: {
        Args: { p_id: number; p_note?: string; p_ok: boolean }
        Returns: undefined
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
