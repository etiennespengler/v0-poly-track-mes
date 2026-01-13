import { notFound } from "next/navigation"
import Link from "next/link"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { MachineDetails } from "@/components/machine-details"
import { MachineChart } from "@/components/machine-chart"
import { MaintenanceLog } from "@/components/maintenance-log"
import { Button } from "@/components/ui/button"

// This would typically come from a database
const getMachine = (id: string) => {
  const machine = {
    id: "IM001",
    name: "Spritzgießmaschine 1",
    status: "active",
    shotCount: 124567,
    dailyShotCount: 3245,
    energyConsumption: 450,
    productionRate: 240,
    lastMaintenance: "2023-05-15",
    nextMaintenance: "2023-08-15",
    lastErrorTime: "3d 7h",
    model: "SGM-2000",
    manufacturer: "TechMold GmbH",
    yearBuilt: 2020,
    clampingForce: 2000,
    screwDiameter: 55,
  }
  return machine
}

export default function MachinePage({ params }: { params: { id: string } }) {
  const machine = getMachine(params.id)

  if (!machine) {
    notFound()
  }

  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-bold">{machine.name}</h1>
      <div className="grid gap-6 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Maschinendetails</CardTitle>
          </CardHeader>
          <CardContent>
            <MachineDetails machine={machine} />
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Produktionsrate</CardTitle>
          </CardHeader>
          <CardContent>
            <MachineChart machineId={machine.id} />
          </CardContent>
        </Card>
      </div>
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle>Wartungsprotokoll</CardTitle>
          <Link href={`/maintenance?machineId=${machine.id}`} passHref>
            <Button>Vollständige Wartungshistorie</Button>
          </Link>
        </CardHeader>
        <CardContent>
          <MaintenanceLog machineId={machine.id} />
        </CardContent>
      </Card>
    </div>
  )
}
