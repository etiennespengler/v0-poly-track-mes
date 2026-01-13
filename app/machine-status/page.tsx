"use client"

import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Badge } from "@/components/ui/badge"
import Link from "next/link"
import { MachineDetailView } from "@/components/machine-detail-view"

interface OrderStatus {
  id: string
  machineId: string
  toolId: string
  targetQuantity: number
  actualQuantity: number
  averageCycleTime: number
  startDate: string
  endDate: string
  isAtRisk: boolean
}

const initialOrderStatuses: OrderStatus[] = [
  {
    id: "AUF001",
    machineId: "M001",
    toolId: "WZ001",
    targetQuantity: 10000,
    actualQuantity: 8500,
    averageCycleTime: 15.2,
    startDate: "2023-07-20",
    endDate: "2023-07-25",
    isAtRisk: false,
  },
  {
    id: "AUF002",
    machineId: "M002",
    toolId: "WZ002",
    targetQuantity: 5000,
    actualQuantity: 3200,
    averageCycleTime: 18.7,
    startDate: "2023-07-21",
    endDate: "2023-07-26",
    isAtRisk: true,
  },
  {
    id: "AUF003",
    machineId: "M003",
    toolId: "WZ003",
    targetQuantity: 15000,
    actualQuantity: 14200,
    averageCycleTime: 12.5,
    startDate: "2023-07-19",
    endDate: "2023-07-24",
    isAtRisk: false,
  },
  {
    id: "AUF004",
    machineId: "M004",
    toolId: "WZ004",
    targetQuantity: 8000,
    actualQuantity: 6000,
    averageCycleTime: 16.8,
    startDate: "2023-07-22",
    endDate: "2023-07-27",
    isAtRisk: false,
  },
  {
    id: "AUF005",
    machineId: "M005",
    toolId: "WZ005",
    targetQuantity: 12000,
    actualQuantity: 9500,
    averageCycleTime: 14.3,
    startDate: "2023-07-23",
    endDate: "2023-07-28",
    isAtRisk: false,
  },
  {
    id: "AUF006",
    machineId: "M006",
    toolId: "WZ006",
    targetQuantity: 7000,
    actualQuantity: 4800,
    averageCycleTime: 17.5,
    startDate: "2023-07-24",
    endDate: "2023-07-29",
    isAtRisk: true,
  },
  {
    id: "AUF007",
    machineId: "M007",
    toolId: "WZ007",
    targetQuantity: 9000,
    actualQuantity: 7200,
    averageCycleTime: 13.9,
    startDate: "2023-07-25",
    endDate: "2023-07-30",
    isAtRisk: false,
  },
  {
    id: "AUF008",
    machineId: "M008",
    toolId: "WZ008",
    targetQuantity: 11000,
    actualQuantity: 8800,
    averageCycleTime: 15.7,
    startDate: "2023-07-26",
    endDate: "2023-07-31",
    isAtRisk: false,
  },
  {
    id: "AUF009",
    machineId: "M009",
    toolId: "WZ009",
    targetQuantity: 6000,
    actualQuantity: 4500,
    averageCycleTime: 19.2,
    startDate: "2023-07-27",
    endDate: "2023-08-01",
    isAtRisk: true,
  },
  {
    id: "AUF010",
    machineId: "M010",
    toolId: "WZ010",
    targetQuantity: 13000,
    actualQuantity: 10400,
    averageCycleTime: 14.8,
    startDate: "2023-07-28",
    endDate: "2023-08-02",
    isAtRisk: false,
  },
]

export default function MachineStatusPage() {
  const [orderStatuses, setOrderStatuses] = useState<OrderStatus[]>(initialOrderStatuses)
  const [searchTerm, setSearchTerm] = useState("")
  const [selectedMachine, setSelectedMachine] = useState<string | null>(null)

  const filteredOrderStatuses = orderStatuses.filter(
    (status) =>
      status.id.toLowerCase().includes(searchTerm.toLowerCase()) ||
      status.machineId.toLowerCase().includes(searchTerm.toLowerCase()) ||
      status.toolId.toLowerCase().includes(searchTerm.toLowerCase()),
  )

  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-bold">Maschinenstatus</h1>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <Card className="md:col-span-1">
          <CardHeader>
            <CardTitle>Aktuelle Aufträge und Maschinenstatus</CardTitle>
          </CardHeader>
          <CardContent>
            <Input
              placeholder="Suche nach Auftragsnummer, Maschinen-ID oder Werkzeug-ID..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="mb-4"
            />
            <div className="h-[400px] overflow-y-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Auftrag</TableHead>
                    <TableHead>Maschine</TableHead>
                    <TableHead>Werkzeug</TableHead>
                    <TableHead>Soll/Ist</TableHead>
                    <TableHead>Ø Zykluszeit (24h)</TableHead>
                    <TableHead>Status</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredOrderStatuses.map((status) => (
                    <TableRow
                      key={status.id}
                      className={selectedMachine === status.machineId ? "bg-muted" : ""}
                      onClick={() => setSelectedMachine(status.machineId)}
                    >
                      <TableCell>
                        <Link href={`/orders#${status.id}`} className="text-blue-600 hover:underline">
                          {status.id}
                        </Link>
                      </TableCell>
                      <TableCell>
                        <Link href={`/machines#${status.machineId}`} className="text-blue-600 hover:underline">
                          {status.machineId}
                        </Link>
                      </TableCell>
                      <TableCell>
                        <Link href={`/tools#${status.toolId}`} className="text-blue-600 hover:underline">
                          {status.toolId}
                        </Link>
                      </TableCell>
                      <TableCell>
                        {status.targetQuantity} / {status.actualQuantity}
                        <span className="text-sm text-gray-500 ml-2">
                          ({((status.actualQuantity / status.targetQuantity) * 100).toFixed(1)}%)
                        </span>
                      </TableCell>
                      <TableCell>{status.averageCycleTime.toFixed(1)} s</TableCell>
                      <TableCell>
                        <Badge variant={status.isAtRisk ? "destructive" : "default"}>
                          {status.isAtRisk ? "Gefährdet" : "Auf Kurs"}
                        </Badge>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </CardContent>
        </Card>
        <Card className="md:col-span-1">
          <CardHeader>
            <CardTitle>Maschinendetails</CardTitle>
          </CardHeader>
          <CardContent>
            {selectedMachine ? (
              <MachineDetailView machineId={selectedMachine} />
            ) : (
              <p className="text-center text-gray-500">
                Wählen Sie eine Maschine aus der Liste aus, um Details anzuzeigen.
              </p>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
