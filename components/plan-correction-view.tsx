"use client"

import type React from "react"

import { useState, useEffect, useRef } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { toast } from "@/components/ui/use-toast"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { AlertTriangle } from "lucide-react"
import Script from "next/script"
import { useMachines } from "@/hooks/use-machines"
import { useOrders } from "@/hooks/use-orders"
import { useDataSource } from "@/hooks/use-data-source"
import { supabase } from "@/lib/supabase"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { useTools } from "@/hooks/use-tools"

interface Order {
  id: string
  text: string
  start_date: Date
  end_date: Date
  progress: number
  machine: string
  tool: string
  customer?: string // Add this line
  type?: string
  parent?: string
  order_name?: string
  open?: boolean
}

interface Conflict {
  machine: string
  orders: string[]
}

const PlanCorrectionView = () => {
  const { machines, loading: machinesLoading, error: machinesError } = useMachines()
  const { orders: dbOrders, loading: ordersLoading, error: ordersError } = useOrders()
  const { isUsingMockData } = useDataSource()
  const { tools, loading: toolsLoading, error: toolsError } = useTools()

  const loading = machinesLoading || ordersLoading || toolsLoading
  const error = machinesError || ordersError || toolsError

  // Map database orders to Gantt format
  const mapOrderToGantt = (order: any) => ({
    id: order.id,
    text: order.product || `[DEMO] Order ${order.id}`,
    start_date: new Date(order.planned_start || new Date()),
    end_date: new Date(order.planned_end || new Date()),
    progress: 0.5, // Default progress
    machine: order.machine_id || "[DEMO] M001",
    tool: order.tool_id || "[DEMO] WZ001",
  })

  const [timelineView, setTimelineView] = useState<"day" | "week" | "month" | "quarter" | "year">("day")
  const [orders, setOrders] = useState<Order[]>([])
  const [isSaving, setIsSaving] = useState(false)
  const [initialDataLoaded, setInitialDataLoaded] = useState(false)
  const [conflicts, setConflicts] = useState<Conflict[]>([])
  const [selectedMachineFixedTool, setSelectedMachineFixedTool] = useState<string | null>(null)

  // Function to detect conflicts/intersections
  const detectConflicts = () => {
    if (!window.gantt) return []

    const ganttTasks = window.gantt.serialize().data
    const tasksByMachine = new Map()
    const detectedConflicts: Conflict[] = []

    // Group tasks by machine
    ganttTasks.forEach((task: any) => {
      if (task.type === "project" || task.id.includes("placeholder")) return

      const machineId = task.parent
      if (!tasksByMachine.has(machineId)) {
        tasksByMachine.set(machineId, [])
      }
      tasksByMachine.get(machineId).push(task)
    })

    // Check for overlaps within each machine
    tasksByMachine.forEach((tasks: any[], machineId: string) => {
      const conflictingOrders: string[] = []

      for (let i = 0; i < tasks.length; i++) {
        for (let j = i + 1; j < tasks.length; j++) {
          const task1 = tasks[i]
          const task2 = tasks[j]

          const start1 = new Date(task1.start_date)
          const end1 = new Date(task1.end_date)
          const start2 = new Date(task2.start_date)
          const end2 = new Date(task2.end_date)

          // Check if there's an overlap
          if (start1 < end2 && start2 < end1) {
            if (!conflictingOrders.includes(task1.text)) {
              conflictingOrders.push(task1.text)
            }
            if (!conflictingOrders.includes(task2.text)) {
              conflictingOrders.push(task2.text)
            }
          }
        }
      }

      if (conflictingOrders.length > 0) {
        // Find machine name
        const machineTask = ganttTasks.find((t: any) => t.id === machineId)
        detectedConflicts.push({
          machine: machineTask ? machineTask.text : machineId,
          orders: conflictingOrders,
        })
      }
    })

    return detectedConflicts
  }

  // Update orders when machine and order data changes
  useEffect(() => {
    if (machines && dbOrders && machines.length > 0 && dbOrders.length > 0) {
      const processedOrders: Order[] = []

      // Group orders by machine
      const ordersByMachine = new Map()
      dbOrders.forEach((order) => {
        const machineId = order.machine_id
        if (!ordersByMachine.has(machineId)) {
          ordersByMachine.set(machineId, [])
        }
        ordersByMachine.get(machineId).push(order)
      })

      // Process each machine and its orders
      machines.forEach((machine) => {
        const machineId = machine.id
        const machineOrders = ordersByMachine.get(machineId) || []

        // Add machine as parent/project
        processedOrders.push({
          id: `machine_${machineId}`,
          text: machine.name || machine.id,
          start_date: new Date(),
          end_date: new Date(),
          progress: 0,
          machine: machine.name || machine.id,
          tool: "N/A",
          order_name: "Machine Group",
          type: "project",
          open: true,
        })

        if (machineOrders.length > 0) {
          // Sort orders by start date (earliest first)
          machineOrders.sort(
            (a: any, b: any) => new Date(a.planned_start).getTime() - new Date(b.planned_start).getTime(),
          )

          // Add orders as children of the machine
          machineOrders.forEach((order: any) => {
            processedOrders.push({
              id: order.id,
              text: order.product || `Order ${order.id}`,
              start_date: new Date(order.planned_start || new Date()),
              end_date: new Date(order.planned_end || new Date()),
              progress: order.target_quantity > 0 ? (order.actual_quantity || 0) / order.target_quantity : 0,
              machine: machine.name || machine.id,
              tool: order.tool_id || "N/A",
              order_name: order.product || `Order ${order.id}`,
              type: "task",
              parent: `machine_${machineId}`,
            })
          })
        } else {
          // Add placeholder task for machines with no orders
          processedOrders.push({
            id: `machine_${machineId}_placeholder`,
            text: "No orders",
            start_date: new Date(),
            end_date: new Date(Date.now() + 86400000),
            progress: 0,
            machine: machine.name || machine.id,
            tool: "N/A",
            order_name: "No orders",
            type: "task",
            parent: `machine_${machineId}`,
          })
        }
      })

      setOrders(processedOrders)
      setInitialDataLoaded(true)
    } else {
      setOrders([])
    }
  }, [machines, dbOrders])

  const [ganttInitialized, setGanttInitialized] = useState(false)
  const ganttContainerRef = useRef<HTMLDivElement>(null)
  const formRef = useRef<HTMLFormElement>(null)

  useEffect(() => {
    // Initialize gantt when the script is loaded
    if (typeof window !== "undefined" && window.gantt && !ganttInitialized && ganttContainerRef.current) {
      const gantt = window.gantt

      gantt.config.date_format = "%Y-%m-%d %H:%i"
      gantt.config.drag_links = false
      gantt.config.drag_progress = false
      gantt.config.drag_resize = true
      gantt.config.drag_move = true

      // Configure Gantt for hierarchical display
      gantt.config.columns = [{ name: "text", label: "Maschine/Auftrag", tree: true, width: 250 }]
      gantt.config.grid_width = 250

      // Enable tree structure
      gantt.config.order_branch = true
      gantt.config.order_branch_free = true

      // Update state after any task change and check for conflicts
      gantt.attachEvent("onAfterTaskUpdate", (id: string, item: any) => {
        if (item.type === "project") return

        // Update state for all affected tasks
        setOrders((prevOrders) => {
          const updatedOrders = prevOrders.map((order) => {
            // Check if this order was updated in the gantt
            try {
              const ganttTask = gantt.getTask(order.id)
              if (ganttTask && ganttTask.type === "task") {
                return {
                  ...order,
                  start_date: new Date(ganttTask.start_date),
                  end_date: new Date(ganttTask.end_date),
                }
              }
            } catch (e) {
              // Task might not exist in gantt anymore
            }
            return order
          })
          return updatedOrders
        })

        // Check for conflicts after a short delay to allow gantt to update
        setTimeout(() => {
          const detectedConflicts = detectConflicts()
          setConflicts(detectedConflicts)
        }, 100)
      })

      // Add these lines
      gantt.config.scroll_size = 20 // Height of the scrollbar
      gantt.config.show_chart = true
      gantt.config.show_grid = true
      gantt.config.grid_width = 200 // Match the width of the machine column

      // Configure multi-level timeline scales based on view
      if (timelineView === "day") {
        gantt.config.scales = [
          {
            unit: "month",
            step: 1,
            format: "%F %Y", // Full month name and year
          },
          {
            unit: "day",
            step: 1,
            format: "%d", // Just the day number
          },
        ]
        gantt.config.min_column_width = 30
      } else if (timelineView === "week") {
        gantt.config.scales = [
          {
            unit: "month",
            step: 1,
            format: "%F %Y", // Full month name and year
          },
          {
            unit: "week",
            step: 1,
            format: "KW %W", // Week number
          },
        ]
        gantt.config.min_column_width = 80
      } else if (timelineView === "quarter") {
        gantt.config.scales = [
          {
            unit: "year",
            step: 1,
            format: "%Y", // Year
          },
          {
            unit: "quarter",
            step: 1,
            format: "Q%q", // Quarter number
          },
        ]
        gantt.config.min_column_width = 150
      } else if (timelineView === "year") {
        gantt.config.scales = [
          {
            unit: "year",
            step: 1,
            format: "%Y", // Year
          },
        ]
        gantt.config.min_column_width = 200
      } else {
        gantt.config.scales = [
          {
            unit: "month",
            step: 1,
            format: "%F %Y", // Full month name and year
          },
        ]
        gantt.config.min_column_width = 120
      }

      // Make columns smaller
      gantt.config.min_column_width = 30
      gantt.config.scale_height = 50 // Height for both scale levels

      // Custom template for task bars - don't show text for project items
      gantt.templates.task_text = (start: Date, end: Date, task: any) => {
        if (task.type === "project") return ""
        return `${task.order_name} | Werkzeug: ${task.tool} | ${(task.progress * 100).toFixed(0)}%`
      }

      // Custom template for task tooltips
      gantt.templates.tooltip_text = (start: Date, end: Date, task: any) => {
        if (task.type === "project") {
          return `<b>Maschine:</b> ${task.text}`
        }
        return `<b>Maschine:</b> ${task.machine}<br/>
        <b>Auftrag:</b> ${task.order_name}<br/>
        <b>Werkzeug:</b> ${task.tool}<br/>
        <b>Start:</b> ${gantt.templates.tooltip_date_format(start)}<br/>
        <b>Ende:</b> ${gantt.templates.tooltip_date_format(end)}<br/>
        <b>Fortschritt:</b> ${(task.progress * 100).toFixed(0)}%`
      }

      gantt.init(ganttContainerRef.current)

      // Set initial scroll position to the left
      gantt.scrollTo(0, 0)

      gantt.parse({ data: orders })

      // Scroll to the left after data is loaded
      setTimeout(() => {
        gantt.scrollTo(0, 0)
      }, 100)

      gantt.attachEvent("onBeforeTaskUpdate", (id: string, task: any) => {
        return true // Allow all updates - no conflict prevention
      })

      gantt.attachEvent("onAfterTaskAdd", (id: string, item: Order) => {
        setOrders((prevOrders) => [...prevOrders, item])
      })

      setGanttInitialized(true)
    }
  }, [orders, ganttInitialized, timelineView])

  // Only reload Gantt data on initial load, not on every state change
  useEffect(() => {
    if (ganttInitialized && window.gantt && initialDataLoaded && orders.length > 0) {
      window.gantt.clearAll()
      window.gantt.parse({ data: orders })

      // Check for conflicts after loading
      setTimeout(() => {
        const detectedConflicts = detectConflicts()
        setConflicts(detectedConflicts)

        // Ensure scroll position is at the left
        if (window.gantt) {
          window.gantt.scrollTo(0, 0)
        }
      }, 200)
    }
  }, [ganttInitialized, initialDataLoaded])

  useEffect(() => {
    if (ganttInitialized && window.gantt) {
      const gantt = window.gantt

      // Update scales based on timeline view
      if (timelineView === "day") {
        gantt.config.scales = [
          {
            unit: "month",
            step: 1,
            format: "%F %Y",
          },
          {
            unit: "day",
            step: 1,
            format: "%d",
          },
        ]
        gantt.config.min_column_width = 30
      } else if (timelineView === "week") {
        gantt.config.scales = [
          {
            unit: "month",
            step: 1,
            format: "%F %Y",
          },
          {
            unit: "week",
            step: 1,
            format: "KW %W",
          },
        ]
        gantt.config.min_column_width = 80
      } else if (timelineView === "quarter") {
        gantt.config.scales = [
          {
            unit: "year",
            step: 1,
            format: "%Y",
          },
          {
            unit: "quarter",
            step: 1,
            format: "Q%q",
          },
        ]
        gantt.config.min_column_width = 150
      } else if (timelineView === "year") {
        gantt.config.scales = [
          {
            unit: "year",
            step: 1,
            format: "%Y",
          },
        ]
        gantt.config.min_column_width = 200
      } else {
        gantt.config.scales = [
          {
            unit: "month",
            step: 1,
            format: "%F %Y",
          },
        ]
        gantt.config.min_column_width = 120
      }

      gantt.render()
    }
  }, [timelineView, ganttInitialized])

  const handleMachineChange = (machineId: string) => {
    const selectedMachine = machines.find((m) => m.id === machineId)
    if (selectedMachine && selectedMachine.fixed_tool_id) {
      setSelectedMachineFixedTool(selectedMachine.fixed_tool_id)
    } else {
      setSelectedMachineFixedTool(null)
    }
  }

  const handleAddOrder = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const formData = new FormData(e.currentTarget)

    try {
      const supabaseClient = supabase()
      if (!supabaseClient) {
        throw new Error("Supabase client not available")
      }

      // Get the selected machine and tool IDs directly from the form
      const machineId = formData.get("machine") as string
      const toolId = formData.get("tool") as string

      // Create order data for database
      const orderData = {
        product: formData.get("orderName") as string,
        machine_id: machineId, // Use the ID directly
        tool_id: toolId, // Use the ID directly
        customer: formData.get("customer") as string,
        planned_start: new Date(formData.get("startDate") as string).toISOString(),
        planned_end: new Date(formData.get("endDate") as string).toISOString(),
        delivery_date: new Date(formData.get("deliveryDate") as string).toISOString(),
        status: machineId ? "planning" : "new",
        target_quantity: Number.parseInt(formData.get("quantity") as string) || 1,
        actual_quantity: 0,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      }

      // Insert into database
      const { data, error } = await supabaseClient.from("orders").insert([orderData]).select().single()

      if (error) {
        console.error("Error inserting order:", error)
        throw error
      }

      // Find machine and tool names for display
      const machineName = machines.find((m) => m.id === machineId)?.name || machineId
      const toolName = tools.find((t) => t.id === toolId)?.name || toolId

      // Create order for local state (Gantt chart)
      const newOrder: Order = {
        id: data.id,
        text: formData.get("orderName") as string,
        start_date: new Date(formData.get("startDate") as string),
        end_date: new Date(formData.get("endDate") as string),
        progress: 0,
        machine: machineName,
        tool: toolName,
        customer: formData.get("customer") as string,
        order_name: formData.get("orderName") as string,
      }

      setOrders([...orders, newOrder])

      toast({
        title: "Auftrag hinzugefügt",
        description: `${newOrder.text} wurde erfolgreich in die Datenbank gespeichert.`,
      })

      // Reset form
      if (formRef.current) {
        formRef.current.reset()
      }
    } catch (error: any) {
      console.error("Error adding order:", error)
      toast({
        title: "Fehler",
        description: `Fehler beim Hinzufügen des Auftrags: ${error.message}`,
        variant: "destructive",
      })
    }
  }

  const handleSaveChanges = async () => {
    try {
      setIsSaving(true)

      // Get the current data directly from the Gantt chart

      if (!window.gantt) {
        throw new Error("Gantt chart not available")
      }

      // Get all tasks from the Gantt chart directly
      const ganttTasks = window.gantt.serialize().data

      const supabaseClient = supabase()
      if (!supabaseClient) {
        throw new Error("Supabase client not available")
      }

      const updates = []

      // Process each task from the Gantt chart
      for (const task of ganttTasks) {
        // Skip placeholder orders and project items
        if (task.id.includes("placeholder") || task.type === "project") continue

        // Parse dates properly to avoid timezone conversion
        // Gantt dates come as "YYYY-MM-DD HH:mm" format
        const parseGanttDate = (dateStr: string) => {
          const [datePart] = dateStr.split(" ")
          return new Date(datePart + "T00:00:00.000Z")
        }

        const startDate = parseGanttDate(task.start_date)
        const endDate = parseGanttDate(task.end_date)

        const updateData = {
          planned_start: startDate.toISOString(),
          planned_end: endDate.toISOString(),
          updated_at: new Date().toISOString(),
        }

        const { error } = await supabaseClient.from("orders").update(updateData).eq("id", task.id)

        if (error) {
          console.error(`Error updating order ${task.id}:`, error)
          throw error
        }

        updates.push(task.id)
      }

      toast({
        title: "Änderungen gespeichert",
        description: `${updates.length} Aufträge wurden erfolgreich aktualisiert.`,
      })
    } catch (error: any) {
      console.error("Error saving changes:", error)
      toast({
        title: "Fehler",
        description: `Fehler beim Speichern der Änderungen: ${error.message}`,
        variant: "destructive",
      })
    } finally {
      setIsSaving(false)
    }
  }

  return (
    <>
      <Script src="https://cdn.dhtmlx.com/gantt/edge/dhtmlxgantt.js" strategy="afterInteractive" />
      <link rel="stylesheet" href="https://cdn.dhtmlx.com/gantt/edge/dhtmlxgantt.css" />
      <style jsx global>{`
.gantt_task_bg {
  overflow-x: auto;
}
.gantt_hor_scroll {
  margin-left: 0; /* Move scrollbar back to left edge */
  width: 100%; /* Full width to ensure scrollbar is fully visible */
}
/* Ensure the gantt container allows scrolling */
.gantt-container {
  position: relative;
}
`}</style>

      <Card className="w-full">
        <CardHeader>
          <CardTitle>Plankorrektur</CardTitle>
        </CardHeader>
        <CardContent>
          {loading && (
            <div className="flex justify-center items-center py-8">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-gray-900"></div>
              <span className="ml-2">Lade Maschinen und Aufträge...</span>
            </div>
          )}

          {error && (
            <div className="bg-red-50 border border-red-200 rounded-md p-4 mb-4">
              <div className="flex">
                <div className="ml-3">
                  <h3 className="text-sm font-medium text-red-800">Fehler beim Laden der Maschinen oder Aufträge</h3>
                  <div className="mt-2 text-sm text-red-700">
                    <p>{error}</p>
                  </div>
                  <div className="mt-4">
                    <button
                      onClick={() => window.location.reload()}
                      className="bg-red-100 px-2 py-1 rounded text-red-800 hover:bg-red-200"
                    >
                      Seite neu laden
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}

          {isUsingMockData && (
            <div className="bg-yellow-50 border border-yellow-200 rounded-md p-4 mb-4">
              <div className="flex">
                <div className="ml-3">
                  <h3 className="text-sm font-medium text-yellow-800">Demo-Modus</h3>
                  <div className="mt-1 text-sm text-yellow-700">
                    <p>Es werden Beispieldaten angezeigt. Verbinden Sie sich mit der Datenbank für echte Daten.</p>
                  </div>
                </div>
              </div>
            </div>
          )}

          {conflicts.length > 0 && (
            <Alert className="mb-4 border-orange-200 bg-orange-50">
              <AlertTriangle className="h-4 w-4 text-orange-600" />
              <AlertDescription className="text-orange-800">
                <strong>Warnung: Überschneidende Aufträge erkannt!</strong>
                <div className="mt-2">
                  {conflicts.map((conflict, index) => (
                    <div key={index} className="mb-1">
                      <strong>{conflict.machine}:</strong> {conflict.orders.join(", ")}
                    </div>
                  ))}
                </div>
              </AlertDescription>
            </Alert>
          )}

          <div className="mb-4">
            <form
              ref={formRef}
              onSubmit={handleAddOrder}
              className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4"
            >
              <div>
                <Label htmlFor="machine">Maschine</Label>
                <Select name="machine" required onValueChange={handleMachineChange}>
                  <SelectTrigger>
                    <SelectValue placeholder="Maschine auswählen" />
                  </SelectTrigger>
                  <SelectContent>
                    {machines.map((machine) => (
                      <SelectItem key={machine.id} value={machine.id}>
                        {machine.name || machine.id}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label htmlFor="tool">Werkzeug</Label>
                {selectedMachineFixedTool ? (
                  <div className="p-2 border rounded bg-gray-50">
                    <span className="text-sm text-gray-600">
                      Festes Werkzeug:{" "}
                      {tools.find((t) => t.id === selectedMachineFixedTool)?.product || selectedMachineFixedTool}
                    </span>
                    <input type="hidden" name="tool" value={selectedMachineFixedTool} />
                  </div>
                ) : (
                  <Select name="tool" required>
                    <SelectTrigger>
                      <SelectValue placeholder="Werkzeug auswählen" />
                    </SelectTrigger>
                    <SelectContent>
                      {tools.map((tool) => (
                        <SelectItem key={tool.id} value={tool.id}>
                          {tool.product || tool.id}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}
              </div>
              <div>
                <Label htmlFor="customer">Kunde</Label>
                <Input id="customer" name="customer" placeholder="Kundenname" required />
              </div>
              <div>
                <Label htmlFor="quantity">Menge</Label>
                <Input id="quantity" name="quantity" type="number" placeholder="Anzahl" min="1" required />
              </div>
              <div>
                <Label htmlFor="orderName">Auftrag</Label>
                <Input id="orderName" name="orderName" placeholder="Neuer Auftrag" required />
              </div>
              <div>
                <Label htmlFor="startDate">Startdatum</Label>
                <Input id="startDate" name="startDate" type="date" required />
              </div>
              <div>
                <Label htmlFor="endDate">Enddatum</Label>
                <Input id="endDate" name="endDate" type="date" required />
              </div>
              <div>
                <Label htmlFor="deliveryDate">Lieferdatum</Label>
                <Input id="deliveryDate" name="deliveryDate" type="date" required />
              </div>
              <div className="flex items-end">
                <Button type="submit" className="w-full">
                  Auftrag hinzufügen
                </Button>
              </div>
            </form>
          </div>
          <div ref={ganttContainerRef} className="w-full h-[500px] bg-white gantt-container"></div>
          <div className="mt-4 mb-4 flex justify-between items-center">
            <div className="flex items-center space-x-4">
              <Label htmlFor="timeline-toggle">Timeline-Ansicht:</Label>
              <div className="flex items-center space-x-2">
                <Button
                  type="button"
                  variant={timelineView === "day" ? "default" : "outline"}
                  size="sm"
                  onClick={() => setTimelineView("day")}
                >
                  Tage
                </Button>
                <Button
                  type="button"
                  variant={timelineView === "week" ? "default" : "outline"}
                  size="sm"
                  onClick={() => setTimelineView("week")}
                >
                  Wochen
                </Button>
                <Button
                  type="button"
                  variant={timelineView === "month" ? "default" : "outline"}
                  size="sm"
                  onClick={() => setTimelineView("month")}
                >
                  Monate
                </Button>
                <Button
                  type="button"
                  variant={timelineView === "quarter" ? "default" : "outline"}
                  size="sm"
                  onClick={() => setTimelineView("quarter")}
                >
                  Quartale
                </Button>
                <Button
                  type="button"
                  variant={timelineView === "year" ? "default" : "outline"}
                  size="sm"
                  onClick={() => setTimelineView("year")}
                >
                  Jahre
                </Button>
              </div>
            </div>
          </div>
          <div className="mt-4 flex justify-end">
            <Button disabled={isSaving || conflicts.length > 0} onClick={handleSaveChanges}>
              {isSaving ? (
                <>
                  <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-gray-900 mr-2"></div>
                  Speichern...
                </>
              ) : (
                "Änderungen speichern"
              )}
            </Button>
          </div>
        </CardContent>
      </Card>
    </>
  )
}

export default PlanCorrectionView
