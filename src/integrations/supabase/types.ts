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
      activity_logs: {
        Row: {
          action: string
          created_at: string
          detail: Json
          id: string
          user_id: string | null
        }
        Insert: {
          action: string
          created_at?: string
          detail?: Json
          id?: string
          user_id?: string | null
        }
        Update: {
          action?: string
          created_at?: string
          detail?: Json
          id?: string
          user_id?: string | null
        }
        Relationships: []
      }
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
      artist_follows: {
        Row: {
          artist_id: number
          created_at: string
          user_id: string
        }
        Insert: {
          artist_id: number
          created_at?: string
          user_id: string
        }
        Update: {
          artist_id?: number
          created_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "artist_follows_artist_id_fkey"
            columns: ["artist_id"]
            isOneToOne: false
            referencedRelation: "artists"
            referencedColumns: ["id"]
          },
        ]
      }
      artists: {
        Row: {
          birthday: string | null
          cover_image: string | null
          created_at: string
          debut_date: string | null
          description: string | null
          gallery: Json
          id: number
          kind: string
          name: string | null
          position: string | null
          profile_image: string | null
          slug: string | null
          socials: Json
          sort_order: number
          stage_name: string | null
          Status: string | null
        }
        Insert: {
          birthday?: string | null
          cover_image?: string | null
          created_at?: string
          debut_date?: string | null
          description?: string | null
          gallery?: Json
          id?: number
          kind?: string
          name?: string | null
          position?: string | null
          profile_image?: string | null
          slug?: string | null
          socials?: Json
          sort_order?: number
          stage_name?: string | null
          Status?: string | null
        }
        Update: {
          birthday?: string | null
          cover_image?: string | null
          created_at?: string
          debut_date?: string | null
          description?: string | null
          gallery?: Json
          id?: number
          kind?: string
          name?: string | null
          position?: string | null
          profile_image?: string | null
          slug?: string | null
          socials?: Json
          sort_order?: number
          stage_name?: string | null
          Status?: string | null
        }
        Relationships: []
      }
      comments: {
        Row: {
          content: string
          created_at: string | null
          id: string
          parent_id: string | null
          post_id: string | null
          user_id: string | null
        }
        Insert: {
          content: string
          created_at?: string | null
          id?: string
          parent_id?: string | null
          post_id?: string | null
          user_id?: string | null
        }
        Update: {
          content?: string
          created_at?: string | null
          id?: string
          parent_id?: string | null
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
      community_content: {
        Row: {
          artist_id: number | null
          created_at: string
          description: string | null
          event_at: string | null
          id: string
          kind: string
          media_type: string
          media_url: string | null
          status: string
          title: string
          tracklist: Json
          updated_at: string
        }
        Insert: {
          artist_id?: number | null
          created_at?: string
          description?: string | null
          event_at?: string | null
          id?: string
          kind?: string
          media_type?: string
          media_url?: string | null
          status?: string
          title: string
          tracklist?: Json
          updated_at?: string
        }
        Update: {
          artist_id?: number | null
          created_at?: string
          description?: string | null
          event_at?: string | null
          id?: string
          kind?: string
          media_type?: string
          media_url?: string | null
          status?: string
          title?: string
          tracklist?: Json
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "community_content_artist_id_fkey"
            columns: ["artist_id"]
            isOneToOne: false
            referencedRelation: "artists"
            referencedColumns: ["id"]
          },
        ]
      }
      community_polls: {
        Row: {
          artist_id: number | null
          closes_at: string | null
          created_at: string
          id: string
          options: Json
          status: string
          title: string
          updated_at: string
        }
        Insert: {
          artist_id?: number | null
          closes_at?: string | null
          created_at?: string
          id?: string
          options?: Json
          status?: string
          title: string
          updated_at?: string
        }
        Update: {
          artist_id?: number | null
          closes_at?: string | null
          created_at?: string
          id?: string
          options?: Json
          status?: string
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "community_polls_artist_id_fkey"
            columns: ["artist_id"]
            isOneToOne: false
            referencedRelation: "artists"
            referencedColumns: ["id"]
          },
        ]
      }
      contact_messages: {
        Row: {
          admin_response: string | null
          created_at: string
          email: string
          id: string
          message: string
          name: string
          status: string
          topic: string
          updated_at: string
          user_id: string | null
        }
        Insert: {
          admin_response?: string | null
          created_at?: string
          email: string
          id?: string
          message: string
          name: string
          status?: string
          topic?: string
          updated_at?: string
          user_id?: string | null
        }
        Update: {
          admin_response?: string | null
          created_at?: string
          email?: string
          id?: string
          message?: string
          name?: string
          status?: string
          topic?: string
          updated_at?: string
          user_id?: string | null
        }
        Relationships: []
      }
      content_reports: {
        Row: {
          comment_id: string | null
          created_at: string
          id: string
          post_id: string | null
          reason: string
          status: string
          user_id: string
        }
        Insert: {
          comment_id?: string | null
          created_at?: string
          id?: string
          post_id?: string | null
          reason: string
          status?: string
          user_id: string
        }
        Update: {
          comment_id?: string | null
          created_at?: string
          id?: string
          post_id?: string | null
          reason?: string
          status?: string
          user_id?: string
        }
        Relationships: []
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
      fan_letters: {
        Row: {
          artist_id: number
          content: string
          created_at: string
          id: string
          response: string | null
          status: string
          subject: string
          updated_at: string
          user_id: string
        }
        Insert: {
          artist_id: number
          content: string
          created_at?: string
          id?: string
          response?: string | null
          status?: string
          subject: string
          updated_at?: string
          user_id: string
        }
        Update: {
          artist_id?: number
          content?: string
          created_at?: string
          id?: string
          response?: string | null
          status?: string
          subject?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "fan_letters_artist_id_fkey"
            columns: ["artist_id"]
            isOneToOne: false
            referencedRelation: "artists"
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
      membership_applications: {
        Row: {
          admin_note: string | null
          birth_year: string | null
          country: string | null
          created_at: string
          full_name: string
          id: string
          member_code: string | null
          note: string | null
          plan_id: string
          status: string
          updated_at: string
          user_id: string
        }
        Insert: {
          admin_note?: string | null
          birth_year?: string | null
          country?: string | null
          created_at?: string
          full_name: string
          id?: string
          member_code?: string | null
          note?: string | null
          plan_id: string
          status?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          admin_note?: string | null
          birth_year?: string | null
          country?: string | null
          created_at?: string
          full_name?: string
          id?: string
          member_code?: string | null
          note?: string | null
          plan_id?: string
          status?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "membership_applications_plan_id_fkey"
            columns: ["plan_id"]
            isOneToOne: false
            referencedRelation: "membership_plans"
            referencedColumns: ["id"]
          },
        ]
      }
      membership_plans: {
        Row: {
          active: boolean
          benefits: Json
          created_at: string
          currency: string
          description: string | null
          duration_days: number
          id: string
          name: string
          price: number
          sort_order: number
          updated_at: string
        }
        Insert: {
          active?: boolean
          benefits?: Json
          created_at?: string
          currency?: string
          description?: string | null
          duration_days?: number
          id?: string
          name: string
          price?: number
          sort_order?: number
          updated_at?: string
        }
        Update: {
          active?: boolean
          benefits?: Json
          created_at?: string
          currency?: string
          description?: string | null
          duration_days?: number
          id?: string
          name?: string
          price?: number
          sort_order?: number
          updated_at?: string
        }
        Relationships: []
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
      npc_accounts: {
        Row: {
          active: boolean
          created_at: string
          id: string
          name: string
          updated_at: string
        }
        Insert: {
          active?: boolean
          created_at?: string
          id?: string
          name: string
          updated_at?: string
        }
        Update: {
          active?: boolean
          created_at?: string
          id?: string
          name?: string
          updated_at?: string
        }
        Relationships: []
      }
      npc_activity: {
        Row: {
          content: string | null
          created_at: string
          id: string
          npc_id: string
          post_id: string
          reaction: string
        }
        Insert: {
          content?: string | null
          created_at?: string
          id?: string
          npc_id: string
          post_id: string
          reaction?: string
        }
        Update: {
          content?: string | null
          created_at?: string
          id?: string
          npc_id?: string
          post_id?: string
          reaction?: string
        }
        Relationships: [
          {
            foreignKeyName: "npc_activity_npc_id_fkey"
            columns: ["npc_id"]
            isOneToOne: false
            referencedRelation: "npc_accounts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "npc_activity_post_id_fkey"
            columns: ["post_id"]
            isOneToOne: false
            referencedRelation: "posts"
            referencedColumns: ["id"]
          },
        ]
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
      poll_totals: {
        Row: {
          option_index: number
          poll_id: string
          votes: number
        }
        Insert: {
          option_index: number
          poll_id: string
          votes?: number
        }
        Update: {
          option_index?: number
          poll_id?: string
          votes?: number
        }
        Relationships: [
          {
            foreignKeyName: "poll_totals_poll_id_fkey"
            columns: ["poll_id"]
            isOneToOne: false
            referencedRelation: "community_polls"
            referencedColumns: ["id"]
          },
        ]
      }
      poll_votes: {
        Row: {
          created_at: string
          option_index: number
          poll_id: string
          user_id: string
        }
        Insert: {
          created_at?: string
          option_index: number
          poll_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          option_index?: number
          poll_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "poll_votes_poll_id_fkey"
            columns: ["poll_id"]
            isOneToOne: false
            referencedRelation: "community_polls"
            referencedColumns: ["id"]
          },
        ]
      }
      posts: {
        Row: {
          artist_id: number | null
          content: string | null
          created_at: string | null
          id: string
          image_url: string | null
          source_id: string | null
          source_kind: string | null
          status: string
          user_id: string | null
        }
        Insert: {
          artist_id?: number | null
          content?: string | null
          created_at?: string | null
          id?: string
          image_url?: string | null
          source_id?: string | null
          source_kind?: string | null
          status?: string
          user_id?: string | null
        }
        Update: {
          artist_id?: number | null
          content?: string | null
          created_at?: string | null
          id?: string
          image_url?: string | null
          source_id?: string | null
          source_kind?: string | null
          status?: string
          user_id?: string | null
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
          order_ref: string | null
          payment_method: string | null
          payment_reference: string | null
          payment_status: string
          product_id: string | null
          quantity: number
          shipping: Json
          status: string | null
          total_amount: number
          tracking_number: string | null
          unit_price: number | null
          updated_at: string
          user_id: string | null
          variant: string | null
        }
        Insert: {
          created_at?: string | null
          id?: string
          order_ref?: string | null
          payment_method?: string | null
          payment_reference?: string | null
          payment_status?: string
          product_id?: string | null
          quantity?: number
          shipping?: Json
          status?: string | null
          total_amount: number
          tracking_number?: string | null
          unit_price?: number | null
          updated_at?: string
          user_id?: string | null
          variant?: string | null
        }
        Update: {
          created_at?: string | null
          id?: string
          order_ref?: string | null
          payment_method?: string | null
          payment_reference?: string | null
          payment_status?: string
          product_id?: string | null
          quantity?: number
          shipping?: Json
          status?: string | null
          total_amount?: number
          tracking_number?: string | null
          unit_price?: number | null
          updated_at?: string
          user_id?: string | null
          variant?: string | null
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
      product_reviews: {
        Row: {
          content: string
          created_at: string
          id: string
          product_id: string
          rating: number
          status: string
          updated_at: string
          user_id: string
        }
        Insert: {
          content: string
          created_at?: string
          id?: string
          product_id: string
          rating: number
          status?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          content?: string
          created_at?: string
          id?: string
          product_id?: string
          rating?: number
          status?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "product_reviews_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
        ]
      }
      product_wishlist: {
        Row: {
          created_at: string
          product_id: string
          user_id: string
        }
        Insert: {
          created_at?: string
          product_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          product_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "product_wishlist_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
        ]
      }
      products: {
        Row: {
          artist_id: number | null
          availability: string
          category: string | null
          created_at: string | null
          currency: string
          description: string | null
          gallery: Json
          id: string
          image_url: string | null
          name: string
          preorder_end: string | null
          preorder_start: string | null
          price: number
          published: boolean
          release_date: string | null
          status: string | null
          stock: number | null
          updated_at: string
          variants: Json
        }
        Insert: {
          artist_id?: number | null
          availability?: string
          category?: string | null
          created_at?: string | null
          currency?: string
          description?: string | null
          gallery?: Json
          id?: string
          image_url?: string | null
          name: string
          preorder_end?: string | null
          preorder_start?: string | null
          price: number
          published?: boolean
          release_date?: string | null
          status?: string | null
          stock?: number | null
          updated_at?: string
          variants?: Json
        }
        Update: {
          artist_id?: number | null
          availability?: string
          category?: string | null
          created_at?: string | null
          currency?: string
          description?: string | null
          gallery?: Json
          id?: string
          image_url?: string | null
          name?: string
          preorder_end?: string | null
          preorder_start?: string | null
          price?: number
          published?: boolean
          release_date?: string | null
          status?: string | null
          stock?: number | null
          updated_at?: string
          variants?: Json
        }
        Relationships: [
          {
            foreignKeyName: "products_artist_id_fkey"
            columns: ["artist_id"]
            isOneToOne: false
            referencedRelation: "artists"
            referencedColumns: ["id"]
          },
        ]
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
      refund_requests: {
        Row: {
          admin_note: string | null
          created_at: string
          id: string
          order_ref: string
          order_type: string
          reason: string
          status: string
          updated_at: string
          user_id: string
        }
        Insert: {
          admin_note?: string | null
          created_at?: string
          id?: string
          order_ref: string
          order_type: string
          reason: string
          status?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          admin_note?: string | null
          created_at?: string
          id?: string
          order_ref?: string
          order_type?: string
          reason?: string
          status?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      releases: {
        Row: {
          artist_id: number | null
          cover_url: string | null
          created_at: string
          credits: string | null
          description: string | null
          id: string
          mv_url: string | null
          release_date: string | null
          release_type: string
          status: string
          streaming_links: Json
          title: string
          tracklist: Json
          updated_at: string
        }
        Insert: {
          artist_id?: number | null
          cover_url?: string | null
          created_at?: string
          credits?: string | null
          description?: string | null
          id?: string
          mv_url?: string | null
          release_date?: string | null
          release_type?: string
          status?: string
          streaming_links?: Json
          title: string
          tracklist?: Json
          updated_at?: string
        }
        Update: {
          artist_id?: number | null
          cover_url?: string | null
          created_at?: string
          credits?: string | null
          description?: string | null
          id?: string
          mv_url?: string | null
          release_date?: string | null
          release_type?: string
          status?: string
          streaming_links?: Json
          title?: string
          tracklist?: Json
          updated_at?: string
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
      saved_events: {
        Row: {
          created_at: string
          event_id: string
          user_id: string
        }
        Insert: {
          created_at?: string
          event_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          event_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "saved_events_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "tour_events"
            referencedColumns: ["id"]
          },
        ]
      }
      site_settings: {
        Row: {
          created_at: string
          key: string
          payload: Json
          updated_at: string
        }
        Insert: {
          created_at?: string
          key: string
          payload?: Json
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
      tour_cities: {
        Row: {
          country_id: string
          created_at: string
          id: string
          name: string
          timezone: string | null
          updated_at: string
        }
        Insert: {
          country_id: string
          created_at?: string
          id?: string
          name: string
          timezone?: string | null
          updated_at?: string
        }
        Update: {
          country_id?: string
          created_at?: string
          id?: string
          name?: string
          timezone?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "tour_cities_country_id_fkey"
            columns: ["country_id"]
            isOneToOne: false
            referencedRelation: "tour_countries"
            referencedColumns: ["id"]
          },
        ]
      }
      tour_countries: {
        Row: {
          code: string | null
          created_at: string
          id: string
          name: string
          updated_at: string
        }
        Insert: {
          code?: string | null
          created_at?: string
          id?: string
          name: string
          updated_at?: string
        }
        Update: {
          code?: string | null
          created_at?: string
          id?: string
          name?: string
          updated_at?: string
        }
        Relationships: []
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
      tour_venues: {
        Row: {
          address: string | null
          capacity: number | null
          city_id: string | null
          created_at: string
          id: string
          name: string
          notes: string | null
          updated_at: string
        }
        Insert: {
          address?: string | null
          capacity?: number | null
          city_id?: string | null
          created_at?: string
          id?: string
          name: string
          notes?: string | null
          updated_at?: string
        }
        Update: {
          address?: string | null
          capacity?: number | null
          city_id?: string | null
          created_at?: string
          id?: string
          name?: string
          notes?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "tour_venues_city_id_fkey"
            columns: ["city_id"]
            isOneToOne: false
            referencedRelation: "tour_cities"
            referencedColumns: ["id"]
          },
        ]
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
      is_admin: { Args: never; Returns: boolean }
      is_super_admin: { Args: never; Returns: boolean }
      ticketing_action: { Args: { action: string; args: Json }; Returns: Json }
      ticketing_admin: { Args: never; Returns: boolean }
      ticketing_notify: {
        Args: { body_text: string; cat: string; title_text: string; u: string }
        Returns: undefined
      }
      ticketing_snapshot: { Args: never; Returns: Json }
      ticketing_staff: { Args: { e: string }; Returns: boolean }
      zone_cancel_product_order: { Args: { p_ref: string }; Returns: undefined }
      zone_create_product_order: {
        Args: { p_items: Json; p_shipping: Json }
        Returns: Json
      }
      zone_poll_results: { Args: { p_poll: string }; Returns: Json }
      zone_release_hold: { Args: { p_hold: string }; Returns: undefined }
      zone_reserve: {
        Args: {
          p_category: string
          p_code: string
          p_event: string
          p_qty: number
          p_sale_type: string
          p_seats: Json
        }
        Returns: Json
      }
      zone_review_membership: {
        Args: { p_app: string; p_approve: boolean; p_note: string }
        Returns: undefined
      }
      zone_set_sales: {
        Args: {
          p_close: string
          p_event: string
          p_mode: string
          p_open: string
        }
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
