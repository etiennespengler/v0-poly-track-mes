import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"

function calculateProductionTime(quantity, cavities, cycleTime, maintenanceSchedule) {
  const cyclesPerHour = 3600 / cycleTime
  const partsPerHour = cyclesPerHour * cavities
  const productionHours = quantity / partsPerHour

  // Calculate total maintenance time during production
  const maintenanceHours = maintenanceSchedule.reduce((total, task) => total + task.duration, 0)

  const totalHours = productionHours + maintenanceHours
  const days = Math.ceil(totalHours / 24)

  return {
    estimatedDays: days,
    partsPerDay: Math.floor(partsPerHour * 24),
    maintenanceHours: maintenanceHours,
  }
}

export function ProductionTimeCalculator({ order, tool, machine }) {
  if (!order || !tool || !machine) return null

  const { estimatedDays, partsPerDay, maintenanceHours } = calculateProductionTime(
    order.quantity,
    tool.cavities,
    tool.cycleTime,
    machine.maintenanceSchedule,
  )

  return (
    <Card>
      <CardHeader>
        <CardTitle>Geschätzte Produktionszeit</CardTitle>
      </CardHeader>
      <CardContent>
        <p>Auftragsmenge: {order.quantity} Stück</p>
        <p>Geschätzte Produktionszeit: {estimatedDays} Tage</p>
        <p>Errechnete Stückzahl pro Tag: {partsPerDay}</p>
        <p>Geplante Wartungszeit: {maintenanceHours} Stunden</p>
      </CardContent>
    </Card>
  )
}
