"use client"

import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"

interface MaintenanceRecord {
  id: string
  date: string
  machineId: string
  technician: string
  description: string
  duration: string
}

const initialRecords: MaintenanceRecord[] = [
  {
    id: "1",
    date: "2023-07-15",
    machineId: "IM001",
    technician: "Max Mustermann",
    description: "Routinewartung und Überprüfung",
    duration: "2 Stunden",
  },
  {
    id: "2",
    date: "2023-07-18",
    machineId: "IM002",
    technician: "Anna Schmidt",
    description: "Austausch von Verschleißteilen",
    duration: "3 Stunden",
  },
  {
    id: "3",
    date: "2023-07-20",
    machineId: "IM003",
    technician: "Lukas Weber",
    description: "Softwareupdate und Kalibrierung",
    duration: "1.5 Stunden",
  },
]

export function MaintenanceHistory() {
  const [records, setRecords] = useState<MaintenanceRecord[]>(initialRecords)
  const [searchTerm, setSearchTerm] = useState("")

  const filteredRecords = records.filter(
    (record) =>
      record.machineId.toLowerCase().includes(searchTerm.toLowerCase()) ||
      record.technician.toLowerCase().includes(searchTerm.toLowerCase()) ||
      record.description.toLowerCase().includes(searchTerm.toLowerCase()),
  )

  return (
    <Card>
      <CardHeader>
        <CardTitle>Wartungshistorie</CardTitle>
      </CardHeader>
      <CardContent>
        <Input
          placeholder="Suche nach Maschinen-ID, Techniker oder Beschreibung..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="mb-4"
        />
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Datum</TableHead>
              <TableHead>Maschinen-ID</TableHead>
              <TableHead>Techniker</TableHead>
              <TableHead>Beschreibung</TableHead>
              <TableHead>Dauer</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filteredRecords.map((record) => (
              <TableRow key={record.id}>
                <TableCell>{record.date}</TableCell>
                <TableCell>{record.machineId}</TableCell>
                <TableCell>{record.technician}</TableCell>
                <TableCell>{record.description}</TableCell>
                <TableCell>{record.duration}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  )
}
