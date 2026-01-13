import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Activity, Battery, Percent, AlertTriangle } from "lucide-react"

const kpis = [
  {
    title: "Gesamtproduktionsrate",
    value: "1,234",
    unit: "Teile/Std",
    icon: Activity,
  },
  {
    title: "Durchschnittliche Auslastung",
    value: "87.5",
    unit: "%",
    icon: Percent,
  },
  {
    title: "Gesamtenergieverbrauch",
    value: "12,345",
    unit: "kWh",
    icon: Battery,
  },
  {
    title: "Maschinen mit Störungen",
    value: "2",
    unit: "von 20",
    icon: AlertTriangle,
  },
]

export function MachineKPIs() {
  return (
    <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
      {kpis.map((kpi) => (
        <Card key={kpi.title}>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">{kpi.title}</CardTitle>
            <kpi.icon className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {kpi.value}
              <span className="text-sm font-normal text-muted-foreground ml-1">{kpi.unit}</span>
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  )
}
