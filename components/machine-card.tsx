import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Battery, Clock, Activity, AlertTriangle, PenToolIcon as Tool } from "lucide-react"
import Link from "next/link"

interface MachineCardProps {
  machine: {
    id: string
    name: string
    status: string
    shotCount: number
    dailyShotCount: number
    energyConsumption: number
    productionRate: number
    lastMaintenance: string
    nextMaintenance: string
    lastErrorTime: string
  }
}

export function MachineCard({ machine }: MachineCardProps) {
  return (
    <Link href={`/machines/${machine.id}`}>
      <Card className="hover:shadow-lg transition-shadow">
        <CardHeader>
          <CardTitle className="flex justify-between items-center">
            {machine.name}
            <span
              className={`px-2 py-1 rounded-full text-xs font-semibold ${
                machine.status === "active"
                  ? "bg-green-100 text-green-800"
                  : machine.status === "maintenance"
                    ? "bg-yellow-100 text-yellow-800"
                    : "bg-red-100 text-red-800"
              }`}
            >
              {machine.status === "active" ? "Aktiv" : machine.status === "maintenance" ? "Wartung" : "Fehler"}
            </span>
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 gap-4">
            <div className="flex items-center">
              <Activity className="w-4 h-4 mr-2" />
              <span className="text-sm">{machine.shotCount} Schüsse</span>
            </div>
            <div className="flex items-center">
              <Clock className="w-4 h-4 mr-2" />
              <span className="text-sm">{machine.dailyShotCount} heute</span>
            </div>
            <div className="flex items-center">
              <Battery className="w-4 h-4 mr-2" />
              <span className="text-sm">{machine.energyConsumption} kWh</span>
            </div>
            <div className="flex items-center">
              <Activity className="w-4 h-4 mr-2" />
              <span className="text-sm">{machine.productionRate} Teile/Std</span>
            </div>
            <div className="flex items-center">
              <Tool className="w-4 h-4 mr-2" />
              <span className="text-sm">Wartung: {machine.nextMaintenance}</span>
            </div>
            <div className="flex items-center">
              <AlertTriangle className="w-4 h-4 mr-2" />
              <span className="text-sm">Letzte Störung: {machine.lastErrorTime}</span>
            </div>
          </div>
        </CardContent>
      </Card>
    </Link>
  )
}
