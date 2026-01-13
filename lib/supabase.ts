import { createClient } from "@supabase/supabase-js"
import type { Database } from "./database.types"
import { SUPABASE_CONFIG, isConfigValid } from "./config"

// Create a singleton instance for client-side usage
let supabaseInstance: ReturnType<typeof createClient<Database>> | null = null

export const supabase = () => {
  if (!isConfigValid()) {
    console.warn("⚠️ Supabase not configured in lib/config.ts - using mock data")
    return null
  }

  if (!supabaseInstance) {
    try {
      supabaseInstance = createClient<Database>(SUPABASE_CONFIG.url, SUPABASE_CONFIG.anonKey, {
        auth: {
          persistSession: true,
        },
        global: {
          fetch: async (url, options) => {
            try {
              const response = await fetch(url, options)

              // Check if response is HTML instead of JSON
              const contentType = response.headers.get("content-type")
              if (contentType && contentType.includes("text/html")) {
                console.error("❌ Supabase returned HTML instead of JSON - likely invalid credentials or CORS issue")
                // Return a proper JSON error response
                return new Response(
                  JSON.stringify({
                    error: {
                      message: "Invalid Supabase configuration or credentials",
                      details: "Server returned HTML instead of JSON",
                      hint: "Check your SUPABASE_URL and SUPABASE_ANON_KEY",
                    },
                  }),
                  {
                    status: 401,
                    headers: { "content-type": "application/json" },
                  },
                )
              }

              return response
            } catch (error) {
              console.error("❌ Fetch error in Supabase client:", error)
              throw error
            }
          },
        },
      })
      console.log("✅ Supabase client created successfully")
    } catch (error) {
      console.error("❌ Error creating Supabase client:", error)
      return null
    }
  }
  return supabaseInstance
}

// Server-side client for server actions
export const createServerClient = () => {
  if (!isConfigValid()) {
    return null
  }

  if (!SUPABASE_CONFIG.serviceRoleKey || SUPABASE_CONFIG.serviceRoleKey === "your-service-role-key-here") {
    console.warn("Supabase service role key not configured")
    return null
  }

  return createClient<Database>(SUPABASE_CONFIG.url, SUPABASE_CONFIG.serviceRoleKey)
}

// Test connection function
export const testSupabaseConnection = async (): Promise<{ connected: boolean; error?: string }> => {
  const client = supabase()
  if (!client) {
    return { connected: false, error: "Supabase client not configured" }
  }

  try {
    console.log("🔄 Testing Supabase connection...")
    const { data, error } = await client.from("machines").select("count", { count: "exact", head: true })

    if (error) {
      console.error("❌ Supabase connection error:", error)
      return { connected: false, error: error.message }
    }

    console.log("✅ Supabase connection successful")
    return { connected: true }
  } catch (error) {
    console.error("❌ Supabase connection exception:", error)
    return { connected: false, error: error instanceof Error ? error.message : "Unknown error" }
  }
}

// Export configuration status for debugging
export const isSupabaseConfigured = isConfigValid()

export const resetConnectionTest = () => {
  supabaseInstance = null
  console.log("🔄 Connection test reset - next test will create new client")
}
