"use client"

import { useState } from "react"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Input } from "@/components/ui/input"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Button } from "@/components/ui/button"
import { ChevronDown } from "lucide-react"

const machines = [
  {
    id: "IM001",
    name: "Spritzgießmaschine 1",
    status: "active",
    shotCount: 124567,
    dailyShotCount: 3245,
    cycleTime: 15,
    energyConsumption: 450,
    lastMaintenance: "2023-05-15",
    nextMaintenance: "2023-08-15",
    productionRate: 240,
  },
  {
    id: "IM002",
    name: "Spritzgießmaschine 2",
    status: "maintenance",
    shotCount: 98765,
    dailyShotCount: 2876,
    cycleTime: 18,
    energyConsumption: 380,
    lastMaintenance: "2023-06-01",
    nextMaintenance: "2023-09-01",
    productionRate: 200,
  },
  {
    id: "IM003",
    name: "Spritzgießmaschine 3",
    status: "error",
    shotCount: 54321,
    dailyShotCount: 1543,
    cycleTime: 0,
    energyConsumption: 520,
    lastMaintenance: "2023-04-30",
    nextMaintenance: "2023-07-30",
    productionRate: 0,
  },
]

export function MachineList() {
  const [sortBy, setSortBy] = useState("name")
  const [filterStatus, setFilterStatus] = useState("all")
  const [searchTerm, setSearchTerm] = useState("")

  const filteredMachines = machines
    .filter(
      (machine) =>
        (filterStatus === "all" || machine.status === filterStatus) &&
        machine.name.toLowerCase().includes(searchTerm.toLowerCase()),
    )
    .sort((a, b) => (a[sortBy] > b[sortBy] ? 1 : -1))

  return (
    <div className="space-y-4">
      <div className="flex justify-between">
        <Input
          placeholder="Suche nach Maschinen..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="max-w-sm"
        />
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="outline">
              Filter <ChevronDown className="ml-2 h-4 w-4" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuLabel>Nach Status filtern</DropdownMenuLabel>
            <DropdownMenuSeparator />
            <DropdownMenuItem onClick={() => setFilterStatus("all")}>Alle</DropdownMenuItem>
            <DropdownMenuItem onClick={() => setFilterStatus("active")}>Aktiv</DropdownMenuItem>
            <DropdownMenuItem onClick={() => setFilterStatus("maintenance")}>Wartung</DropdownMenuItem>
            <DropdownMenuItem onClick={() => setFilterStatus("error")}>Fehler</DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead className="w-[100px]">ID</TableHead>
            <TableHead>Name</TableHead>
            <TableHead>Status</TableHead>
            <TableHead className="text-right">Schusszähler</TableHead>
            <TableHead className="text-right">Tagesschüsse</TableHead>
            <TableHead className="text-right">Zykluszeit</TableHead>
            <TableHead className="text-right">Energieverbrauch</TableHead>
            <TableHead>Letzte Wartung</TableHead>
            <TableHead>Nächste Wartung</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {filteredMachines.map((machine) => (
            <TableRow key={machine.id}>
              <TableCell className="font-medium">{machine.id}</TableCell>
              <TableCell>{machine.name}</TableCell>
              <TableCell>
                <span
                  className={`px-2 py-1 rounded-full text-xs font-semibold ${
                    machine.status === "active"
                      ? "bg-green-100 text-green-800"
                      : machine.status === "maintenance"
                        ? "bg-yellow-100 text-yellow-800"
                        : "bg-red-100 text-red-800"
                  }`}
                >
                  {machine.status === "active" ? "Aktiv" : machine.status === "maintenance" ? "Wartung" : "Fehler"}
                </span>
              </TableCell>
              <TableCell className="text-right">{machine.shotCount}</TableCell>
              <TableCell className="text-right">{machine.dailyShotCount}</TableCell>
              <TableCell className="text-right">{machine.cycleTime} s</TableCell>
              <TableCell className="text-right">{machine.energyConsumption} kWh</TableCell>
              <TableCell>{machine.lastMaintenance}</TableCell>
              <TableCell>{machine.nextMaintenance}</TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  )
}
