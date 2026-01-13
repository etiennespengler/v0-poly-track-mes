"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Switch } from "@/components/ui/switch"
import { Textarea } from "@/components/ui/textarea"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"

export function ApiConfiguration() {
  const [apiConfig, setApiConfig] = useState({
    apiKey: "your-api-key-here",
    baseUrl: "https://api.example.com",
    enabled: true,
    webhookUrl: "https://your-webhook-url.com",
    customHeaders: '{"X-Custom-Header": "Value"}',
  })

  const handleSaveConfig = (e: React.FormEvent) => {
    e.preventDefault()
    // Here you would typically save the API configuration to your backend
    console.log("API Configuration saved:", apiConfig)
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>API-Konfiguration</CardTitle>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSaveConfig} className="space-y-4">
          <div>
            <Label htmlFor="apiKey">API-Schlüssel</Label>
            <Input
              id="apiKey"
              value={apiConfig.apiKey}
              onChange={(e) => setApiConfig({ ...apiConfig, apiKey: e.target.value })}
            />
          </div>
          <div>
            <Label htmlFor="baseUrl">Basis-URL</Label>
            <Input
              id="baseUrl"
              value={apiConfig.baseUrl}
              onChange={(e) => setApiConfig({ ...apiConfig, baseUrl: e.target.value })}
            />
          </div>
          <div className="flex items-center space-x-2">
            <Switch
              id="enabled"
              checked={apiConfig.enabled}
              onCheckedChange={(checked) => setApiConfig({ ...apiConfig, enabled: checked })}
            />
            <Label htmlFor="enabled">API aktiviert</Label>
          </div>
          <div>
            <Label htmlFor="webhookUrl">Webhook-URL</Label>
            <Input
              id="webhookUrl"
              value={apiConfig.webhookUrl}
              onChange={(e) => setApiConfig({ ...apiConfig, webhookUrl: e.target.value })}
            />
          </div>
          <div>
            <Label htmlFor="customHeaders">Benutzerdefinierte Header (JSON)</Label>
            <Textarea
              id="customHeaders"
              value={apiConfig.customHeaders}
              onChange={(e) => setApiConfig({ ...apiConfig, customHeaders: e.target.value })}
            />
          </div>
          <Button type="submit">Konfiguration speichern</Button>
        </form>
      </CardContent>
    </Card>
  )
}
