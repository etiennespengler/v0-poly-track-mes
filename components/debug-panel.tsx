"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { isSupabaseConfigured, testSupabaseConnection, resetConnectionTest } from "@/lib/supabase"

export function DebugPanel() {
  const [connectionStatus, setConnectionStatus] = useState<{
    connected: boolean
    error?: string
    testing: boolean
  }>({ connected: false, testing: false })

  const testConnection = async () => {
    setConnectionStatus((prev) => ({ ...prev, testing: true }))
    resetConnectionTest()
    const result = await testSupabaseConnection()
    setConnectionStatus({
      connected: result.connected,
      error: result.error,
      testing: false,
    })
  }

  useEffect(() => {
    testConnection()
  }, [])

  return (
    <Card className="mb-4">
      <CardHeader>
        <CardTitle className="text-sm">Database Debug Panel</CardTitle>
      </CardHeader>
      <CardContent className="space-y-2">
        <div className="flex items-center gap-2">
          <span className="text-sm">Configuration:</span>
          <Badge variant={isSupabaseConfigured ? "default" : "destructive"}>
            {isSupabaseConfigured ? "Configured" : "Not Configured"}
          </Badge>
        </div>

        <div className="flex items-center gap-2">
          <span className="text-sm">Connection:</span>
          <Badge variant={connectionStatus.connected ? "default" : "destructive"}>
            {connectionStatus.testing ? "Testing..." : connectionStatus.connected ? "Connected" : "Failed"}
          </Badge>
        </div>

        {connectionStatus.error && (
          <div className="text-sm text-red-600 bg-red-50 p-2 rounded">Error: {connectionStatus.error}</div>
        )}

        <div className="text-xs text-gray-500">
          <div>URL: {process.env.NEXT_PUBLIC_SUPABASE_URL ? "Set" : "Missing"}</div>
          <div>Key: {process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ? "Set" : "Missing"}</div>
        </div>

        <Button size="sm" onClick={testConnection} disabled={connectionStatus.testing}>
          Test Connection
        </Button>
      </CardContent>
    </Card>
  )
}
