"use client"

import type React from "react"

import { useState, useEffect } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog"
import { Label } from "@/components/ui/label"
import { PlusCircle } from "lucide-react"
import { supabase } from "@/lib/supabase"
import type { Database } from "@/lib/database.types"
import { Loader2, RefreshCw, AlertTriangle } from "lucide-react"
import { Alert, AlertDescription } from "@/components/ui/alert"

interface MaintenanceTask {
  id: string
  machineId: string
  taskDescription: string
  scheduledDate: string
  status: "Geplant" | "In Bearbeitung" | "Abgeschlossen"
  checklist: { item: string; completed: boolean }[]
}

type MaintenanceTaskDB = Database["public"]["Tables"]["maintenance_tasks"]["Row"]

export default function MachineMaintenance() {
  const [tasks, setTasks] = useState<MaintenanceTask[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [isUsingMockData, setIsUsingMockData] = useState(false)
  const [searchTerm, setSearchTerm] = useState("")
  const [newTask, setNewTask] = useState<MaintenanceTask>({
    id: "",
    machineId: "",
    taskDescription: "",
    scheduledDate: "",
    status: "Geplant",
    checklist: [{ item: "", completed: false }],
  })

  const fetchTasks = async () => {
    setLoading(true)
    setError(null)

    try {
      const client = supabase()
      if (!client) {
        // Use mock data when database is not configured
        const mockTasks: MaintenanceTask[] = [
          {
            id: "[DEMO] MT001",
            machineId: "[DEMO] M001",
            taskDescription: "[DEMO] Ölwechsel",
            scheduledDate: "2023-08-15",
            status: "Geplant",
            checklist: [
              { item: "[DEMO] Altes Öl ablassen", completed: false },
              { item: "[DEMO] Ölfilter wechseln", completed: false },
              { item: "[DEMO] Neues Öl einfüllen", completed: false },
            ],
          },
          {
            id: "[DEMO] MT002",
            machineId: "[DEMO] M002",
            taskDescription: "[DEMO] Kalibrierung",
            scheduledDate: "2023-08-20",
            status: "Geplant",
            checklist: [
              { item: "[DEMO] Sensoren überprüfen", completed: false },
              { item: "[DEMO] Messgeräte kalibrieren", completed: false },
              { item: "[DEMO] Testlauf durchführen", completed: false },
            ],
          },
          {
            id: "[DEMO] MT003",
            machineId: "[DEMO] M003",
            taskDescription: "[DEMO] Verschleißteilprüfung",
            scheduledDate: "2023-08-10",
            status: "In Bearbeitung",
            checklist: [
              { item: "[DEMO] Dichtungen kontrollieren", completed: true },
              { item: "[DEMO] Lager überprüfen", completed: false },
              { item: "[DEMO] Hydraulikschläuche inspizieren", completed: false },
            ],
          },
        ]
        setTasks(mockTasks)
        setIsUsingMockData(true)
        return
      }

      const { data, error: fetchError } = await client
        .from("maintenance_tasks")
        .select("*")
        .order("scheduled_date", { ascending: true })

      if (fetchError) throw fetchError

      // Map database tasks to component format
      const mappedTasks: MaintenanceTask[] = (data || []).map((task: MaintenanceTaskDB) => ({
        id: task.id,
        machineId: task.machine_id || "Unknown",
        taskDescription: task.task_description,
        scheduledDate: task.scheduled_date,
        status: mapDatabaseStatus(task.status),
        checklist: [
          { item: `Task: ${task.task_description}`, completed: task.status === "completed" },
          { item: `Technician: ${task.technician || "Not assigned"}`, completed: false },
          { item: `Duration: ${task.duration_hours || "TBD"} hours`, completed: false },
        ],
      }))

      setTasks(mappedTasks)
      setIsUsingMockData(false)
    } catch (err) {
      console.error("Error fetching maintenance tasks:", err)
      setError(err instanceof Error ? err.message : "Failed to fetch maintenance tasks")
      setIsUsingMockData(true)
    } finally {
      setLoading(false)
    }
  }

  const mapDatabaseStatus = (status: string): "Geplant" | "In Bearbeitung" | "Abgeschlossen" => {
    switch (status) {
      case "planned":
        return "Geplant"
      case "in_progress":
        return "In Bearbeitung"
      case "completed":
        return "Abgeschlossen"
      default:
        return "Geplant"
    }
  }

  useEffect(() => {
    fetchTasks()
  }, [])

  const filteredTasks = tasks.filter(
    (task) =>
      task.machineId.toLowerCase().includes(searchTerm.toLowerCase()) ||
      task.taskDescription.toLowerCase().includes(searchTerm.toLowerCase()),
  )

  const handleAddTask = async (e: React.FormEvent) => {
    e.preventDefault()

    try {
      const client = supabase()
      if (client) {
        const { error } = await client.from("maintenance_tasks").insert({
          machine_id: newTask.machineId,
          task_description: newTask.taskDescription,
          scheduled_date: newTask.scheduledDate,
          status: "planned",
        })

        if (error) throw error

        // Refresh the list
        await fetchTasks()
      } else {
        // Fallback to local state update
        const taskId = `MT${(tasks.length + 1).toString().padStart(3, "0")}`
        const taskWithId = { ...newTask, id: taskId }
        setTasks([...tasks, taskWithId])
      }

      setNewTask({
        id: "",
        machineId: "",
        taskDescription: "",
        scheduledDate: "",
        status: "Geplant",
        checklist: [{ item: "", completed: false }],
      })
    } catch (err) {
      console.error("Error adding task:", err)
      setError(err instanceof Error ? err.message : "Failed to add task")
    }
  }

  const addChecklistItem = () => {
    setNewTask({
      ...newTask,
      checklist: [...newTask.checklist, { item: "", completed: false }],
    })
  }

  const updateChecklistItem = (index: number, value: string) => {
    const updatedChecklist = newTask.checklist.map((item, i) => (i === index ? { ...item, item: value } : item))
    setNewTask({ ...newTask, checklist: updatedChecklist })
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-3xl font-bold">Maschinenwartung</h1>
        <Dialog>
          <DialogTrigger asChild>
            <Button>
              <PlusCircle className="mr-2 h-4 w-4" /> Neue Wartungsaufgabe
            </Button>
          </DialogTrigger>
          <DialogContent className="sm:max-w-[425px]">
            <DialogHeader>
              <DialogTitle>Neue Wartungsaufgabe erstellen</DialogTitle>
            </DialogHeader>
            <form onSubmit={handleAddTask} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="machineId">Maschinen-ID</Label>
                <Input
                  id="machineId"
                  value={newTask.machineId}
                  onChange={(e) => setNewTask({ ...newTask, machineId: e.target.value })}
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="taskDescription">Aufgabenbeschreibung</Label>
                <Input
                  id="taskDescription"
                  value={newTask.taskDescription}
                  onChange={(e) => setNewTask({ ...newTask, taskDescription: e.target.value })}
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="scheduledDate">Geplantes Datum</Label>
                <Input
                  id="scheduledDate"
                  type="date"
                  value={newTask.scheduledDate}
                  onChange={(e) => setNewTask({ ...newTask, scheduledDate: e.target.value })}
                  required
                />
              </div>
              <div className="space-y-2">
                <Label>Checkliste</Label>
                {newTask.checklist.map((item, index) => (
                  <div key={index} className="flex items-center space-x-2">
                    <Input
                      value={item.item}
                      onChange={(e) => updateChecklistItem(index, e.target.value)}
                      placeholder="Checklistenpunkt"
                      required
                    />
                  </div>
                ))}
                <Button type="button" onClick={addChecklistItem} variant="outline" size="sm">
                  Checklistenpunkt hinzufügen
                </Button>
              </div>
              <Button type="submit">Aufgabe hinzufügen</Button>
            </form>
          </DialogContent>
        </Dialog>
      </div>
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center justify-between">
            Wartungsaufgaben
            <div className="flex items-center gap-2">
              {isUsingMockData && (
                <Alert className="w-auto p-2">
                  <AlertTriangle className="h-4 w-4" />
                  <AlertDescription className="text-sm">Demo-Daten</AlertDescription>
                </Alert>
              )}
              <Button variant="outline" size="sm" onClick={fetchTasks} disabled={loading}>
                <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} />
              </Button>
            </div>
          </CardTitle>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="flex items-center justify-center py-8">
              <Loader2 className="h-8 w-8 animate-spin" />
              <span className="ml-2">Lade Wartungsaufgaben...</span>
            </div>
          ) : error ? (
            <Alert variant="destructive">
              <AlertTriangle className="h-4 w-4" />
              <AlertDescription>
                Fehler beim Laden der Wartungsaufgaben: {error}
                <Button variant="outline" size="sm" onClick={fetchTasks} className="ml-2">
                  Erneut versuchen
                </Button>
              </AlertDescription>
            </Alert>
          ) : (
            <>
              <Input
                placeholder="Suche nach Maschinen-ID oder Aufgabenbeschreibung..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="mb-4"
              />
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Aufgaben-ID</TableHead>
                    <TableHead>Maschinen-ID</TableHead>
                    <TableHead>Beschreibung</TableHead>
                    <TableHead>Geplantes Datum</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Checkliste</TableHead>
                    <TableHead>Aktionen</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredTasks.map((task) => (
                    <TableRow key={task.id}>
                      <TableCell>{task.id}</TableCell>
                      <TableCell>{task.machineId}</TableCell>
                      <TableCell>{task.taskDescription}</TableCell>
                      <TableCell>{task.scheduledDate}</TableCell>
                      <TableCell>{task.status}</TableCell>
                      <TableCell>
                        <ul className="list-disc list-inside">
                          {task.checklist.map((item, index) => (
                            <li key={index} className={item.completed ? "line-through" : ""}>
                              {item.item}
                            </li>
                          ))}
                        </ul>
                      </TableCell>
                      <TableCell>
                        <Button variant="outline" size="sm" className="mr-2">
                          Bearbeiten
                        </Button>
                        <Button variant="outline" size="sm">
                          Abschließen
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
