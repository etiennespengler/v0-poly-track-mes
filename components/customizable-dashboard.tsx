"use client"

import { useState } from "react"
import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  DragEndEvent,
} from "@dnd-kit/core"
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable"
import { CSS } from "@dnd-kit/utilities"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Plus } from 'lucide-react'
import { DashboardWidget } from "@/components/dashboard-widget"

const initialWidgets = [
  { id: "widget1", type: "production" },
  { id: "widget2", type: "downtime" },
  { id: "widget3", type: "energy" },
]

function SortableItem({ id, type }: { id: string; type: string }) {
  const { attributes, listeners, setNodeRef, transform, transition } = useSortable({ id })

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  }

  return (
    <div ref={setNodeRef} style={style} {...attributes} {...listeners}>
      <DashboardWidget type={type} />
    </div>
  )
}

export function CustomizableDashboard() {
  const [widgets, setWidgets] = useState(initialWidgets)

  const sensors = useSensors(
    useSensor(PointerSensor),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  )

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event

    if (over && active.id !== over.id) {
      setWidgets((items) => {
        const oldIndex = items.findIndex((item) => item.id === active.id)
        const newIndex = items.findIndex((item) => item.id === over.id)

        return arrayMove(items, oldIndex, newIndex)
      })
    }
  }

  const addWidget = () => {
    const newWidget = {
      id: `widget${widgets.length + 1}`,
      type: "production", // Default to production, you can add a selection mechanism here
    }
    setWidgets([...widgets, newWidget])
  }

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-bold">Anpassbares Dashboard</h2>
        <Button onClick={addWidget}>
          <Plus className="mr-2 h-4 w-4" /> Widget hinzufügen
        </Button>
      </div>
      <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
        <SortableContext items={widgets.map((w) => w.id)} strategy={verticalListSortingStrategy}>
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {widgets.map((widget) => (
              <SortableItem key={widget.id} id={widget.id} type={widget.type} />
            ))}
          </div>
        </SortableContext>
      </DndContext>
    </div>
  )
}
