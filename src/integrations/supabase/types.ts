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
      Announcement: {
        Row: {
          category: string | null
          content: string | null
          created_at: string
          id: number
          image_url: string | null
          published_at: string | null
          Status: string | null
          title: string
          updated_at: string
        }
        Insert: {
          category?: string | null
          content?: string | null
          created_at?: string
          id?: number
          image_url?: string | null
          published_at?: string | null
          Status?: string | null
          title: string
          updated_at?: string
        }
        Update: {
          category?: string | null
          content?: string | null
          created_at?: string
          id?: number
          image_url?: string | null
          published_at?: string | null
          Status?: string | null
          title?: string
          updated_at?: string
        }
        Relationships: []
      }
      announcements: {
        Row: {
          created_at: string
          id: number
        }
        Insert: {
          created_at?: string
          id?: number
        }
        Update: {
          created_at?: string
          id?: number
        }
        Relationships: []
      }
      artists: {
        Row: {
          cover_image: string | null
          created_at: string
          debut_date: string | null
          description: string | null
          id: number
          name: string | null
          profile_image: string | null
          Status: string | null
        }
        Insert: {
          cover_image?: string | null
          created_at?: string
          debut_date?: string | null
          description?: string | null
          id?: number
          name?: string | null
          profile_image?: string | null
          Status?: string | null
        }
        Update: {
          cover_image?: string | null
          created_at?: string
          debut_date?: string | null
          description?: string | null
          id?: number
          name?: string | null
          profile_image?: string | null
          Status?: string | null
        }
        Relationships: []
      }
      comments: {
        Row: {
          content: string
          created_at: string | null
          id: string
          post_id: string | null
          user_id: string | null
        }
        Insert: {
          content: string
          created_at?: string | null
          id?: string
          post_id?: string | null
          user_id?: string | null
        }
        Update: {
          content?: string
          created_at?: string | null
          id?: string
          post_id?: string | null
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "comments_post_id_fkey"
            columns: ["post_id"]
            isOneToOne: false
            referencedRelation: "posts"
            referencedColumns: ["id"]
          },
        ]
      }
      event_staff: {
        Row: {
          created_at: string
          event_id: string
          id: string
          updated_at: string
          user_id: string
        }
        Insert: {
          created_at?: string
          event_id: string
          id?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          event_id?: string
          id?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "event_staff_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "tour_events"
            referencedColumns: ["id"]
          },
        ]
      }
      likes: {
        Row: {
          created_at: string | null
          id: string
          post_id: string | null
          user_id: string | null
        }
        Insert: {
          created_at?: string | null
          id?: string
          post_id?: string | null
          user_id?: string | null
        }
        Update: {
          created_at?: string | null
          id?: string
          post_id?: string | null
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "likes_post_id_fkey"
            columns: ["post_id"]
            isOneToOne: false
            referencedRelation: "posts"
            referencedColumns: ["id"]
          },
        ]
      }
      memberships: {
        Row: {
          code: string
          created_at: string
          expires_at: string | null
          tier: string
          updated_at: string
          user_id: string
        }
        Insert: {
          code?: string
          created_at?: string
          expires_at?: string | null
          tier?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          code?: string
          created_at?: string
          expires_at?: string | null
          tier?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      notifications: {
        Row: {
          category: string
          created_at: string | null
          id: string
          is_read: boolean | null
          message: string
          title: string
          updated_at: string
          user_id: string | null
        }
        Insert: {
          category?: string
          created_at?: string | null
          id?: string
          is_read?: boolean | null
          message: string
          title: string
          updated_at?: string
          user_id?: string | null
        }
        Update: {
          category?: string
          created_at?: string | null
          id?: string
          is_read?: boolean | null
          message?: string
          title?: string
          updated_at?: string
          user_id?: string | null
        }
        Relationships: []
      }
      platform_config: {
        Row: {
          created_at: string
          key: string
          payload: Json
          updated_at: string
        }
        Insert: {
          created_at?: string
          key: string
          payload: Json
          updated_at?: string
        }
        Update: {
          created_at?: string
          key?: string
          payload?: Json
          updated_at?: string
        }
        Relationships: []
      }
      posts: {
        Row: {
          artist_id: number | null
          content: string | null
          created_at: string | null
          id: string
          image_url: string | null
        }
        Insert: {
          artist_id?: number | null
          content?: string | null
          created_at?: string | null
          id?: string
          image_url?: string | null
        }
        Update: {
          artist_id?: number | null
          content?: string | null
          created_at?: string | null
          id?: string
          image_url?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "posts_artist_id_fkey"
            columns: ["artist_id"]
            isOneToOne: false
            referencedRelation: "artists"
            referencedColumns: ["id"]
          },
        ]
      }
      product_orders: {
        Row: {
          created_at: string | null
          id: string
          payment_method: string | null
          payment_reference: string | null
          product_id: string | null
          quantity: number
          status: string | null
          total_amount: number
          user_id: string | null
        }
        Insert: {
          created_at?: string | null
          id?: string
          payment_method?: string | null
          payment_reference?: string | null
          product_id?: string | null
          quantity?: number
          status?: string | null
          total_amount: number
          user_id?: string | null
        }
        Update: {
          created_at?: string | null
          id?: string
          payment_method?: string | null
          payment_reference?: string | null
          product_id?: string | null
          quantity?: number
          status?: string | null
          total_amount?: number
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "product_orders_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
        ]
      }
      products: {
        Row: {
          category: string | null
          created_at: string | null
          description: string | null
          id: string
          image_url: string | null
          name: string
          price: number
          status: string | null
          stock: number | null
        }
        Insert: {
          category?: string | null
          created_at?: string | null
          description?: string | null
          id?: string
          image_url?: string | null
          name: string
          price: number
          status?: string | null
          stock?: number | null
        }
        Update: {
          category?: string | null
          created_at?: string | null
          description?: string | null
          id?: string
          image_url?: string | null
          name?: string
          price?: number
          status?: string | null
          stock?: number | null
        }
        Relationships: []
      }
      profiles: {
        Row: {
          avatar_url: string | null
          created_at: string | null
          full_name: string | null
          id: string
          role: string | null
          username: string | null
        }
        Insert: {
          avatar_url?: string | null
          created_at?: string | null
          full_name?: string | null
          id: string
          role?: string | null
          username?: string | null
        }
        Update: {
          avatar_url?: string | null
          created_at?: string | null
          full_name?: string | null
          id?: string
          role?: string | null
          username?: string | null
        }
        Relationships: []
      }
      reservation_holds: {
        Row: {
          category_id: string
          consumed_order_id: string | null
          created_at: string
          event_id: string
          expires_at: string
          id: string
          quantity: number
          released: boolean
          sale_type: string
          seat_ids: Json
          updated_at: string
          user_id: string
        }
        Insert: {
          category_id: string
          consumed_order_id?: string | null
          created_at?: string
          event_id: string
          expires_at: string
          id?: string
          quantity: number
          released?: boolean
          sale_type: string
          seat_ids?: Json
          updated_at?: string
          user_id: string
        }
        Update: {
          category_id?: string
          consumed_order_id?: string | null
          created_at?: string
          event_id?: string
          expires_at?: string
          id?: string
          quantity?: number
          released?: boolean
          sale_type?: string
          seat_ids?: Json
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "reservation_holds_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "ticket_types"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "reservation_holds_consumed_order_id_fkey"
            columns: ["consumed_order_id"]
            isOneToOne: false
            referencedRelation: "ticket_orders"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "reservation_holds_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "tour_events"
            referencedColumns: ["id"]
          },
        ]
      }
      ticket_orders: {
        Row: {
          application_status: string | null
          created_at: string | null
          customer_email: string
          customer_name: string
          event_id: string | null
          id: string
          payload: Json | null
          payment_method: string | null
          payment_reference: string | null
          payment_status: string | null
          quantity: number
          ticket_code: string | null
          ticket_type_id: string | null
          total_amount: number
          updated_at: string
          user_id: string | null
        }
        Insert: {
          application_status?: string | null
          created_at?: string | null
          customer_email: string
          customer_name: string
          event_id?: string | null
          id?: string
          payload?: Json | null
          payment_method?: string | null
          payment_reference?: string | null
          payment_status?: string | null
          quantity?: number
          ticket_code?: string | null
          ticket_type_id?: string | null
          total_amount: number
          updated_at?: string
          user_id?: string | null
        }
        Update: {
          application_status?: string | null
          created_at?: string | null
          customer_email?: string
          customer_name?: string
          event_id?: string | null
          id?: string
          payload?: Json | null
          payment_method?: string | null
          payment_reference?: string | null
          payment_status?: string | null
          quantity?: number
          ticket_code?: string | null
          ticket_type_id?: string | null
          total_amount?: number
          updated_at?: string
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "ticket_orders_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "tour_events"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ticket_orders_ticket_type_id_fkey"
            columns: ["ticket_type_id"]
            isOneToOne: false
            referencedRelation: "ticket_types"
            referencedColumns: ["id"]
          },
        ]
      }
      ticket_types: {
        Row: {
          available_quantity: number | null
          created_at: string | null
          event_id: string | null
          id: string
          name: string
          payload: Json | null
          price: number
          slug: string | null
          updated_at: string
        }
        Insert: {
          available_quantity?: number | null
          created_at?: string | null
          event_id?: string | null
          id?: string
          name: string
          payload?: Json | null
          price: number
          slug?: string | null
          updated_at?: string
        }
        Update: {
          available_quantity?: number | null
          created_at?: string | null
          event_id?: string | null
          id?: string
          name?: string
          payload?: Json | null
          price?: number
          slug?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "ticket_types_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "tour_events"
            referencedColumns: ["id"]
          },
        ]
      }
      ticketing_records: {
        Row: {
          created_at: string
          event_id: string | null
          id: string
          kind: string
          order_id: string | null
          payload: Json
          updated_at: string
          user_id: string
        }
        Insert: {
          created_at?: string
          event_id?: string | null
          id?: string
          kind: string
          order_id?: string | null
          payload: Json
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          event_id?: string | null
          id?: string
          kind?: string
          order_id?: string | null
          payload?: Json
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "ticketing_records_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "tour_events"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ticketing_records_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "ticket_orders"
            referencedColumns: ["id"]
          },
        ]
      }
      tour_events: {
        Row: {
          city: string
          country: string
          created_at: string | null
          event_date: string
          event_name: string
          general_sale_start: string | null
          id: string
          payload: Json | null
          presale_start: string | null
          sale_end: string | null
          seat_data: Json
          slug: string | null
          status: string | null
          updated_at: string
          venue: string
        }
        Insert: {
          city: string
          country: string
          created_at?: string | null
          event_date: string
          event_name: string
          general_sale_start?: string | null
          id?: string
          payload?: Json | null
          presale_start?: string | null
          sale_end?: string | null
          seat_data?: Json
          slug?: string | null
          status?: string | null
          updated_at?: string
          venue: string
        }
        Update: {
          city?: string
          country?: string
          created_at?: string | null
          event_date?: string
          event_name?: string
          general_sale_start?: string | null
          id?: string
          payload?: Json | null
          presale_start?: string | null
          sale_end?: string | null
          seat_data?: Json
          slug?: string | null
          status?: string | null
          updated_at?: string
          venue?: string
        }
        Relationships: []
      }
      user_roles: {
        Row: {
          created_at: string
          id: string
          role: string
          updated_at: string
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          role: string
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          role?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      ticketing_action: { Args: { action: string; args: Json }; Returns: Json }
      ticketing_admin: { Args: never; Returns: boolean }
      ticketing_notify: {
        Args: { body_text: string; cat: string; title_text: string; u: string }
        Returns: undefined
      }
      ticketing_snapshot: { Args: never; Returns: Json }
      ticketing_staff: { Args: { e: string }; Returns: boolean }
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
