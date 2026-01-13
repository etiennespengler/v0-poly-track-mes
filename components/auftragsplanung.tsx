"use client"

import { useState, useEffect } from "react"
import { SelectItem } from "@/components/ui/select"
import { Select, SelectTrigger, SelectValue, SelectContent } from "@/components/ui/select"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Checkbox } from "@/components/ui/checkbox"
import { toast } from "@/components/ui/use-toast"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { GanttChart } from "@/components/gantt-chart"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog"
import { Label } from "@/components/ui/label"
import { useOrders } from "@/hooks/use-orders"
import { useMachines } from "@/hooks/use-machines"
import { assignOrderToMachineAndTool } from "@/app/actions/thingsboard-actions" // Import the new action

interface Order {
  id: string
  customer: string
  product: string
  quantity: number
  actualQuantity: number // Added actualQuantity here
  dueDate: string
  status: string
  machine: string | null // Allow null for no machine
  tool: string
  cavities: number
  specifications: string
  cycleTime: number
  startDate: string
  endDate: string
}

interface GanttTask {
  id: string
  text: string
  start_date: Date
  end_date: Date
  progress: number
  machine: string
  parent: string
  type: string
  details?: string
}

interface MaintenanceEntry {
  id: string
  machine: string
  description: string
  startDate: string
  endDate: string
}

interface DowntimeEntry {
  id: string
  machine: string
  reason: string
  startDate: string
  endDate: string
}

interface TimeScaleConfig {
  unit: string
  step: number
  date: string
  scale_height: number
  subscales: Array<{
    unit: string
    step: number
    date: string
  }>
}

interface GanttChartProps {
  tasks: GanttTask[]
  onUpdate: (tasks: GanttTask[]) => void
  onTaskClick: (taskId: string) => void
  onAddEntry: (machine: string, type: "maintenance" | "downtime") => void
  timeScaleConfig?: TimeScaleConfig
}

const initialOrders: Order[] = []

