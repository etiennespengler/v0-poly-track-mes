export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[]

export interface Database {
  public: {
    Tables: {
      users: {
        Row: {
          id: string
          email: string
          full_name: string
          role: "admin" | "operator" | "maintenance" | "manager"
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          email: string
          full_name: string
          role?: "admin" | "operator" | "maintenance" | "manager"
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          email?: string
          full_name?: string
          role?: "admin" | "operator" | "maintenance" | "manager"
          created_at?: string
          updated_at?: string
        }
      }
      machines: {
        Row: {
          id: string
          name: string | null
          manufacturer: string | null
          type: string | null
          year_built: number | null
          mounting_dimensions_x: number | null
          mounting_dimensions_y: number | null
          shot_weight: number | null
          output: number | null
          opening_stroke: number | null
          centering: string | null
          fixed_tool_id: string | null
          status: string | null
          profile: string | null
          gateway_settings: string | null
          config_settings: string | null
          client_linked: boolean | null
          location: string | null
          created_at: string
          updated_at: string
          thingsboard_device_id: string | null
          thingsboard_mqtt_url: string | null
          thingsboard_dashboard_url: string | null
          thingsboard_access_token: string | null // Added this line
          downtime_minutes: number | null
          firmware: Json | null
        }
        Insert: {
          id?: string
          name?: string | null
          manufacturer?: string | null
          type?: string | null
          year_built?: number | null
          mounting_dimensions_x?: number | null
          mounting_dimensions_y?: number | null
          shot_weight?: number | null
          output?: number | null
          opening_stroke?: number | null
          centering?: string | null
          fixed_tool_id?: string | null
          status?: string | null
          profile?: string | null
          gateway_settings?: string | null
          config_settings?: string | null
          client_linked?: boolean | null
          location?: string | null
          created_at?: string
          updated_at?: string
          thingsboard_device_id?: string | null
          thingsboard_mqtt_url?: string | null
          thingsboard_dashboard_url?: string | null
          thingsboard_access_token?: string | null // Added this line
          downtime_minutes?: number | null
          firmware?: Json | null
        }
        Update: {
          id?: string
          name?: string | null
          manufacturer?: string | null
          type?: string | null
          year_built?: number | null
          mounting_dimensions_x?: number | null
          mounting_dimensions_y?: number | null
          shot_weight?: number | null
          output?: number | null
          opening_stroke?: number | null
          centering?: string | null
          fixed_tool_id?: string | null
          status?: string | null
          profile?: string | null
          gateway_settings?: string | null
          config_settings?: string | null
          client_linked?: boolean | null
          location?: string | null
          created_at?: string
          updated_at?: string
          thingsboard_device_id?: string | null
          thingsboard_mqtt_url?: string | null
          thingsboard_dashboard_url?: string | null
          thingsboard_access_token?: string | null // Added this line
          downtime_minutes?: number | null
          firmware?: Json | null
        }
        Relationships: [
          {
            foreignKeyName: "machines_fixed_tool_id_fkey"
            columns: ["fixed_tool_id"]
            isOneToOne: false
            referencedRelation: "tools"
            referencedColumns: ["id"]
          },
        ]
      }
      orders: {
        Row: {
          id: string
          customer: string | null
          product: string | null
          target_quantity: number | null
          actual_quantity: number | null
          planned_start: string | null
          planned_end: string | null
          machine_id: string | null
          status: string | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          customer?: string | null
          product?: string | null
          target_quantity?: number | null
          actual_quantity?: number | null
          planned_start?: string | null
          planned_end?: string | null
          machine_id?: string | null
          status?: string | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          customer?: string | null
          product?: string | null
          target_quantity?: number | null
          actual_quantity?: number | null
          planned_start?: string | null
          planned_end?: string | null
          machine_id?: string | null
          status?: string | null
          created_at?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "orders_machine_id_fkey"
            columns: ["machine_id"]
            isOneToOne: false
            referencedRelation: "machines"
            referencedColumns: ["id"]
          },
        ]
      }
      tools: {
        Row: {
          id: string
          product: string | null
          material: string | null
          last_maintenance: string | null
          next_maintenance: string | null
          status: string | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          product?: string | null
          material?: string | null
          last_maintenance?: string | null
          next_maintenance?: string | null
          status?: string | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          product?: string | null
          material?: string | null
          last_maintenance?: string | null
          next_maintenance?: string | null
          status?: string | null
          created_at?: string
          updated_at?: string
        }
        Relationships: []
      }
      maintenance_tasks: {
        Row: {
          id: string
          machine_id: string | null
          tool_id: string | null
          task_description: string
          scheduled_date: string
          completed_date: string | null
          status: "planned" | "in_progress" | "completed" | "cancelled"
          technician: string | null
          duration_hours: number | null
          notes: string | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          machine_id?: string | null
          tool_id?: string | null
          task_description: string
          scheduled_date: string
          completed_date?: string | null
          status?: "planned" | "in_progress" | "completed" | "cancelled"
          technician?: string | null
          duration_hours?: number | null
          notes?: string | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          machine_id?: string | null
          tool_id?: string | null
          task_description?: string
          scheduled_date?: string
          completed_date?: string | null
          status?: "planned" | "in_progress" | "completed" | "cancelled"
          technician?: string | null
          duration_hours?: number | null
          notes?: string | null
          created_at?: string
          updated_at?: string
        }
      }
      alarms: {
        Row: {
          id: string
          machine_id: string | null
          type: string
          class: "alarm" | "warning" | "info"
          message: string
          location: string
          acknowledged: boolean
          created_at: string
          acknowledged_at: string | null
          acknowledged_by: string | null
        }
        Insert: {
          id?: string
          machine_id?: string | null
          type: string
          class: "alarm" | "warning" | "info"
          message: string
          location: string
          acknowledged?: boolean
          created_at?: string
          acknowledged_at?: string | null
          acknowledged_by?: string | null
        }
        Update: {
          id?: string
          machine_id?: string | null
          type?: string
          class?: "alarm" | "warning" | "info"
          message?: string
          location?: string
          acknowledged?: boolean
          created_at?: string
          acknowledged_at?: string | null
          acknowledged_by?: string | null
        }
      }
      malfunction_reports: {
        Row: {
          id: string
          title: string
          content: string
          machine_id: string | null
          reported_by: string | null
          status: "open" | "in_progress" | "resolved"
          priority: "low" | "medium" | "high" | "critical"
          tags: string[]
          created_at: string
          updated_at: string
          resolved_at: string | null
        }
        Insert: {
          id?: string
          title: string
          content: string
          machine_id?: string | null
          reported_by?: string | null
          status?: "open" | "in_progress" | "resolved"
          priority?: "low" | "medium" | "high" | "critical"
          tags?: string[]
          created_at?: string
          updated_at?: string
          resolved_at?: string | null
        }
        Update: {
          id?: string
          title?: string
          content?: string
          machine_id?: string | null
          reported_by?: string | null
          status?: "open" | "in_progress" | "resolved"
          priority?: "low" | "medium" | "high" | "critical"
          tags?: string[]
          created_at?: string
          updated_at?: string
          resolved_at?: string | null
        }
      }
      machine_data: {
        Row: {
          id: string
          machine_id: string
          temperature: number | null
          pressure: number | null
          speed: number | null
          material_level: number | null
          energy_consumption: number | null
          quality_index: number | null
          shot_count: number | null
          cycle_time: number | null
          production_count: number
          timestamp: string
        }
        Insert: {
          id?: string
          machine_id: string
          temperature?: number | null
          pressure?: number | null
          speed?: number | null
          material_level?: number | null
          energy_consumption?: number | null
          quality_index?: number | null
          shot_count?: number | null
          cycle_time?: number | null
          production_count?: number
          timestamp?: string
        }
        Update: {
          id?: string
          machine_id?: string
          temperature?: number | null
          pressure?: number | null
          speed?: number | null
          material_level?: number | null
          energy_consumption?: number | null
          quality_index?: number | null
          shot_count?: number | null
          cycle_time?: number | null
          production_count?: number
          timestamp?: string
        }
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      get_machine_status: {
        Args: {
          machine_id_param: string
        }
        Returns: string
      }
      get_tool_status: {
        Args: {
          tool_id_param: string
        }
        Returns: string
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

type PublicSchema = Database[Extract<keyof Database, "public">]

export type Tables<
  PublicTableNameOrOptions extends keyof (PublicSchema["Tables"] & PublicSchema["Views"]) | { schema: keyof Database },
  TableName extends PublicTableNameOrOptions extends { schema: keyof Database }
    ? keyof (Database[PublicTableNameOrOptions["schema"]]["Tables"] &
        Database[PublicTableNameOrOptions["schema"]]["Views"])
    : never = never,
> = PublicTableNameOrOptions extends { schema: keyof Database }
  ? (Database[PublicTableNameOrOptions["schema"]]["Tables"] &
      Database[PublicTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : PublicTableNameOrOptions extends keyof (PublicSchema["Tables"] & PublicSchema["Views"])
    ? (PublicSchema["Tables"] & PublicSchema["Views"])[PublicTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  PublicTableNameOrOptions extends keyof Database["public"]["Tables"] | { schema: keyof Database },
  TableName extends PublicTableNameOrOptions extends { schema: keyof Database }
    ? keyof Database[PublicTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = PublicTableNameOrOptions extends { schema: keyof Database }
  ? Database[PublicTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : PublicTableNameOrOptions extends keyof Database["public"]["Tables"]
    ? Database["public"]["Tables"][PublicTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  PublicTableNameOrOptions extends keyof Database["public"]["Tables"] | { schema: keyof Database },
  TableName extends PublicTableNameOrOptions extends { schema: keyof Database }
    ? keyof Database[PublicTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = PublicTableNameOrOptions extends { schema: keyof Database }
  ? Database[PublicTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : PublicTableNameOrOptions extends keyof Database["public"]["Tables"]
    ? Database["public"]["Tables"][PublicTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  PublicEnumNameOrOptions extends keyof Database["public"]["Enums"] | { schema: keyof Database },
  EnumName extends PublicEnumNameOrOptions extends { schema: keyof Database }
    ? keyof Database[PublicEnumNameOrOptions["schema"]]["Enums"]
    : never = never,
> = PublicEnumNameOrOptions extends { schema: keyof Database }
  ? Database[PublicEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : PublicEnumNameOrOptions extends keyof Database["public"]["Enums"]
    ? Database["public"]["Enums"][PublicEnumNameOrOptions]
    : never
