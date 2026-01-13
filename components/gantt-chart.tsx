"use client"

import { useEffect, useRef } from "react"
import Script from "next/script"

interface GanttTask {
  id: string
  text: string
  start_date: Date
  end_date: Date
  progress: number
  parent: string
  type: string
  machine: string
  details?: string
}

interface Order {
  id: string
  text: string
  start_date: Date
  end_date: Date
  progress: number
  parent: string
  type: string
  machine: string
  details?: string
  customer: string
  quantity: number
  cavities: number
  cycleTime: number
  tool: string
}

interface TimeScaleConfig {
  start: Date
  end: Date
  step: number
  unit: string
  format: string
}

// Update the GanttChartProps interface to include selectedOrderIds
interface GanttChartProps {
  tasks: GanttTask[]
  onUpdate: (tasks: GanttTask[]) => void
  onTaskClick: (taskId: string) => void
  onAddEntry: (machine: string, type: "maintenance" | "downtime") => void
  timeScaleConfig?: TimeScaleConfig
}

// Update the function signature to include selectedOrderIds
export function GanttChart({ tasks, onUpdate, onTaskClick, onAddEntry }: GanttChartProps) {
  const ganttContainerRef = useRef<HTMLDivElement>(null)
  const ganttInitializedRef = useRef(false)

  useEffect(() => {
    console.log("GanttChart tasks:", tasks)
  }, [tasks])

  // Initialize gantt when the script is loaded
  const handleGanttScriptLoad = () => {
    if (typeof window !== "undefined" && window.gantt && ganttContainerRef.current && !ganttInitializedRef.current) {
      const gantt = window.gantt

      gantt.config.date_format = "%Y-%m-%d %H:%i"
      gantt.config.drag_links = false
      gantt.config.drag_progress = true
      gantt.config.drag_resize = true
      gantt.config.drag_move = true

      // Configure columns
      gantt.config.columns = [
        { name: "text", label: "Maschine/Auftrag", tree: true, width: 200 },
        { name: "start_date", label: "Start", align: "center", width: 80 },
        { name: "end_date", label: "Ende", align: "center", width: 80 },
        {
          name: "add_entry",
          label: "+",
          width: 44,
          align: "center",
          template: (task: GanttTask) => {
            if (task.type === "project" && task.id.startsWith("machine_")) {
              return "<div class='gantt-add-entry' data-machine='" + task.id.split("_")[1] + "'>+</div>"
            }
            return ""
          },
        },
      ]

      // Custom template for task bars
      gantt.templates.task_text = (start: Date, end: Date, task: GanttTask) => (task.type === "task" ? task.text : "")

      // Custom template for task tooltips
      gantt.templates.tooltip_text = (start: Date, end: Date, task: GanttTask) => {
        if (task.type === "task") {
          return `<b>Auftrag:</b> ${task.text}<br/>
                <b>Start:</b> ${gantt.templates.tooltip_date_format(start)}<br/>
                <b>Ende:</b> ${gantt.templates.tooltip_date_format(end)}<br/>
                <b>Details:</b> ${task.details || "Keine Details verfügbar"}`
        }
        return task.text
      }

      gantt.attachEvent("onTaskClick", (id: string, e: MouseEvent) => {
        const task = gantt.getTask(id)
        if (task.type === "task") {
          onTaskClick(id)
        }
        return true
      })

      gantt.attachEvent("onGridHeaderClick", (column_id: string, e: MouseEvent) => {
        if (column_id === "add_entry") {
          const target = e.target as HTMLElement
          if (target.classList.contains("gantt-add-entry")) {
            const machine = target.getAttribute("data-machine")
            if (machine) {
              onAddEntry(machine, "maintenance")
            }
          }
        }
      })

      gantt.init(ganttContainerRef.current)
      ganttInitializedRef.current = true

      // Initial render with current tasks
      renderGanttTasks()
    }
  }

  // Modify the renderGanttTasks function to use getFilteredTasks
  const renderGanttTasks = () => {
    if (!window.gantt || !ganttInitializedRef.current) return

    const filteredTasks = tasks
    console.log("Rendering Gantt tasks:", filteredTasks)

    // Create a hierarchical structure
    const machineGroups = filteredTasks.reduce(
      (acc, task) => {
        if (!acc[task.machine]) {
          acc[task.machine] = {
            id: `machine_${task.machine}`,
            text: `Maschine ${task.machine}`,
            type: "project",
            open: true,
            children: {
              orders: {
                id: `orders_${task.machine}`,
                text: "Aufträge",
                type: "project",
                parent: `machine_${task.machine}`,
                open: true,
              },
              maintenance: {
                id: `maintenance_${task.machine}`,
                text: "Wartung",
                type: "project",
                parent: `machine_${task.machine}`,
                open: true,
              },
              downtime: {
                id: `downtime_${task.machine}`,
                text: "Ungeplant Stillstand",
                type: "project",
                parent: `machine_${task.machine}`,
                open: true,
              },
            },
          }
        }
        return acc
      },
      {} as Record<string, any>,
    )

    const groupedTasks = [
      ...Object.values(machineGroups),
      ...Object.values(machineGroups).flatMap((machine) => Object.values(machine.children)),
      ...filteredTasks.filter((task) => task.type !== "project"), // Only include non-project tasks
    ]

    console.log("Grouped tasks for Gantt:", groupedTasks)

    try {
      window.gantt.clearAll()
      window.gantt.parse({ data: groupedTasks })
      window.gantt.render()
    } catch (error) {
      console.error("Error rendering Gantt chart:", error)
    }
  }

  // Check if Gantt needs reinitialization on component mount
  useEffect(() => {
    const checkAndInitializeGantt = () => {
      if (typeof window !== "undefined" && window.gantt && ganttContainerRef.current) {
        // Check if the Gantt container is empty or if Gantt needs reinitialization
        const ganttExists = ganttContainerRef.current.querySelector(".gantt_container")

        if (!ganttExists || !ganttInitializedRef.current) {
          console.log("Reinitializing Gantt chart...")
          ganttInitializedRef.current = false
          handleGanttScriptLoad()
        } else if (tasks.length > 0) {
          // Gantt exists but might need task update
          renderGanttTasks()
        }
      }
    }

    // Small delay to ensure DOM is ready
    const timer = setTimeout(checkAndInitializeGantt, 100)
    return () => clearTimeout(timer)
  }, []) // Run only on mount

  // Update gantt when tasks change
  useEffect(() => {
    if (ganttInitializedRef.current) {
      renderGanttTasks()
    }
  }, [tasks])

  // Add event listener for drag events
  useEffect(() => {
    if (ganttInitializedRef.current && window.gantt) {
      window.gantt.attachEvent("onAfterTaskDrag", (id: string, mode: string) => {
        const updatedTask = window.gantt.getTask(id)
        const updatedTasks = tasks.map((task) =>
          task.id === id
            ? {
                ...task,
                start_date: updatedTask.start_date,
                end_date: updatedTask.end_date,
                progress: updatedTask.progress,
              }
            : task,
        )
        onUpdate(updatedTasks)
      })
    }
  }, [ganttInitializedRef.current, tasks, onUpdate])

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (window.gantt && ganttInitializedRef.current) {
        try {
          window.gantt.clearAll()
        } catch (error) {
          console.error("Error cleaning up Gantt:", error)
        }
        ganttInitializedRef.current = false
      }
    }
  }, [])

  return (
    <>
      <Script
        src="https://cdn.dhtmlx.com/gantt/edge/dhtmlxgantt.js"
        strategy="afterInteractive"
        onLoad={handleGanttScriptLoad}
      />
      <link rel="stylesheet" href="https://cdn.dhtmlx.com/gantt/edge/dhtmlxgantt.css" />

      <div ref={ganttContainerRef} style={{ width: "100%", height: "500px" }}>
        {(!ganttInitializedRef.current || !ganttContainerRef.current?.querySelector(".gantt_container")) && (
          <div className="flex items-center justify-center h-full">
            <div className="text-gray-500">Lade Gantt-Diagramm...</div>
          </div>
        )}
      </div>
    </>
  )
}
