import { NextResponse } from "next/server"

export async function GET() {
  // Return environment variables from the server
  return NextResponse.json({
    NEXT_PUBLIC_SUPABASE_URL: process.env.NEXT_PUBLIC_SUPABASE_URL || null,
    NEXT_PUBLIC_SUPABASE_ANON_KEY: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ? "Available (hidden)" : null,
    NODE_ENV: process.env.NODE_ENV,
  })
}
