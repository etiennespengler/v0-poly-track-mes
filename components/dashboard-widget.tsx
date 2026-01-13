import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { ProductionStatisticsChart } from "@/components/charts/production-statistics-chart"
import { DowntimeChart } from "@/components/charts/downtime-chart"
import { EnergyConsumptionChart } from "@/components/charts/energy-consumption-chart"
import { MaintenanceCostChart } from "@/components/charts/maintenance-cost-chart"

interface DashboardWidgetProps {
  type: "production" | "downtime" | "energy" | "maintenance"
}

export function DashboardWidget({ type }: DashboardWidgetProps) {
  const renderWidget = () => {
    switch (type) {
      case "production":
        return <ProductionStatisticsChart />
      case "downtime":
        return <DowntimeChart />
      case "energy":
        return <EnergyConsumptionChart />
      case "maintenance":
        return <MaintenanceCostChart />
      default:
        return null
    }
  }

  return (
    <Card>
      <CardContent>{renderWidget()}</CardContent>
    </Card>
  )
}
