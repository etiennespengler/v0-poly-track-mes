import { useState } from "react"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Button } from "@/components/ui/button"

type Alert = {
  id: string
  type: "error" | "warning" | "info"
  message: string
  timestamp: string
}

const mockAlerts: Alert[] = [
  { id: "1", type: "error", message: "Maschine M001 ausgefallen", timestamp: "2023-07-28 10:30:00" },
  { id: "2", type: "warning", message: "Werkzeug W002 benötigt bald Wartung", timestamp: "2023-07-28 11:15:00" },
  { id: "3", type: "info", message: "Auftrag A003 abgeschlossen", timestamp: "2023-07-28 12:00:00" },
  { id: "4", type: "warning", message: "Materialvorrat für Produkt P001 niedrig", timestamp: "2023-07-28 13:45:00" },
  {
    id: "5",
    type: "error",
    message: "Netzwerkverbindung zu Maschine M005 unterbrochen",
    timestamp: "2023-07-28 14:30:00",
  },
]

export function AlertsDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) {
  const [alerts, setAlerts] = useState<Alert[]>(mockAlerts)

  const handleDismiss = (id: string) => {
    setAlerts(alerts.filter((alert) => alert.id !== id))
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle>Systemmeldungen und Störungen</DialogTitle>
        </DialogHeader>
        <ScrollArea className="h-[300px] w-full rounded-md border p-4">
          {alerts.map((alert) => (
            <div key={alert.id} className="mb-4 last:mb-0">
              <div
                className={`p-3 rounded-lg ${
                  alert.type === "error"
                    ? "bg-red-100 text-red-800"
                    : alert.type === "warning"
                      ? "bg-yellow-100 text-yellow-800"
                      : "bg-blue-100 text-blue-800"
                }`}
              >
                <div className="flex justify-between items-start">
                  <p className="font-semibold">{alert.message}</p>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => handleDismiss(alert.id)}
                    className="h-auto p-0 text-xs"
                  >
                    Schließen
                  </Button>
                </div>
                <p className="text-xs mt-1">{alert.timestamp}</p>
              </div>
            </div>
          ))}
        </ScrollArea>
      </DialogContent>
    </Dialog>
  )
}
