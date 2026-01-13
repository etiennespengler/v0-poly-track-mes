"use client"

import { useState, useEffect } from "react"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Label } from "@/components/ui/label"

// Updated mock data for tools
const toolsData = [
  { id: "WZ001", product: "Kunststoffgehäuse A1", manufacturer: "ToolTech GmbH", cavities: 4, cycleTime: 30 },
  { id: "WZ002", product: "Spritzgussteile B2", manufacturer: "MoldMasters AG", cavities: 8, cycleTime: 20 },
  { id: "WZ003", product: "Kunststoffprofile C3", manufacturer: "InjectionPro KG", cavities: 2, cycleTime: 45 },
]

export function ToolSelector({ onToolSelect }) {
  const [selectedTool, setSelectedTool] = useState(null)

  useEffect(() => {
    if (selectedTool) {
      const tool = toolsData.find((t) => t.id === selectedTool)
      onToolSelect(tool)
    }
  }, [selectedTool, onToolSelect])

  return (
    <div className="space-y-2">
      <Label htmlFor="tool-select">Werkzeug auswählen</Label>
      <Select onValueChange={setSelectedTool} value={selectedTool}>
        <SelectTrigger id="tool-select">
          <SelectValue placeholder="Wählen Sie ein Werkzeug" />
        </SelectTrigger>
        <SelectContent>
          {toolsData.map((tool) => (
            <SelectItem key={tool.id} value={tool.id}>
              {tool.id} - {tool.product} ({tool.cavities} Kavitäten, {tool.cycleTime}s Zykluszeit)
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  )
}
