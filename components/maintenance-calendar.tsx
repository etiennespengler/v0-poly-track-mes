"use client"

import { useState } from "react"
import { Calendar, momentLocalizer } from "react-big-calendar"
import moment from "moment"
import "moment/locale/de"
import "react-big-calendar/lib/css/react-big-calendar.css"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"

moment.locale("de")
const localizer = momentLocalizer(moment)

interface MaintenanceEvent {
  id: string
  title: string
  start: Date
  end: Date
  machineId: string
  description: string
}

const initialEvents: MaintenanceEvent[] = [
  {
    id: "1",
    title: "Wartung Spritzgießmaschine 1",
    start: new Date(2023, 6, 15, 10, 0),
    end: new Date(2023, 6, 15, 12, 0),
    machineId: "IM001",
    description: "Routinewartung und Überprüfung",
  },
  {
    id: "2",
    title: "Wartung Spritzgießmaschine 2",
    start: new Date(2023, 6, 18, 14, 0),
    end: new Date(2023, 6, 18, 16, 0),
    machineId: "IM002",
    description: "Austausch von Verschleißteilen",
  },
]

export function MaintenanceCalendar() {
  const [events, setEvents] = useState<MaintenanceEvent[]>(initialEvents)
  const [newEvent, setNewEvent] = useState<Partial<MaintenanceEvent>>({})
  const [isDialogOpen, setIsDialogOpen] = useState(false)

  const handleSelectSlot = ({ start, end }) => {
    setNewEvent({ start, end })
    setIsDialogOpen(true)
  }

  const handleCreateEvent = () => {
    if (newEvent.title && newEvent.start && newEvent.end && newEvent.machineId) {
      setEvents([...events, { ...newEvent, id: Date.now().toString() } as MaintenanceEvent])
      setNewEvent({})
      setIsDialogOpen(false)
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Wartungsplanung</CardTitle>
      </CardHeader>
      <CardContent>
        <Calendar
          localizer={localizer}
          events={events}
          startAccessor="start"
          endAccessor="end"
          style={{ height: 500 }}
          selectable
          onSelectSlot={handleSelectSlot}
          messages={{
            next: "Weiter",
            previous: "Zurück",
            today: "Heute",
            month: "Monat",
            week: "Woche",
            day: "Tag",
          }}
        />

        <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Neue Wartung planen</DialogTitle>
            </DialogHeader>
            <div className="grid gap-4 py-4">
              <div className="grid grid-cols-4 items-center gap-4">
                <Label htmlFor="title" className="text-right">
                  Titel
                </Label>
                <Input
                  id="title"
                  value={newEvent.title || ""}
                  onChange={(e) => setNewEvent({ ...newEvent, title: e.target.value })}
                  className="col-span-3"
                />
              </div>
              <div className="grid grid-cols-4 items-center gap-4">
                <Label htmlFor="machineId" className="text-right">
                  Maschinen-ID
                </Label>
                <Input
                  id="machineId"
                  value={newEvent.machineId || ""}
                  onChange={(e) => setNewEvent({ ...newEvent, machineId: e.target.value })}
                  className="col-span-3"
                />
              </div>
              <div className="grid grid-cols-4 items-center gap-4">
                <Label htmlFor="description" className="text-right">
                  Beschreibung
                </Label>
                <Textarea
                  id="description"
                  value={newEvent.description || ""}
                  onChange={(e) => setNewEvent({ ...newEvent, description: e.target.value })}
                  className="col-span-3"
                />
              </div>
            </div>
            <Button onClick={handleCreateEvent}>Wartung planen</Button>
          </DialogContent>
        </Dialog>
      </CardContent>
    </Card>
  )
}
