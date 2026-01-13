"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Switch } from "@/components/ui/switch"
import { Textarea } from "@/components/ui/textarea"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"

export function SystemSettings() {
  const [settings, setSettings] = useState({
    companyName: "PolyTrack GmbH",
    emailNotifications: true,
    smsNotifications: false,
    maintenanceThreshold: 30,
    errorMessage: "Es ist ein Fehler aufgetreten. Bitte kontaktieren Sie den Support.",
  })

  const handleSaveSettings = (e: React.FormEvent) => {
    e.preventDefault()
    // Here you would typically save the settings to your backend
    console.log("Settings saved:", settings)
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Systemeinstellungen</CardTitle>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSaveSettings} className="space-y-4">
          <div>
            <Label htmlFor="companyName">Firmenname</Label>
            <Input
              id="companyName"
              value={settings.companyName}
              onChange={(e) => setSettings({ ...settings, companyName: e.target.value })}
            />
          </div>
          <div className="flex items-center space-x-2">
            <Switch
              id="emailNotifications"
              checked={settings.emailNotifications}
              onCheckedChange={(checked) => setSettings({ ...settings, emailNotifications: checked })}
            />
            <Label htmlFor="emailNotifications">E-Mail-Benachrichtigungen</Label>
          </div>
          <div className="flex items-center space-x-2">
            <Switch
              id="smsNotifications"
              checked={settings.smsNotifications}
              onCheckedChange={(checked) => setSettings({ ...settings, smsNotifications: checked })}
            />
            <Label htmlFor="smsNotifications">SMS-Benachrichtigungen</Label>
          </div>
          <div>
            <Label htmlFor="maintenanceThreshold">Wartungsschwelle (Tage)</Label>
            <Input
              id="maintenanceThreshold"
              type="number"
              value={settings.maintenanceThreshold}
              onChange={(e) => setSettings({ ...settings, maintenanceThreshold: Number.parseInt(e.target.value) })}
            />
          </div>
          <div>
            <Label htmlFor="errorMessage">Standard-Fehlermeldung</Label>
            <Textarea
              id="errorMessage"
              value={settings.errorMessage}
              onChange={(e) => setSettings({ ...settings, errorMessage: e.target.value })}
            />
          </div>
          <Button type="submit">Einstellungen speichern</Button>
        </form>
      </CardContent>
    </Card>
  )
}
