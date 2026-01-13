"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Alert, AlertDescription } from "@/components/ui/alert"

// Direct test without any imports
const DIRECT_CONFIG = {
  url: "https://syomlhwnpeqiuwpsmifp.supabase.co",
  key: "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InN5b21saHducGVxaXV3cHNtaWZwIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NDg4Nzg2MDUsImV4cCI6MjA2NDQ1NDYwNX0.CH-1f_XTv2pgECOk85gxX3sHVCO0Yk4vpXY6QeYPK1M",
}

export default function TestConnectionPage() {
  const [result, setResult] = useState<any>(null)
  const [loading, setLoading] = useState(false)

  const testBasicFetch = async () => {
    setLoading(true)
    setResult(null)

    try {
      console.log("Testing basic fetch to Supabase...")

      const response = await fetch(`${DIRECT_CONFIG.url}/rest/v1/machines?select=count`, {
        method: "HEAD",
        headers: {
          apikey: DIRECT_CONFIG.key,
          Authorization: `Bearer ${DIRECT_CONFIG.key}`,
          "Content-Type": "application/json",
          Prefer: "count=exact",
        },
      })

      console.log("Response status:", response.status)
      console.log("Response headers:", Object.fromEntries(response.headers.entries()))

      if (response.ok) {
        setResult({
          success: true,
          status: response.status,
          message: "Connection successful!",
          headers: Object.fromEntries(response.headers.entries()),
        })
      } else {
        const errorText = await response.text()
        setResult({
          success: false,
          status: response.status,
          message: `HTTP ${response.status}: ${errorText}`,
          headers: Object.fromEntries(response.headers.entries()),
        })
      }
    } catch (error) {
      console.error("Fetch error:", error)
      setResult({
        success: false,
        message: `Network error: ${error instanceof Error ? error.message : "Unknown error"}`,
        error: error,
      })
    } finally {
      setLoading(false)
    }
  }

  const testSupabaseClient = async () => {
    setLoading(true)
    setResult(null)

    try {
      console.log("Testing Supabase client...")

      // Dynamic import to avoid build issues
      const { createClient } = await import("@supabase/supabase-js")

      const supabase = createClient(DIRECT_CONFIG.url, DIRECT_CONFIG.key)

      const { data, error, count } = await supabase.from("machines").select("*", { count: "exact", head: true })

      if (error) {
        setResult({
          success: false,
          message: `Supabase error: ${error.message}`,
          error: error,
        })
      } else {
        setResult({
          success: true,
          message: `Supabase client works! Found ${count} machines.`,
          count: count,
          data: data,
        })
      }
    } catch (error) {
      console.error("Supabase client error:", error)
      setResult({
        success: false,
        message: `Client error: ${error instanceof Error ? error.message : "Unknown error"}`,
        error: error,
      })
    } finally {
      setLoading(false)
    }
  }

  const testTableExists = async () => {
    setLoading(true)
    setResult(null)

    try {
      console.log("Testing if machines table exists...")

      const response = await fetch(`${DIRECT_CONFIG.url}/rest/v1/machines?limit=1`, {
        headers: {
          apikey: DIRECT_CONFIG.key,
          Authorization: `Bearer ${DIRECT_CONFIG.key}`,
          "Content-Type": "application/json",
        },
      })

      if (response.ok) {
        const data = await response.json()
        setResult({
          success: true,
          message: "Machines table exists and is accessible!",
          data: data,
          status: response.status,
        })
      } else {
        const errorText = await response.text()
        setResult({
          success: false,
          message: `Table access failed: ${response.status} - ${errorText}`,
          status: response.status,
        })
      }
    } catch (error) {
      setResult({
        success: false,
        message: `Error: ${error instanceof Error ? error.message : "Unknown error"}`,
        error: error,
      })
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="container mx-auto p-6 space-y-6">
      <h1 className="text-3xl font-bold">Supabase Connection Test</h1>

      <Card>
        <CardHeader>
          <CardTitle>Configuration</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-2 text-sm">
            <div>
              <strong>URL:</strong> {DIRECT_CONFIG.url}
            </div>
            <div>
              <strong>Key:</strong> {DIRECT_CONFIG.key.substring(0, 20)}...
            </div>
          </div>
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Button onClick={testBasicFetch} disabled={loading}>
          Test Basic Fetch
        </Button>
        <Button onClick={testSupabaseClient} disabled={loading}>
          Test Supabase Client
        </Button>
        <Button onClick={testTableExists} disabled={loading}>
          Test Table Access
        </Button>
      </div>

      {loading && (
        <Alert>
          <AlertDescription>Testing connection...</AlertDescription>
        </Alert>
      )}

      {result && (
        <Card>
          <CardHeader>
            <CardTitle className={result.success ? "text-green-600" : "text-red-600"}>
              {result.success ? "✅ Success" : "❌ Failed"}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              <div>
                <strong>Message:</strong> {result.message}
              </div>
              {result.status && (
                <div>
                  <strong>Status:</strong> {result.status}
                </div>
              )}
              {result.count !== undefined && (
                <div>
                  <strong>Count:</strong> {result.count}
                </div>
              )}
              {result.error && (
                <div>
                  <strong>Error Details:</strong>
                  <pre className="bg-gray-100 p-2 rounded text-xs overflow-auto">
                    {JSON.stringify(result.error, null, 2)}
                  </pre>
                </div>
              )}
              {result.data && (
                <div>
                  <strong>Data:</strong>
                  <pre className="bg-gray-100 p-2 rounded text-xs overflow-auto">
                    {JSON.stringify(result.data, null, 2)}
                  </pre>
                </div>
              )}
              {result.headers && (
                <div>
                  <strong>Headers:</strong>
                  <pre className="bg-gray-100 p-2 rounded text-xs overflow-auto">
                    {JSON.stringify(result.headers, null, 2)}
                  </pre>
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      )}

      <Card>
        <CardHeader>
          <CardTitle>Troubleshooting Steps</CardTitle>
        </CardHeader>
        <CardContent>
          <ol className="list-decimal list-inside space-y-2 text-sm">
            <li>First, try "Test Basic Fetch" - this tests the raw HTTP connection</li>
            <li>If that works, try "Test Supabase Client" - this tests the Supabase library</li>
            <li>If that works, try "Test Table Access" - this tests if the machines table exists</li>
            <li>Check the browser console for additional error messages</li>
            <li>Verify your Supabase project is not paused in the dashboard</li>
            <li>Check if RLS (Row Level Security) is enabled and blocking access</li>
          </ol>
        </CardContent>
      </Card>
    </div>
  )
}
