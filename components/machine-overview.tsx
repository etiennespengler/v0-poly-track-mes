"use client"

import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { ChevronDown, Grid, List } from "lucide-react"
import { MachineCard } from "@/components/machine-card"

const machines = [
  {
    id: "IM001",
    name: "Spritzgießmaschine 1",
    status: "active",
    shotCount: 124567,
    dailyShotCount: 3245,
    energyConsumption: 450,
    productionRate: 240,
    lastMaintenance: "2023-05-15",
    nextMaintenance: "2023-08-15",
    lastErrorTime: "3d 7h",
  },
  {
    id: "IM002",
    name: "Spritzgießmaschine 2",
    status: "maintenance",
    shotCount: 98765,
    dailyShotCount: 2876,
    energyConsumption: 380,
    productionRate: 200,
    lastMaintenance: "2023-06-01",
    nextMaintenance: "2023-09-01",
    lastErrorTime: "12h",
  },
  {
    id: "IM003",
    name: "Spritzgießmaschine 3",
    status: "error",
    shotCount: 54321,
    dailyShotCount: 1543,
    energyConsumption: 520,
    productionRate: 0,
    lastMaintenance: "2023-04-30",
    nextMaintenance: "2023-07-30",
    lastErrorTime: "0h",
  },
  // Add more machines as needed
]

export function MachineOverview() {
  const [view, setView] = useState<"grid" | "list">("grid")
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
    <Card>
      <CardHeader>
        <CardTitle>Maschinenübersicht</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="flex justify-between items-center mb-4">
          <Input
            placeholder="Suche nach Maschinen..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="max-w-sm"
          />
          <div className="flex space-x-2">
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
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="outline">
                  Sortieren <ChevronDown className="ml-2 h-4 w-4" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuLabel>Sortieren nach</DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={() => setSortBy("name")}>Name</DropdownMenuItem>
                <DropdownMenuItem onClick={() => setSortBy("energyConsumption")}>Energieverbrauch</DropdownMenuItem>
                <DropdownMenuItem onClick={() => setSortBy("productionRate")}>Produktionsrate</DropdownMenuItem>
                <DropdownMenuItem onClick={() => setSortBy("status")}>Status</DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
            <Button variant="outline" size="icon" onClick={() => setView("grid")}>
              <Grid className="h-4 w-4" />
            </Button>
            <Button variant="outline" size="icon" onClick={() => setView("list")}>
              <List className="h-4 w-4" />
            </Button>
          </div>
        </div>
        {view === "grid" ? (
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {filteredMachines.map((machine) => (
              <MachineCard key={machine.id} machine={machine} />
            ))}
          </div>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Name</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Schusszähler</TableHead>
                <TableHead className="text-right">Tagesschüsse</TableHead>
                <TableHead className="text-right">Energieverbrauch</TableHead>
                <TableHead className="text-right">Produktionsrate</TableHead>
                <TableHead>Letzte Wartung</TableHead>
                <TableHead>Nächste Wartung</TableHead>
                <TableHead>Zeit seit letzter Störung</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredMachines.map((machine) => (
                <TableRow key={machine.id}>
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
                  <TableCell className="text-right">{machine.energyConsumption} kWh</TableCell>
                  <TableCell className="text-right">{machine.productionRate} Teile/Std</TableCell>
                  <TableCell>{machine.lastMaintenance}</TableCell>
                  <TableCell>{machine.nextMaintenance}</TableCell>
                  <TableCell>{machine.lastErrorTime}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </CardContent>
    </Card>
  )
}