export default function Auftragsplanung() {
  const [orders, setOrders] = useState<Order[]>([])
  const [ganttTasks, setGanttTasks] = useState<GanttTask[]>([])
  const [selectedOrders, setSelectedOrders] = useState<string[]>([])
  const [kiInstructions, setKiInstructions] = useState("")
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null)
  const [isDialogOpen, setIsDialogOpen] = useState(false)
  const [editedOrder, setEditedOrder] = useState<Order | null>(null)
  const [maintenanceEntries, setMaintenanceEntries] = useState<MaintenanceEntry[]>([])
  const [downtimeEntries, setDowntimeEntries] = useState<DowntimeEntry[]>([])
  const [isAddEntryDialogOpen, setIsAddEntryDialogOpen] = useState(false)
  const [newEntry, setNewEntry] = useState<MaintenanceEntry | DowntimeEntry | null>(null)
  const [entryType, setEntryType] = useState<"maintenance" | "downtime">("maintenance")
  const [timelineView, setTimelineView] = useState<"day" | "week" | "month" | "quarter" | "year">("day")

  const { orders: dbOrders, loading, error, usingMockData, updateOrder, refetch } = useOrders()
  const { machines: dbMachines, loading: machinesLoading, error: machinesError } = useMachines()

  // Map database orders to local format
  useEffect(() => {
    const mappedOrders = dbOrders.map((dbOrder) => ({
      id: String(dbOrder.id),
      customer: String(dbOrder.customer),
      product: String(dbOrder.product),
      quantity: Number(dbOrder.target_quantity) || 0, // Use target_quantity
      actualQuantity: Number(dbOrder.actual_quantity) || 0, // Mapped actual_quantity here
      dueDate: dbOrder.delivery_date
        ? String(dbOrder.delivery_date).split("T")[0]
        : new Date().toISOString().split("T")[0],
      status: String(dbOrder.status || "new"),
      machine: dbOrder.machine_id ? String(dbOrder.machine_id) : null, // Set to null if no machine_id
      tool: String(dbOrder.tool_id || "[DEMO] WZ001"),
      cavities: 4, // Default value since not in DB schema
      specifications: `${dbOrder.product} - Menge: ${dbOrder.quantity}`,
      cycleTime: 15, // Default value since not in DB schema
      startDate: dbOrder.planned_start
        ? String(dbOrder.planned_start).split("T")[0]
        : new Date().toISOString().split("T")[0],
      endDate: dbOrder.planned_end ? String(dbOrder.planned_end).split("T")[0] : new Date().toISOString().split("T")[0],
    }))
    setOrders(mappedOrders)
  }, [dbOrders])

  useEffect(() => {
    const tasks: GanttTask[] = [
      ...orders
        .map((order) => {
          const startDate = new Date(order.startDate)
          const endDate = new Date(order.endDate)
          if (isNaN(startDate.getTime()) || isNaN(endDate.getTime()) || startDate >= endDate) {
            console.error(`Invalid dates for order ${order.id}:`, order.startDate, order.endDate)
            return null
          }
          return {
            id: order.id,
            text: `${order.id} - ${order.product}`,
            start_date: startDate,
            end_date: endDate,
            progress: 0,
            machine: order.machine || "unassigned", // Use a placeholder for Gantt if null
            parent: `orders_${order.machine || "unassigned"}`,
            type: "task",
            details: `Kunde: ${order.customer}, Menge: ${order.quantity}, Werkzeug: ${order.tool}`,
          }
        })
        .filter((task): task is GanttTask => task !== null),
      ...maintenanceEntries.map((entry) => ({
        id: `maintenance_${entry.id}`,
        text: `Wartung: ${entry.description}`,
        start_date: new Date(entry.startDate),
        end_date: new Date(entry.endDate),
        progress: 0,
        machine: entry.machine,
        parent: `maintenance_${entry.machine}`,
        type: "task",
      })),
      ...downtimeEntries.map((entry) => ({
        id: `downtime_${entry.id}`,
        text: `Stillstand: ${entry.reason}`,
        start_date: new Date(entry.startDate),
        end_date: new Date(entry.endDate),
        progress: 0,
        machine: entry.machine,
        parent: `downtime_${entry.machine}`,
        type: "task",
      })),
    ]
    setGanttTasks(tasks)
  }, [orders, maintenanceEntries, downtimeEntries])

  // Add this useEffect after the other useEffect hooks
  useEffect(() => {
    // This effect will run when timelineView changes
    if (typeof window !== "undefined" && window.gantt) {
      console.log("Updating Gantt timeline view to:", timelineView)

      // Clear existing scales
      window.gantt.config.scales = []

      // Configure scales based on timelineView
      switch (timelineView) {
        case "day":
          window.gantt.config.scales = [
            { unit: "month", step: 1, format: "%F %Y" },
            { unit: "day", step: 1, format: "%d" },
          ]
          break
        case "week":
          window.gantt.config.scales = [
            { unit: "month", step: 1, format: "%F %Y" },
            { unit: "week", step: 1, format: "W%W" },
          ]
          break
        case "month":
          window.gantt.config.scales = [{ unit: "month", step: 1, format: "%F %Y" }]
          break
        case "quarter":
          window.gantt.config.scales = [
            { unit: "year", step: 1, format: "%Y" },
            { unit: "quarter", step: 1, format: "Q%q" },
          ]
          break
        case "year":
          window.gantt.config.scales = [{ unit: "year", step: 1, format: "%Y" }]
          break
      }

      // Force gantt to redraw with new configuration
      if (window.gantt.render) {
        window.gantt.render()
      }
    }
  }, [timelineView])

  const handleOrderSelect = (orderId: string) => {
    setSelectedOrders((prev) => (prev.includes(orderId) ? prev.filter((id) => id !== orderId) : [...prev, orderId]))
  }

  const handleGanttUpdate = (updatedTasks: GanttTask[]) => {
    setGanttTasks(updatedTasks)
    // Update orders based on Gantt tasks
    setOrders((prevOrders) =>
      prevOrders.map((order) => {
        const updatedTask = updatedTasks.find((task) => task.id === order.id)
        if (updatedTask && updatedTask.start_date && updatedTask.end_date) {
          return {
            ...order,
            startDate: updatedTask.start_date.toISOString().split("T")[0],
            endDate: updatedTask.end_date.toISOString().split("T")[0],
            status: "Geplant",
          }
        }
        return order
      }),
    )
  }

  const handleSimulationStart = () => {
    toast({
      title: "Simulation gestartet",
      description: `Simulation für ${selectedOrders.length} Aufträge mit KI-Anweisungen gestartet.`,
    })
  }

  const handlePlanningAdoption = () => {
    toast({
      title: "Planung übernommen",
      description: "Die KI-generierte Planung wurde übernommen.",
    })
  }

  const handleEditOrder = (order: Order) => {
    setSelectedOrder(order)
    setEditedOrder({ ...order })
    setIsDialogOpen(true)
    console.log("Opening dialog for order:", order.id)
    console.log("Initial editedOrder.machine:", order.machine)
  }

  const handleTaskClick = (taskId: string) => {
    const order = orders.find((o) => o.id === taskId)
    if (order) {
      handleEditOrder(order)
    }
  }

  const handleSaveOrder = async () => {
    if (editedOrder) {
      try {
        // Call the server action to assign the machine and send attributes to ThingsBoard
        const result = await assignOrderToMachineAndTool(
          editedOrder.id,
          editedOrder.machine,
          editedOrder.tool, // Pass toolId
          editedOrder.startDate, // Pass plannedStart
          editedOrder.endDate, // Pass plannedEnd
        )

        if (result.success) {
          // Update local state with the data returned from the server action
          setOrders(orders.map((order) => (order.id === editedOrder.id ? result.data : order)))
          toast({
            title: "Auftrag aktualisiert",
            description: `Auftrag ${editedOrder.id} wurde erfolgreich gespeichert und ThingsBoard aktualisiert.`,
          })
        } else {
          toast({
            title: "Fehler beim Speichern",
            description: `Die Änderungen konnten nicht gespeichert werden: ${result.error}`,
            variant: "destructive",
          })
        }

        setIsDialogOpen(false)
      } catch (error) {
        console.error("Error updating order:", error)
        toast({
          title: "Fehler beim Speichern",
          description: "Ein unerwarteter Fehler ist aufgetreten.",
          variant: "destructive",
        })
      }
    }
  }

  const handleAddEntry = (machine: string, type: "maintenance" | "downtime") => {
    setEntryType(type)
    const currentDate = new Date().toISOString().split("T")[0]
    setNewEntry({
      id: `${type}_${Date.now()}`,
      machine,
      description: type === "maintenance" ? "" : undefined,
      reason: type === "downtime" ? "" : undefined,
      startDate: currentDate,
      endDate: currentDate,
    } as MaintenanceEntry | DowntimeEntry)
    setIsAddEntryDialogOpen(true)
  }

  const handleSaveEntry = () => {
    if (newEntry) {
      const startDate = new Date(newEntry.startDate)
      const endDate = new Date(newEntry.endDate)
      if (isNaN(startDate.getTime()) || isNaN(endDate.getTime()) || startDate >= endDate) {
        toast({
          title: "Ungültige Daten",
          description: "Bitte überprüfen Sie Start- und Enddatum.",
          variant: "destructive",
        })
        return
      }
      if (entryType === "maintenance") {
        setMaintenanceEntries([...maintenanceEntries, newEntry as MaintenanceEntry])
      } else {
        setDowntimeEntries([...downtimeEntries, newEntry as DowntimeEntry])
      }
      setIsAddEntryDialogOpen(false)
      toast({
        title: `${entryType === "maintenance" ? "Wartung" : "Stillstand"} hinzugefügt`,
        description: `Neuer Eintrag wurde erfolgreich hinzugefügt.`,
      })
    }
  }

  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-bold">Auftragsplanung</h1>

      <div className="space-y-6">
        <div>
          <Card className="mb-6">
            <CardHeader>
              <CardTitle>Auftragsübersicht</CardTitle>
            </CardHeader>
            <CardContent>
              {loading ? (
                <div className="flex items-center justify-center p-8">
                  <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-gray-900"></div>
                  <span className="ml-2">Lade Aufträge...</span>
                </div>
              ) : error ? (
                <div className="bg-yellow-50 border border-yellow-200 rounded-md p-4 mb-4">
                  <p className="text-yellow-800">{error}</p>
                  <Button onClick={refetch} className="mt-2" size="sm">
                    Erneut versuchen
                  </Button>
                </div>
              ) : null}

              {usingMockData && (
                <div className="bg-blue-50 border border-blue-200 rounded-md p-4 mb-4">
                  <p className="text-blue-800">
                    📊 Demo-Modus: Es werden Beispieldaten angezeigt. Konfigurieren Sie Ihre Datenbankverbindung für
                    echte Daten.
                  </p>
                </div>
              )}

              <div className="flex items-center justify-between mb-4">
                <span className="text-sm text-gray-600">
                  {orders.length} Aufträge {usingMockData ? "(Demo-Daten)" : "(Datenbank)"}
                </span>
                <Button onClick={refetch} variant="outline" size="sm">
                  Aktualisieren
                </Button>
              </div>

              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-[50px]">Auswahl</TableHead>
                    <TableHead>Auftrag ID</TableHead>
                    <TableHead>Kunde</TableHead>
                    <TableHead>Produkt</TableHead>
                    <TableHead>Menge (Soll)</TableHead>
                    <TableHead>Menge (Ist)</TableHead>
                    <TableHead>Start</TableHead>
                    <TableHead>Ende</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="w-[100px]">Aktionen</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {orders.map((order) => (
                    <TableRow key={order.id}>
                      <TableCell>
                        <Checkbox
                          checked={selectedOrders.includes(order.id)}
                          onCheckedChange={() => handleOrderSelect(order.id)}
                        />
                      </TableCell>
                      <TableCell>{String(order.id)}</TableCell>
                      <TableCell>{String(order.customer)}</TableCell>
                      <TableCell>{String(order.product)}</TableCell>
                      <TableCell>{String(order.quantity)}</TableCell>
                      <TableCell>{String(order.actualQuantity)}</TableCell>
                      <TableCell>{String(order.startDate)}</TableCell>
                      <TableCell>{String(order.endDate)}</TableCell>
                      <TableCell>{String(order.status)}</TableCell>
                      <TableCell>
                        <Button variant="outline" size="sm" onClick={() => handleEditOrder(order)}>
                          Maschine zuweisen
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Gantt-Diagramm</CardTitle>
            </CardHeader>
            <CardContent>
              {selectedOrders.length > 0 ? (
                <>
                  <div className="mb-4 flex justify-between items-center">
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
                  <GanttChart
                    key={`gantt-${selectedOrders.join("-")}-${timelineView}-${Date.now()}`}
                    tasks={ganttTasks.filter(
                      (task) =>
                        // Include tasks that are directly related to selected orders
                        selectedOrders.includes(task.id) ||
                        // Include maintenance and downtime entries for machines with selected orders
                        ((task.id.startsWith("maintenance_") || task.id.startsWith("downtime_")) &&
                          selectedOrders.some((orderId) => {
                            const order = orders.find((o) => o.id === orderId)
                            return order && task.machine === order.machine
                          })),
                    )}
                    onUpdate={handleGanttUpdate}
                    onTaskClick={handleTaskClick}
                    onAddEntry={handleAddEntry}
                    timeScaleConfig={{
                      unit: "day",
                      step: 1,
                      date: "%d",
                      scale_height: 60,
                      subscales: [],
                    }}
                  />
                </>
              ) : (
                <div className="flex items-center justify-center p-8 text-gray-500">
                  <p>Wählen Sie mindestens einen Auftrag aus, um das Gantt-Diagramm anzuzeigen.</p>
                </div>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>KI-Assistent für Planung</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div>
                  <h3 className="text-lg font-semibold mb-2">Ausgewählte Aufträge:</h3>
                  <ul>
                    {selectedOrders.map((orderId) => (
                      <li key={orderId}>{String(orderId)}</li>
                    ))}
                  </ul>
                </div>
                <div>
                  <label htmlFor="ki-instructions" className="block text-sm font-medium text-gray-700">
                    Zusätzliche Anweisungen für KI:
                  </label>
                  <Input
                    id="ki-instructions"
                    value={kiInstructions}
                    onChange={(e) => setKiInstructions(e.target.value)}
                    placeholder="Geben Sie hier zusätzliche Anweisungen ein..."
                    className="mt-1"
                  />
                </div>
                <div className="flex space-x-2">
                  <Button onClick={handleSimulationStart}>Simulation starten</Button>
                  <Button onClick={handlePlanningAdoption}>Planung übernehmen</Button>
                </div>
                <div>
                  <h3 className="text-lg font-semibold mb-2">KI-Feedback:</h3>
                  <p className="text-gray-600">Hier wird das Feedback der KI angezeigt.</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>

      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Maschine zuweisen</DialogTitle>
          </DialogHeader>
          {editedOrder && (
            <div className="grid grid-cols-1 gap-4">
              <div>
                <strong>Auftrag ID:</strong> {String(editedOrder.id)}
              </div>
              <div>
                <strong>Kunde:</strong> {String(editedOrder.customer)}
              </div>
              <div>
                <strong>Produkt:</strong> {String(editedOrder.product)}
              </div>
              <div>
                <strong>Menge (Soll):</strong> {String(editedOrder.quantity)}
              </div>
              <div>
                <strong>Menge (Ist):</strong> {String(editedOrder.actualQuantity)}
              </div>
              <div>
                <Label htmlFor="machine" className="font-bold">
                  Maschine:
                </Label>
                {/* Debugging logs */}
                {console.log("Rendering Select. editedOrder.machine:", editedOrder.machine)}
                {console.log(
                  "Available machines (dbMachines):",
                  dbMachines.map((m) => m.id),
                )}
                <Select
                  key={editedOrder.id + (editedOrder.machine || "none")} // Add a key to force re-render if machine changes
                  name="machine"
                  value={editedOrder.machine === null ? "none" : editedOrder.machine} // Explicitly handle null
                  onValueChange={(value) =>
                    setEditedOrder((prev) => (prev ? { ...prev, machine: value === "none" ? null : value } : null))
                  }
                >
                  <SelectTrigger className="w-full">
                    <SelectValue placeholder="Maschine auswählen" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">Keine Maschine</SelectItem> {/* Value for unassigning */}
                    {machinesLoading ? (
                      <SelectItem value="loading" disabled>
                        Lade Maschinen...
                      </SelectItem>
                    ) : machinesError ? (
                      <SelectItem value="error" disabled>
                        Fehler beim Laden
                      </SelectItem>
                    ) : (
                      dbMachines.map((machine) => (
                        <SelectItem key={machine.id} value={machine.id}>
                          {machine.name}
                        </SelectItem>
                      ))
                    )}
                  </SelectContent>
                </Select>
              </div>
              <div className="col-span-1">
                <Button onClick={handleSaveOrder}>Änderungen speichern</Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      <Dialog open={isAddEntryDialogOpen} onOpenChange={setIsAddEntryDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{entryType === "maintenance" ? "Wartung hinzufügen" : "Stillstand hinzufügen"}</DialogTitle>
          </DialogHeader>
          {newEntry && (
            <div className="space-y-4">
              <div>
                <Label htmlFor="description">{entryType === "maintenance" ? "Beschreibung" : "Grund"}</Label>
                <Input
                  id="description"
                  value={
                    entryType === "maintenance"
                      ? (newEntry as MaintenanceEntry).description || ""
                      : (newEntry as DowntimeEntry).reason || ""
                  }
                  onChange={(e) =>
                    setNewEntry({
                      ...newEntry,
                      [entryType === "maintenance" ? "description" : "reason"]: e.target.value,
                    })
                  }
                />
              </div>
              <div>
                <Label htmlFor="startDate">Startdatum</Label>
                <Input
                  id="startDate"
                  type="date"
                  value={newEntry.startDate}
                  onChange={(e) => setNewEntry({ ...newEntry, startDate: e.target.value })}
                />
              </div>
              <div>
                <Label htmlFor="endDate">Enddatum</Label>
                <Input
                  id="endDate"
                  type="date"
                  value={newEntry.endDate}
                  onChange={(e) => setNewEntry({ ...newEntry, endDate: e.target.value })}
                />
              </div>
            </div>
          )}
          <DialogFooter>
            <Button onClick={handleSaveEntry}>Speichern</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
