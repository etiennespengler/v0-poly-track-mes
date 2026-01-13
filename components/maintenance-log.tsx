import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"

const maintenanceLogs = [
  { date: "2023-05-15", type: "Routine", description: "Überprüfung und Reinigung der Schnecke und des Zylinders" },
  { date: "2023-03-01", type: "Repair", description: "Austausch der Hydraulikdichtungen" },
  {
    date: "2023-01-10",
    type: "Upgrade",
    description: "Installation einer neuen Steuerungssoftware für optimierte Zykluszeiten",
  },
]

export function MaintenanceLog({ machineId }) {
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Datum</TableHead>
          <TableHead>Typ</TableHead>
          <TableHead>Beschreibung</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {maintenanceLogs.map((log, index) => (
          <TableRow key={index}>
            <TableCell>{log.date}</TableCell>
            <TableCell>{log.type}</TableCell>
            <TableCell>{log.description}</TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  )
}
