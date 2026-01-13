import { Table, TableBody, TableCell, TableRow } from "@/components/ui/table"

interface MachineDetailsProps {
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
    model: string
    manufacturer: string
    yearBuilt: number
    clampingForce: number
    screwDiameter: number
  }
}

export function MachineDetails({ machine }: MachineDetailsProps) {
  return (
    <Table>
      <TableBody>
        <TableRow>
          <TableCell className="font-medium">Status</TableCell>
          <TableCell>{machine.status}</TableCell>
        </TableRow>
        <TableRow>
          <TableCell className="font-medium">Schusszähler</TableCell>
          <TableCell>{machine.shotCount}</TableCell>
        </TableRow>
        <TableRow>
          <TableCell className="font-medium">Tagesschüsse</TableCell>
          <TableCell>{machine.dailyShotCount}</TableCell>
        </TableRow>
        <TableRow>
          <TableCell className="font-medium">Energieverbrauch</TableCell>
          <TableCell>{machine.energyConsumption} kWh</TableCell>
        </TableRow>
        <TableRow>
          <TableCell className="font-medium">Produktionsrate</TableCell>
          <TableCell>{machine.productionRate} Teile/Std</TableCell>
        </TableRow>
        <TableRow>
          <TableCell className="font-medium">Letzte Wartung</TableCell>
          <TableCell>{machine.lastMaintenance}</TableCell>
        </TableRow>
        <TableRow>
          <TableCell className="font-medium">Nächste Wartung</TableCell>
          <TableCell>{machine.nextMaintenance}</TableCell>
        </TableRow>
        <TableRow>
          <TableCell className="font-medium">Zeit seit letzter Störung</TableCell>
          <TableCell>{machine.lastErrorTime}</TableCell>
        </TableRow>
        <TableRow>
          <TableCell className="font-medium">Modell</TableCell>
          <TableCell>{machine.model}</TableCell>
        </TableRow>
        <TableRow>
          <TableCell className="font-medium">Hersteller</TableCell>
          <TableCell>{machine.manufacturer}</TableCell>
        </TableRow>
        <TableRow>
          <TableCell className="font-medium">Baujahr</TableCell>
          <TableCell>{machine.yearBuilt}</TableCell>
        </TableRow>
        <TableRow>
          <TableCell className="font-medium">Schließkraft</TableCell>
          <TableCell>{machine.clampingForce} Tonnen</TableCell>
        </TableRow>
        <TableRow>
          <TableCell className="font-medium">Schneckendurchmesser</TableCell>
          <TableCell>{machine.screwDiameter} mm</TableCell>
        </TableRow>
      </TableBody>
    </Table>
  )
}
