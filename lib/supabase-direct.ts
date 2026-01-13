import { createClient } from "@supabase/supabase-js"
import type { Database } from "./database.types"

// IMPORTANT: Replace these with your actual Supabase credentials
// This is a temporary workaround until we fix the environment variable issue
const DIRECT_SUPABASE_URL = "https://your-project-id.supabase.co" // REPLACE THIS
const DIRECT_SUPABASE_ANON_KEY = "your-anon-key-here" // REPLACE THIS

// Create a singleton instance for client-side usage
let supabaseInstance: ReturnType<typeof createClient<Database>> | null = null

export const directSupabase = () => {
  if (!supabaseInstance) {
    try {
      supabaseInstance = createClient<Database>(DIRECT_SUPABASE_URL, DIRECT_SUPABASE_ANON_KEY, {
        auth: {
          persistSession: true,
        },
      })
      console.log("✅ Direct Supabase client created successfully")
    } catch (error) {
      console.error("❌ Error creating direct Supabase client:", error)
      return null
    }
  }
  return supabaseInstance
}

// Test connection function
export const testDirectConnection = async (): Promise<{ connected: boolean; error?: string }> => {
  const client = directSupabase()
  if (!client) {
    return { connected: false, error: "Direct Supabase client not configured" }
  }

  try {
    console.log("🔄 Testing direct Supabase connection...")
    const { data, error } = await client.from("machines").select("count", { count: "exact", head: true })

    if (error) {
      console.error("❌ Direct Supabase connection error:", error)
      return { connected: false, error: error.message }
    }

    console.log("✅ Direct Supabase connection successful")
    return { connected: true }
  } catch (error) {
    console.error("❌ Direct Supabase connection exception:", error)
    return { connected: false, error: error instanceof Error ? error.message : "Unknown error" }
  }
}
