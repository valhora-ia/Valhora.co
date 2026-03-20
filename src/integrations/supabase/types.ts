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
    PostgrestVersion: "14.1"
  }
  public: {
    Tables: {
      pipeline_activity: {
        Row: {
          action: string
          created_at: string
          entity_id: string
          entity_type: string
          field_name: string | null
          id: string
          new_value: string | null
          old_value: string | null
          owner_user_id: string
        }
        Insert: {
          action: string
          created_at?: string
          entity_id: string
          entity_type: string
          field_name?: string | null
          id?: string
          new_value?: string | null
          old_value?: string | null
          owner_user_id: string
        }
        Update: {
          action?: string
          created_at?: string
          entity_id?: string
          entity_type?: string
          field_name?: string | null
          id?: string
          new_value?: string | null
          old_value?: string | null
          owner_user_id?: string
        }
        Relationships: []
      }
      pipeline_leads: {
        Row: {
          ciudad: string | null
          contacto: string | null
          created_at: string
          email: string | null
          estado: string
          fechas_clave: string | null
          fuente_lead: string | null
          id: string
          instagram: string | null
          metodo_pago: string | null
          monto_pagado: number
          nombre_negocio: string
          notes: string
          owner_user_id: string
          pago_inicial_recibido: boolean
          pais: string | null
          prioridad: string
          probabilidad: number
          proxima_accion: string | null
          telefono: string | null
          ticket_estimado: number | null
          ticket_final: number | null
          ultimo_contacto: string | null
          updated_at: string
          vendedor: string | null
        }
        Insert: {
          ciudad?: string | null
          contacto?: string | null
          created_at?: string
          email?: string | null
          estado: string
          fechas_clave?: string | null
          fuente_lead?: string | null
          id?: string
          instagram?: string | null
          metodo_pago?: string | null
          monto_pagado?: number
          nombre_negocio: string
          notes?: string
          owner_user_id: string
          pago_inicial_recibido?: boolean
          pais?: string | null
          prioridad?: string
          probabilidad?: number
          proxima_accion?: string | null
          telefono?: string | null
          ticket_estimado?: number | null
          ticket_final?: number | null
          ultimo_contacto?: string | null
          updated_at?: string
          vendedor?: string | null
        }
        Update: {
          ciudad?: string | null
          contacto?: string | null
          created_at?: string
          email?: string | null
          estado?: string
          fechas_clave?: string | null
          fuente_lead?: string | null
          id?: string
          instagram?: string | null
          metodo_pago?: string | null
          monto_pagado?: number
          nombre_negocio?: string
          notes?: string
          owner_user_id?: string
          pago_inicial_recibido?: boolean
          pais?: string | null
          prioridad?: string
          probabilidad?: number
          proxima_accion?: string | null
          telefono?: string | null
          ticket_estimado?: number | null
          ticket_final?: number | null
          ultimo_contacto?: string | null
          updated_at?: string
          vendedor?: string | null
        }
        Relationships: []
      }
      pipeline_post_delivery: {
        Row: {
          acepto_mantenimiento: boolean
          cliente: string
          created_at: string
          fecha_entrega: string | null
          fecha_follow_up: string | null
          id: string
          lead_id: string
          ofrecio_mantenimiento: boolean
          owner_user_id: string
          resultado: string | null
          updated_at: string
        }
        Insert: {
          acepto_mantenimiento?: boolean
          cliente: string
          created_at?: string
          fecha_entrega?: string | null
          fecha_follow_up?: string | null
          id?: string
          lead_id: string
          ofrecio_mantenimiento?: boolean
          owner_user_id: string
          resultado?: string | null
          updated_at?: string
        }
        Update: {
          acepto_mantenimiento?: boolean
          cliente?: string
          created_at?: string
          fecha_entrega?: string | null
          fecha_follow_up?: string | null
          id?: string
          lead_id?: string
          ofrecio_mantenimiento?: boolean
          owner_user_id?: string
          resultado?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "pipeline_post_delivery_lead_id_fkey"
            columns: ["lead_id"]
            isOneToOne: true
            referencedRelation: "pipeline_leads"
            referencedColumns: ["id"]
          },
        ]
      }
      pipeline_projects: {
        Row: {
          cliente: string
          created_at: string
          desarrollador_asignado: string | null
          estado_produccion: string
          fecha_entrega_estimada: string | null
          fecha_inicio: string | null
          github_url: string | null
          id: string
          lead_id: string
          lovable_url: string | null
          owner_user_id: string
          pago_final_recibido: boolean
          pais: string | null
          updated_at: string
        }
        Insert: {
          cliente: string
          created_at?: string
          desarrollador_asignado?: string | null
          estado_produccion?: string
          fecha_entrega_estimada?: string | null
          fecha_inicio?: string | null
          github_url?: string | null
          id?: string
          lead_id: string
          lovable_url?: string | null
          owner_user_id: string
          pago_final_recibido?: boolean
          pais?: string | null
          updated_at?: string
        }
        Update: {
          cliente?: string
          created_at?: string
          desarrollador_asignado?: string | null
          estado_produccion?: string
          fecha_entrega_estimada?: string | null
          fecha_inicio?: string | null
          github_url?: string | null
          id?: string
          lead_id?: string
          lovable_url?: string | null
          owner_user_id?: string
          pago_final_recibido?: boolean
          pais?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "pipeline_projects_lead_id_fkey"
            columns: ["lead_id"]
            isOneToOne: true
            referencedRelation: "pipeline_leads"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      pipeline_bulk_update_leads: {
        Args: { input_data?: Json; p_action: string; p_lead_ids: string[] }
        Returns: number
      }
      pipeline_create_lead: {
        Args: { input_data: Json }
        Returns: {
          ciudad: string | null
          contacto: string | null
          created_at: string
          email: string | null
          estado: string
          fechas_clave: string | null
          fuente_lead: string | null
          id: string
          instagram: string | null
          metodo_pago: string | null
          monto_pagado: number
          nombre_negocio: string
          notes: string
          owner_user_id: string
          pago_inicial_recibido: boolean
          pais: string | null
          prioridad: string
          probabilidad: number
          proxima_accion: string | null
          telefono: string | null
          ticket_estimado: number | null
          ticket_final: number | null
          ultimo_contacto: string | null
          updated_at: string
          vendedor: string | null
        }
        SetofOptions: {
          from: "*"
          to: "pipeline_leads"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      pipeline_is_allowed_user: { Args: never; Returns: boolean }
      pipeline_log_activity: {
        Args: {
          p_action: string
          p_entity_id: string
          p_entity_type: string
          p_field_name?: string
          p_new_value?: string
          p_old_value?: string
          p_owner_user_id: string
        }
        Returns: undefined
      }
      pipeline_sync_post_delivery_for_project: {
        Args: {
          p_project: Database["public"]["Tables"]["pipeline_projects"]["Row"]
        }
        Returns: undefined
      }
      pipeline_sync_project_for_won_lead: {
        Args: { p_lead: Database["public"]["Tables"]["pipeline_leads"]["Row"] }
        Returns: undefined
      }
      pipeline_update_lead: {
        Args: { input_data: Json; p_lead_id: string }
        Returns: {
          ciudad: string | null
          contacto: string | null
          created_at: string
          email: string | null
          estado: string
          fechas_clave: string | null
          fuente_lead: string | null
          id: string
          instagram: string | null
          metodo_pago: string | null
          monto_pagado: number
          nombre_negocio: string
          notes: string
          owner_user_id: string
          pago_inicial_recibido: boolean
          pais: string | null
          prioridad: string
          probabilidad: number
          proxima_accion: string | null
          telefono: string | null
          ticket_estimado: number | null
          ticket_final: number | null
          ultimo_contacto: string | null
          updated_at: string
          vendedor: string | null
        }
        SetofOptions: {
          from: "*"
          to: "pipeline_leads"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      pipeline_update_post_delivery: {
        Args: { input_data: Json; p_post_delivery_id: string }
        Returns: {
          acepto_mantenimiento: boolean
          cliente: string
          created_at: string
          fecha_entrega: string | null
          fecha_follow_up: string | null
          id: string
          lead_id: string
          ofrecio_mantenimiento: boolean
          owner_user_id: string
          resultado: string | null
          updated_at: string
        }
        SetofOptions: {
          from: "*"
          to: "pipeline_post_delivery"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      pipeline_update_project: {
        Args: { input_data: Json; p_project_id: string }
        Returns: {
          cliente: string
          created_at: string
          desarrollador_asignado: string | null
          estado_produccion: string
          fecha_entrega_estimada: string | null
          fecha_inicio: string | null
          github_url: string | null
          id: string
          lead_id: string
          lovable_url: string | null
          owner_user_id: string
          pago_final_recibido: boolean
          pais: string | null
          updated_at: string
        }
        SetofOptions: {
          from: "*"
          to: "pipeline_projects"
          isOneToOne: true
          isSetofReturn: false
        }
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
    Enums: {},
  },
} as const
