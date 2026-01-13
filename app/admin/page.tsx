"use client"

import { useState } from "react"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { UserManagement } from "@/components/admin/user-management"
import { SystemSettings } from "@/components/admin/system-settings"
import { ApiConfiguration } from "@/components/admin/api-configuration"
import { ActivityLog } from "@/components/admin/activity-log"

export default function AdminPage() {
  const [activeTab, setActiveTab] = useState("users")

  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-bold">Admin-Bereich</h1>
      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList>
          <TabsTrigger value="users">Benutzerverwaltung</TabsTrigger>
          <TabsTrigger value="settings">Systemeinstellungen</TabsTrigger>
          <TabsTrigger value="api">API-Konfiguration</TabsTrigger>
          <TabsTrigger value="log">Aktivitätsprotokoll</TabsTrigger>
        </TabsList>
        <TabsContent value="users">
          <UserManagement />
        </TabsContent>
        <TabsContent value="settings">
          <SystemSettings />
        </TabsContent>
        <TabsContent value="api">
          <ApiConfiguration />
        </TabsContent>
        <TabsContent value="log">
          <ActivityLog />
        </TabsContent>
      </Tabs>
    </div>
  )
}
