"use client"

import { useEffect, useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { testDirectConnection } from "@/lib/supabase-direct"

export default function EnvTestPage() {
  const [serverEnv, setServerEnv] = useState<any>(null)
  const [connectionResult, setConnectionResult] = useState<any>(null)
  const [windowEnv, setWindowEnv] = useState<string>("Loading...")

  // Test direct connection
  const testConnection = async () => {
    const result = await testDirectConnection()
    setConnectionResult(result)
  }

  // Fetch server-side environment variables
  useEffect(() => {
    fetch("/api/env-debug")
      .then((res) => res.json())
      .then((data) => setServerEnv(data))
      .catch((err) => console.error("Error fetching server env:", err))
  }, [])

  useEffect(() => {
    if (typeof window !== "undefined") {
      setWindowEnv((window as any).ENV_NEXT_PUBLIC_SUPABASE_URL || "Not available")
    }
  }, [])

  return (
    <div className="container mx-auto p-4 space-y-6">
      <h1 className="text-2xl font-bold">Environment Variables Test</h1>

      <Card>
        <CardHeader>
          <CardTitle>Client-Side Environment Variables</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-2">
            <div>
              <strong>process.env.NEXT_PUBLIC_SUPABASE_URL:</strong>{" "}
              {process.env.NEXT_PUBLIC_SUPABASE_URL || "Not available"}
            </div>
            <div>
              <strong>process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY:</strong>{" "}
              {process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ? "Available (hidden for security)" : "Not available"}
            </div>
            <div>
              <strong>window.ENV_NEXT_PUBLIC_SUPABASE_URL:</strong>{" "}
              {windowEnv}
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Server-Side Environment Variables</CardTitle>
        </CardHeader>
        <CardContent>
          {serverEnv ? (
            <div className="space-y-2">
              <div>
                <strong>NEXT_PUBLIC_SUPABASE_URL:</strong> {serverEnv.NEXT_PUBLIC_SUPABASE_URL || "Not available"}
              </div>
              <div>
                <strong>NEXT_PUBLIC_SUPABASE_ANON_KEY:</strong>{" "}
                {serverEnv.NEXT_PUBLIC_SUPABASE_ANON_KEY ? "Available (hidden for security)" : "Not available"}
              </div>
            </div>
          ) : (
            <div>Loading server environment...</div>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Direct Connection Test</CardTitle>
        </CardHeader>
        <CardContent>
          <Button onClick={testConnection}>Test Direct Connection</Button>
          {connectionResult && (
            <div className="mt-4 p-3 rounded bg-gray-50">
              <pre>{JSON.stringify(connectionResult, null, 2)}</pre>
            </div>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Troubleshooting Steps</CardTitle>
        </CardHeader>
        <CardContent>
          <ol className="list-decimal list-inside space-y-2">
            <li>
              <strong>Edit the direct connection file:</strong> Open <code>lib/supabase-direct.ts</code> and replace the
              placeholder values with your actual Supabase credentials
            </li>
            <li>
              <strong>Restart your development server:</strong> Stop and restart your Next.js server
            </li>
            <li>
              <strong>Clear browser cache:</strong> Try opening in an incognito/private window
            </li>
            <li>
              <strong>Check file location:</strong> Ensure <code>.env.local</code> is in the project root directory
            </li>
            <li>
              <strong>Check file format:</strong> Make sure there are no spaces around the = sign in your{" "}
              <code>.env.local</code> file
            </li>
          </ol>
        </CardContent>
      </Card>
    </div>
  )
}
