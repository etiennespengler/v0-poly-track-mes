"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { getConfigStatus } from "@/lib/config"
import { testSupabaseConnection } from "@/lib/supabase"

export function ConfigStatus() {
  const [connectionStatus, setConnectionStatus] = useState<{
    connected: boolean
    error?: string
    testing: boolean
  }>({ connected: false, testing: false })

  const configStatus = getConfigStatus()

  const testConnection = async () => {
    setConnectionStatus((prev) => ({ ...prev, testing: true }))
    const result = await testSupabaseConnection()
    setConnectionStatus({
      connected: result.connected,
      error: result.error,
      testing: false,
    })
  }

  useEffect(() => {
    if (configStatus.configured) {
      testConnection()
    }
  }, [configStatus.configured])

  return (
    <Card className="mb-4">
      <CardHeader>
        <CardTitle className="text-sm">Supabase Configuration Status</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="space-y-2">
          <div className="flex items-center gap-2">
            <span className="text-sm">Configuration:</span>
            <Badge variant={configStatus.configured ? "default" : "destructive"}>
              {configStatus.configured ? "Configured" : "Not Configured"}
            </Badge>
          </div>

          <div className="flex items-center gap-2">
            <span className="text-sm">Connection:</span>
            <Badge variant={connectionStatus.connected ? "default" : "destructive"}>
              {connectionStatus.testing ? "Testing..." : connectionStatus.connected ? "Connected" : "Failed"}
            </Badge>
          </div>

          {connectionStatus.error && (
            <Alert>
              <AlertDescription>Error: {connectionStatus.error}</AlertDescription>
            </Alert>
          )}
        </div>

        {!configStatus.configured && (
          <Alert>
            <AlertDescription>
              <strong>Configuration Required:</strong>
              <br />
              Please edit the file <code>lib/config.ts</code> and replace the placeholder values with your actual
              Supabase credentials:
              <ul className="list-disc list-inside mt-2 space-y-1">
                <li>
                  Replace <code>your-project-id</code> with your Supabase project ID
                </li>
                <li>
                  Replace <code>your-anon-key-here</code> with your Supabase anon key
                </li>
                <li>
                  Optionally replace <code>your-service-role-key-here</code> with your service role key
                </li>
              </ul>
            </AlertDescription>
          </Alert>
        )}

        <div className="text-xs text-gray-500 space-y-1">
          <div>URL Valid: {configStatus.hasValidUrl ? "✅" : "❌"}</div>
          <div>Key Valid: {configStatus.hasValidKey ? "✅" : "❌"}</div>
          <div>URL is Placeholder: {configStatus.urlIsPlaceholder ? "❌" : "✅"}</div>
          <div>Key is Placeholder: {configStatus.keyIsPlaceholder ? "❌" : "✅"}</div>
        </div>

        <Button size="sm" onClick={testConnection} disabled={connectionStatus.testing || !configStatus.configured}>
          Test Connection
        </Button>
      </CardContent>
    </Card>
  )
}
