"use client"

import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { toast } from "@/components/ui/use-toast"

// Updated mock data for ongoing orders
const ongoingOrders = [
  {
    id: "AUF001",
    product: "Kunststoffgehäuse A1",
    targetQuantity: 10000,
    actualQuantity: 8500,
    yesterdayProduction: 500,
    twoDaysAgoProduction: 480,
  },
  {
    id: "AUF002",
    product: "Spritzgussteile B2",
    targetQuantity: 50000,
    actualQuantity: 30000,
    yesterdayProduction: 2000,
    twoDaysAgoProduction: 1950,
  },
  {
    id: "AUF003",
    product: "Kunststoffprofile C3",
    targetQuantity: 25000,
    actualQuantity: 20000,
    yesterdayProduction: 1500,
    twoDaysAgoProduction: 1480,
  },
]

export default function ProductionReportPage() {
  const [orders, setOrders] = useState(ongoingOrders)

  const handleQuantityChange = (
    id: string,
    field: "actualQuantity" | "yesterdayProduction" | "twoDaysAgoProduction",
    value: number,
  ) => {
    setOrders(orders.map((order) => (order.id === id ? { ...order, [field]: value } : order)))
  }

  const calculatePercentageChange = (today: number, twoDaysAgo: number) => {
    const change = ((today - twoDaysAgo) / twoDaysAgo) * 100
    return change.toFixed(2)
  }

  const handleReportToSAGE = () => {
    // Here you would typically implement the logic to send the report to SAGE ERP
    console.log("Sending report to SAGE ERP:", orders)
    toast({
      title: "Bericht gesendet",
      description: "Der Produktionsbericht wurde erfolgreich an SAGE ERP gesendet.",
    })
  }

  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-bold">Produktionsreport</h1>
      <Card>
        <CardHeader>
          <CardTitle>Laufende Aufträge</CardTitle>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Auftrag ID</TableHead>
                <TableHead>Produkt</TableHead>
                <TableHead>Soll-Menge</TableHead>
                <TableHead>Ist-Menge</TableHead>
                <TableHead>Produktion Vortag</TableHead>
                <TableHead>Produktion - 2 Tage</TableHead>
                <TableHead>Änderung (%)</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {orders.map((order) => (
                <TableRow key={order.id}>
                  <TableCell>{order.id}</TableCell>
                  <TableCell>{order.product}</TableCell>
                  <TableCell>{order.targetQuantity}</TableCell>
                  <TableCell>
                    <Input
                      type="number"
                      value={order.actualQuantity}
                      onChange={(e) =>
                        handleQuantityChange(order.id, "actualQuantity", Number.parseInt(e.target.value))
                      }
                      className="w-24"
                    />
                  </TableCell>
                  <TableCell>
                    <Input
                      type="number"
                      value={order.yesterdayProduction}
                      onChange={(e) =>
                        handleQuantityChange(order.id, "yesterdayProduction", Number.parseInt(e.target.value))
                      }
                      className="w-24"
                    />
                  </TableCell>
                  <TableCell>
                    <Input
                      type="number"
                      value={order.twoDaysAgoProduction}
                      onChange={(e) =>
                        handleQuantityChange(order.id, "twoDaysAgoProduction", Number.parseInt(e.target.value))
                      }
                      className="w-24"
                    />
                  </TableCell>
                  <TableCell>
                    {calculatePercentageChange(order.yesterdayProduction, order.twoDaysAgoProduction)}%
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
          <div className="mt-4 flex justify-end">
            <Button onClick={handleReportToSAGE}>Bericht an SAGE ERP melden</Button>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
