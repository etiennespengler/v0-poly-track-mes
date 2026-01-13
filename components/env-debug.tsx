"use client"

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"

export function EnvDebug() {
  // Check what's actually available in the browser
  const envVars = {
    NEXT_PUBLIC_SUPABASE_URL: process.env.NEXT_PUBLIC_SUPABASE_URL,
    NEXT_PUBLIC_SUPABASE_ANON_KEY: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
  }

  return (
    <Card className="mb-4 border-yellow-200 bg-yellow-50">
      <CardHeader>
        <CardTitle className="text-sm text-yellow-800">Environment Variables Debug</CardTitle>
      </CardHeader>
      <CardContent className="space-y-2">
        <div className="text-xs space-y-1">
          <div className="flex items-center gap-2">
            <span className="font-mono">NEXT_PUBLIC_SUPABASE_URL:</span>
            <Badge variant={envVars.NEXT_PUBLIC_SUPABASE_URL ? "default" : "destructive"}>
              {envVars.NEXT_PUBLIC_SUPABASE_URL ? "Present" : "Missing"}
            </Badge>
          </div>
          {envVars.NEXT_PUBLIC_SUPABASE_URL && (
            <div className="text-xs text-gray-600 font-mono pl-4">{envVars.NEXT_PUBLIC_SUPABASE_URL}</div>
          )}

          <div className="flex items-center gap-2">
            <span className="font-mono">NEXT_PUBLIC_SUPABASE_ANON_KEY:</span>
            <Badge variant={envVars.NEXT_PUBLIC_SUPABASE_ANON_KEY ? "default" : "destructive"}>
              {envVars.NEXT_PUBLIC_SUPABASE_ANON_KEY ? "Present" : "Missing"}
            </Badge>
          </div>
          {envVars.NEXT_PUBLIC_SUPABASE_ANON_KEY && (
            <div className="text-xs text-gray-600 font-mono pl-4">
              {envVars.NEXT_PUBLIC_SUPABASE_ANON_KEY.substring(0, 20)}...
            </div>
          )}
        </div>

        <div className="mt-4 p-2 bg-blue-50 rounded text-xs">
          <strong>Troubleshooting Steps:</strong>
          <ol className="list-decimal list-inside mt-1 space-y-1">
            <li>Ensure .env.local is in the project root (same level as package.json)</li>
            <li>Restart your development server completely (Ctrl+C then npm run dev)</li>
            <li>Check that variables start with NEXT_PUBLIC_</li>
            <li>Ensure no spaces around the = sign</li>
            <li>Try clearing browser cache</li>
          </ol>
        </div>
      </CardContent>
    </Card>
  )
}
