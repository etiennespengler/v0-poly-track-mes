"use client"

import { useState } from "react"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"

const initialLogs = [
  { id: 1, user: "Max Mustermann", action: "Benutzer angelegt", timestamp: "2023-07-20 10:30:00" },
  { id: 2, user: "Anna Schmidt", action: "Einstellungen geändert", timestamp: "2023-07-20 11:15:00" },
  { id: 3, user: "Lukas Weber", action: "API-Konfiguration aktualisiert", timestamp: "2023-07-20 14:45:00" },
]

export function ActivityLog() {
  const [logs, setLogs] = useState(initialLogs)
  const [searchTerm, setSearchTerm] = useState("")

  const filteredLogs = logs.filter(
    (log) =>
      log.user.toLowerCase().includes(searchTerm.toLowerCase()) ||
      log.action.toLowerCase().includes(searchTerm.toLowerCase()),
  )

  return (
    <Card>
      <CardHeader>
        <CardTitle>Aktivitätsprotokoll</CardTitle>
      </CardHeader>
      <CardContent>
        <Input
          placeholder="Suche nach Benutzer oder Aktion..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="mb-4"
        />
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Benutzer</TableHead>
              <TableHead>Aktion</TableHead>
              <TableHead>Zeitstempel</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filteredLogs.map((log) => (
              <TableRow key={log.id}>
                <TableCell>{log.user}</TableCell>
                <TableCell>{log.action}</TableCell>
                <TableCell>{log.timestamp}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  )
}
