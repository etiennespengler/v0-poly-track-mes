"use client"

import type React from "react"

import { useState, useEffect } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog"
import { Label } from "@/components/ui/label"
import { PlusCircle, Loader2, RefreshCw, AlertTriangle } from "lucide-react"
import { supabase } from "@/lib/supabase"
import { Alert, AlertDescription } from "@/components/ui/alert"

interface MaintenanceTask {
  id: string
  toolId: string
  taskDescription: string
  scheduledDate: string
  status: "Geplant" | "In Bearbeitung" | "Abgeschlossen"
  checklist: { item: string; completed: boolean }[]
}

export default function ToolMaintenance() {
  const [tasks, setTasks] = useState<MaintenanceTask[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [isUsingMockData, setIsUsingMockData] = useState(false)
  const [searchTerm, setSearchTerm] = useState("")
  const [newTask, setNewTask] = useState<MaintenanceTask>({
    id: "",
    toolId: "",
    taskDescription: "",
    scheduledDate: "",
    status: "Geplant",
    checklist: [{ item: "", completed: false }],
  })

  const fetchTasks = async () => {
    try {
      setLoading(true)
      setError(null)

      const client = supabase()
      if (!client) {
        console.warn("Supabase not configured, using mock data")
        setTasks(mockTasks)
        setIsUsingMockData(true)
        setError("Using demo data - database not configured")
        return
      }

      // Fetch from maintenance_tasks table where tool_id is not null
      const { data, error: supabaseError } = await client
        .from("maintenance_tasks")
        .select("*")
        .not("tool_id", "is", null)
        .order("scheduled_date")

      if (supabaseError) {
        console.warn("Database error, falling back to mock data:", supabaseError.message)
        setTasks(mockTasks)
        setIsUsingMockData(true)
        setError(`Database error: ${supabaseError.message}. Using demo data.`)
      } else if (data && data.length > 0) {
        const mappedTasks = data.map((task) => ({
          id: task.id,
          toolId: task.tool_id || "",
          taskDescription: task.task_description,
          scheduledDate: task.scheduled_date,
          status: mapDatabaseStatus(task.status),
          checklist: task.notes ? [{ item: task.notes, completed: task.status === "completed" }] : [],
        }))
        setTasks(mappedTasks)
        setIsUsingMockData(false)
        console.log("✅ Tool maintenance tasks loaded from database")
      } else {
        console.info("No tool maintenance tasks found in database, using mock data")
        setTasks(mockTasks)
        setIsUsingMockData(true)
        setError("No tool maintenance tasks found in database. Using demo data.")
      }
    } catch (err) {
      console.error("Error fetching tool maintenance tasks:", err)
      setError("Failed to fetch tasks. Using demo data instead.")
      setTasks(mockTasks)
      setIsUsingMockData(true)
    } finally {
      setLoading(false)
    }
  }

  // Helper function to map database status to local status
  const mapDatabaseStatus = (dbStatus: string): "Geplant" | "In Bearbeitung" | "Abgeschlossen" => {
    switch (dbStatus) {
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

  const mockTasks: MaintenanceTask[] = [
    {
      id: "TM001",
      toolId: "[DEMO] WZ001",
      taskDescription: "[DEMO] Reinigung",
      scheduledDate: "2023-08-18",
      status: "Geplant",
      checklist: [
        { item: "[DEMO] Oberfläche reinigen", completed: false },
        { item: "[DEMO] Kühlkanäle spülen", completed: false },
        { item: "[DEMO] Entformen und trocknen", completed: false },
      ],
    },
    {
      id: "TM002",
      toolId: "[DEMO] WZ002",
      taskDescription: "[DEMO] Verschleißprüfung",
      scheduledDate: "2023-08-22",
      status: "Geplant",
      checklist: [
        { item: "[DEMO] Kavitäten inspizieren", completed: false },
        { item: "[DEMO] Auswerfer überprüfen", completed: false },
        { item: "[DEMO] Dichtflächen kontrollieren", completed: false },
      ],
    },
    {
      id: "TM003",
      toolId: "[DEMO] WZ003",
      taskDescription: "[DEMO] Oberflächenbehandlung",
      scheduledDate: "2023-08-12",
      status: "In Bearbeitung",
      checklist: [
        { item: "[DEMO] Oberfläche vorbereiten", completed: true },
        { item: "[DEMO] Beschichtung auftragen", completed: false },
        { item: "[DEMO] Trocknen und aushärten", completed: false },
      ],
    },
  ]

  useEffect(() => {
    fetchTasks()
  }, [])

  const filteredTasks = tasks.filter(
    (task) =>
      task.toolId.toLowerCase().includes(searchTerm.toLowerCase()) ||
      task.taskDescription.toLowerCase().includes(searchTerm.toLowerCase()),
  )

  const handleAddTask = async (e: React.FormEvent) => {
    e.preventDefault()

    const client = supabase()
    if (client) {
      try {
        const { data, error } = await client
          .from("maintenance_tasks")
          .insert([
            {
              tool_id: newTask.toolId,
              task_description: newTask.taskDescription,
              scheduled_date: newTask.scheduledDate,
              status: mapLocalStatusToDatabase(newTask.status),
              notes: newTask.checklist.map((item) => item.item).join("; "),
            },
          ])
          .select()
          .single()

        if (error) throw error

        // Refresh tasks after adding
        await fetchTasks()
      } catch (err) {
        console.error("Error adding task:", err)
        // Fallback to local state
        const taskId = `TM${(tasks.length + 1).toString().padStart(3, "0")}`
        const taskWithId = { ...newTask, id: taskId }
        setTasks([...tasks, taskWithId])
      }
    } else {
      // No database, add to local state
      const taskId = `TM${(tasks.length + 1).toString().padStart(3, "0")}`
      const taskWithId = { ...newTask, id: taskId }
      setTasks([...tasks, taskWithId])
    }

    setNewTask({
      id: "",
      toolId: "",
      taskDescription: "",
      scheduledDate: "",
      status: "Geplant",
      checklist: [{ item: "", completed: false }],
    })
  }

  // Helper function to map local status to database status
  const mapLocalStatusToDatabase = (localStatus: string): string => {
    switch (localStatus) {
      case "Geplant":
        return "planned"
      case "In Bearbeitung":
        return "in_progress"
      case "Abgeschlossen":
        return "completed"
      default:
        return "planned"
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
        <h1 className="text-3xl font-bold">Werkzeugwartung</h1>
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
                <Label htmlFor="toolId">Werkzeug-ID</Label>
                <Input
                  id="toolId"
                  value={newTask.toolId}
                  onChange={(e) => setNewTask({ ...newTask, toolId: e.target.value })}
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
          <CardTitle>Wartungsaufgaben</CardTitle>
        </CardHeader>
        <CardContent>
          {isUsingMockData && (
            <Alert className="mb-4 border-yellow-200 bg-yellow-50">
              <AlertTriangle className="h-4 w-4 text-yellow-600" />
              <AlertDescription className="text-yellow-800">
                Using demo data. Configure your database connection to see real tool maintenance tasks.
                <Button variant="outline" size="sm" onClick={fetchTasks} className="ml-2">
                  <RefreshCw className="h-4 w-4 mr-1" />
                  Retry
                </Button>
              </AlertDescription>
            </Alert>
          )}

          {loading ? (
            <div className="flex items-center justify-center py-8">
              <Loader2 className="h-8 w-8 animate-spin" />
              <span className="ml-2">Loading tool maintenance tasks...</span>
            </div>
          ) : (
            <>
              <div className="flex justify-between items-center mb-4">
                <Input
                  placeholder="Suche nach Werkzeug-ID oder Aufgabenbeschreibung..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="max-w-md"
                />
                <Button variant="outline" size="sm" onClick={fetchTasks}>
                  <RefreshCw className="h-4 w-4 mr-1" />
                  Refresh
                </Button>
              </div>

              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Aufgaben-ID</TableHead>
                    <TableHead>Werkzeug-ID</TableHead>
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
                      <TableCell>{task.toolId}</TableCell>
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
