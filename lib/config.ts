import type { THINGSBOARD_CONFIG_TYPE } from "@/types/global"

// Supabase Configuration - Uses environment variables only
export const SUPABASE_CONFIG = {
  // Get URL from environment variables
  url: process.env.NEXT_PUBLIC_SUPABASE_URL || "",

  // Get anon key from environment variables
  anonKey: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || "",

  // Get service role key from environment variables (optional, for server-side operations)
  serviceRoleKey: process.env.SUPABASE_SERVICE_ROLE_KEY || "",
}

// Validation function for Supabase
export const isConfigValid = () => {
  // Allow http://kong:port format and shorter keys for development
  const isUrlValid =
    SUPABASE_CONFIG.url !== "" &&
    (SUPABASE_CONFIG.url.includes(".supabase.co") ||
      SUPABASE_CONFIG.url.includes("localhost") ||
      SUPABASE_CONFIG.url.includes("kong") || // Allow Docker internal hostname
      SUPABASE_CONFIG.url.startsWith("http://") ||
      SUPABASE_CONFIG.url.startsWith("https://"))

  const isKeyValid = SUPABASE_CONFIG.anonKey !== "" && SUPABASE_CONFIG.anonKey.length > 10 // Reduced from 50 for development

  return isUrlValid && isKeyValid
}

export const THINGSBOARD_CONFIG: THINGSBOARD_CONFIG_TYPE = {
  url: process.env.NEXT_PUBLIC_THINGSBOARD_API_URL || "http://localhost:8080",
  username: process.env.THINGSBOARD_USERNAME || "tenant@thingsboard.org",
  password: process.env.THINGSBOARD_PASSWORD || "tenant",
  dashboardId: process.env.THINGSBOARD_DASHBOARD_ID || null,
}

// Validation function for ThingsBoard
export const isThingsBoardConfigValid = () => {
  return (
    THINGSBOARD_CONFIG.url !== "" &&
    THINGSBOARD_CONFIG.username !== "" &&
    THINGSBOARD_CONFIG.password !== "" &&
    (THINGSBOARD_CONFIG.url.startsWith("http://") || THINGSBOARD_CONFIG.url.startsWith("https://"))
  )
}

// Helper to get config status
export const getConfigStatus = () => {
  return {
    configured: isConfigValid(),
    url: SUPABASE_CONFIG.url,
    hasValidUrl:
      SUPABASE_CONFIG.url.includes(".supabase.co") ||
      SUPABASE_CONFIG.url.includes("localhost") ||
      SUPABASE_CONFIG.url.includes("kong") || // Allow docker hostname
      SUPABASE_CONFIG.url.startsWith("http://") ||
      SUPABASE_CONFIG.url.startsWith("https://"),
    hasValidKey: SUPABASE_CONFIG.anonKey.length > 10, // Reduced validation threshold
    urlIsEmpty: SUPABASE_CONFIG.url === "",
    keyIsEmpty: SUPABASE_CONFIG.anonKey === "",
  }
}

// New export for ThingsBoard config
export function getThingsBoardConfig() {
  return THINGSBOARD_CONFIG
}
