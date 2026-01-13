"use client"

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { AlertTriangle, Clock, PenToolIcon as Tool, Repeat } from "lucide-react"
import { useOrders } from "@/hooks/use-orders"

// Mock data for top downtimes/disruptions
const topDowntimes = [
  { machine: "IM001", issue: "Hydraulikleck", duration: "4h 30m" },
  { machine: "IM003", issue: "Softwarefehler", duration: "2h 15m" },
  { machine: "IM002", issue: "Werkzeugdefekt", duration: "1h 45m" },
]

// Mock data for planned maintenance
const plannedMaintenance = [
  { machine: "IM004", task: "Ölwechsel", time: "10:00" },
  { machine: "IM002", task: "Düsenreinigung", time: "14:30" },
]

// Mock data for planned reconfigurations
const plannedReconfigurations = [
  { machine: "IM001", task: "Werkzeugwechsel", product: "Kunststoffgehäuse B3", time: "11:00" },
  { machine: "IM005", task: "Materialumstellung", product: "Spritzgussteile C4", time: "15:30" },
]

export default function Dashboard() {
  const { orders, loading, error } = useOrders()

  // Filter only delayed orders
  const criticalOrders = orders.filter((order) => order.status === "delayed")
  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-bold">Dashboard</h1>
      <div className="space-y-6">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center">
              <AlertTriangle className="mr-2 h-5 w-5 text-red-500" />
              Kritische Aufträge
            </CardTitle>
          </CardHeader>
          <CardContent>
            {loading ? (
              <div className="text-center py-4">Loading orders...</div>
            ) : error ? (
              <div className="text-center py-4 text-red-500">Error loading orders: {error}</div>
            ) : criticalOrders.length === 0 ? (
              <div className="text-center py-4 text-gray-500">No delayed orders found</div>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Auftrag</TableHead>
                    <TableHead>Kunde</TableHead>
                    <TableHead>Produkt</TableHead>
                    <TableHead>Fällig</TableHead>
                    <TableHead>Status</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {criticalOrders.map((order) => (
                    <TableRow key={order.id}>
                      <TableCell>{order.id}</TableCell>
                      <TableCell>{order.customer}</TableCell>
                      <TableCell>{order.product}</TableCell>
                      <TableCell>{new Date(order.delivery_date).toLocaleDateString("de-DE")}</TableCell>
                      <TableCell>
                        <Badge variant={order.status === "delayed" ? "destructive" : "secondary"}>
                          {order.status === "delayed"
                            ? "Verzögerung"
                            : order.status === "new"
                              ? "Neu"
                              : order.status === "production"
                                ? "In Produktion"
                                : order.status}
                        </Badge>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center">
              <Clock className="mr-2 h-5 w-5 text-yellow-500" />
              Top Stillstände / Störungen
            </CardTitle>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Maschine</TableHead>
                  <TableHead>Problem</TableHead>
                  <TableHead>Dauer</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {topDowntimes.map((downtime, index) => (
                  <TableRow key={index}>
                    <TableCell>{downtime.machine}</TableCell>
                    <TableCell>{downtime.issue}</TableCell>
                    <TableCell>{downtime.duration}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center">
              <Tool className="mr-2 h-5 w-5 text-blue-500" />
              Geplante Wartungen für heute
            </CardTitle>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Maschine</TableHead>
                  <TableHead>Aufgabe</TableHead>
                  <TableHead>Zeit</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {plannedMaintenance.map((maintenance, index) => (
                  <TableRow key={index}>
                    <TableCell>{maintenance.machine}</TableCell>
                    <TableCell>{maintenance.task}</TableCell>
                    <TableCell>{maintenance.time}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center">
              <Repeat className="mr-2 h-5 w-5 text-green-500" />
              Geplante Umbauten für heute
            </CardTitle>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Maschine</TableHead>
                  <TableHead>Aufgabe</TableHead>
                  <TableHead>Produkt</TableHead>
                  <TableHead>Zeit</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {plannedReconfigurations.map((reconfiguration, index) => (
                  <TableRow key={index}>
                    <TableCell>{reconfiguration.machine}</TableCell>
                    <TableCell>{reconfiguration.task}</TableCell>
                    <TableCell>{reconfiguration.product}</TableCell>
                    <TableCell>{reconfiguration.time}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
