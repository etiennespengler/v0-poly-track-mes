"use client"

import { useState, useEffect } from "react"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Label } from "@/components/ui/label"

// Updated mock data for machines
const machinesData = [
  {
    id: "M001",
    name: "Spritzgießmaschine 1",
    compatibleTools: ["WZ001", "WZ002"],
    maintenanceSchedule: [{ date: "2023-08-15", duration: 8 }],
  },
  {
    id: "M002",
    name: "Spritzgießmaschine 2",
    compatibleTools: ["WZ002", "WZ003"],
    maintenanceSchedule: [{ date: "2023-08-20", duration: 4 }],
  },
  {
    id: "M003",
    name: "Spritzgießmaschine 3",
    compatibleTools: ["WZ001", "WZ003"],
    maintenanceSchedule: [{ date: "2023-08-25", duration: 6 }],
  },
]

export function MachineSelector({ onMachineSelect, toolId }) {
  const [selectedMachine, setSelectedMachine] = useState(null)
  const [compatibleMachines, setCompatibleMachines] = useState([])

  useEffect(() => {
    if (toolId) {
      const compatible = machinesData.filter((machine) => machine.compatibleTools.includes(toolId))
      setCompatibleMachines(compatible)
      setSelectedMachine(null)
    }
  }, [toolId])

  useEffect(() => {
    if (selectedMachine) {
      const machine = machinesData.find((m) => m.id === selectedMachine)
      onMachineSelect(machine)
    }
  }, [selectedMachine, onMachineSelect])

  return (
    <div className="space-y-2">
      <Label htmlFor="machine-select">Maschine auswählen</Label>
      <Select onValueChange={setSelectedMachine} value={selectedMachine}>
        <SelectTrigger id="machine-select">
          <SelectValue placeholder="Wählen Sie eine Maschine" />
        </SelectTrigger>
        <SelectContent>
          {compatibleMachines.map((machine) => (
            <SelectItem key={machine.id} value={machine.id}>
              {machine.name}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  )
}
