"use client"

import { useState, useEffect, useMemo } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from "recharts"
import { useOrders } from "@/hooks/use-orders"
import { Alert, AlertDescription } from "@/components/ui/alert"

export function ProductionStatisticsChart() {
  const [timeFrame, setTimeFrame] = useState("month")
  const { orders, loading, error, usingMockData } = useOrders()
  const [debugInfo, setDebugInfo] = useState<string | null>(null)

  // Debug function to check what orders we're getting
  useEffect(() => {
    if (orders && orders.length > 0) {
      const productionOrders = orders.filter(
        (order) =>
          order.status === "production" ||
          order.status === "completed" ||
          // Also check for German status values that might be in the database
          order.status === "Produktion" ||
          order.status === "Abgeschlossen",
      )

      const machineIds = [...new Set(productionOrders.map((order) => order.machine_id).filter(Boolean))]
      setDebugInfo(
        `Found ${productionOrders.length} production/completed orders with machines: ${machineIds.join(", ")}`,
      )
    }
  }, [orders])

  const chartData = useMemo(() => {
    if (!orders || orders.length === 0) return []

    // Filter orders that are in production or completed state - check for both English and German status values
    const productionOrders = orders.filter(
      (order) =>
        order.status === "production" ||
        order.status === "completed" ||
        order.status === "Produktion" ||
        order.status === "Abgeschlossen",
    )

    console.log("Production orders:", productionOrders)

    // Group by time period and machine
    const groupedData: { [key: string]: { [machineId: string]: number } } = {}

    productionOrders.forEach((order) => {
      // Skip orders without machine_id
      if (!order.machine_id) {
        console.log("Skipping order without machine_id:", order.id)
        return
      }

      // Use planned_end, end_time, or current date as fallback
      const endDate = order.planned_end
        ? new Date(order.planned_end)
        : order.end_time
          ? new Date(order.end_time)
          : new Date()

      let periodKey: string

      switch (timeFrame) {
        case "day":
          periodKey = endDate.toLocaleDateString("de-DE", { day: "2-digit", month: "2-digit", year: "2-digit" })
          break
        case "week":
          const weekNum = Math.ceil(
            (endDate.getDate() - 1 + new Date(endDate.getFullYear(), endDate.getMonth(), 1).getDay()) / 7,
          )
          periodKey = `KW${weekNum} ${endDate.getFullYear()}`
          break
        case "month":
        default:
          periodKey = `${endDate.toLocaleDateString("de-DE", { month: "short" })} ${endDate.getFullYear()}`
          break
      }

      if (!groupedData[periodKey]) {
        groupedData[periodKey] = {}
      }

      const machineKey = order.machine_id
      const quantity = order.actual_quantity || order.target_quantity || order.quantity || 0

      groupedData[periodKey][machineKey] = (groupedData[periodKey][machineKey] || 0) + quantity

      // Also add to total
      if (!groupedData[periodKey]["Gesamt"]) {
        groupedData[periodKey]["Gesamt"] = 0
      }
      groupedData[periodKey]["Gesamt"] += quantity
    })

    // Convert to chart format
    return Object.entries(groupedData)
      .map(([period, machines]) => {
        const result: any = { name: period }

        // Add all machine data including total
        Object.entries(machines).forEach(([machineId, count]) => {
          result[machineId] = count
        })

        return result
      })
      .sort((a, b) => a.name.localeCompare(b.name))
  }, [orders, timeFrame])

  // Get unique machine IDs for legend
  const machineIds = useMemo(() => {
    if (!chartData || chartData.length === 0) return []

    const allKeys = chartData.flatMap((item) => Object.keys(item))
    return [...new Set(allKeys)].filter((key) => key !== "name" && key !== "Gesamt")
  }, [chartData])

  if (loading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Produktionsstatistik</CardTitle>
        </CardHeader>
        <CardContent className="flex items-center justify-center h-[300px]">
          <div className="text-center">Lade Produktionsdaten...</div>
        </CardContent>
      </Card>
    )
  }

  if (error) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Produktionsstatistik</CardTitle>
        </CardHeader>
        <CardContent className="flex items-center justify-center h-[300px]">
          <div className="text-center text-red-500">Fehler beim Laden der Daten: {error}</div>
        </CardContent>
      </Card>
    )
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Produktionsstatistik</CardTitle>
        <Select onValueChange={setTimeFrame} defaultValue={timeFrame}>
          <SelectTrigger className="w-[180px]">
            <SelectValue placeholder="Zeitraum wählen" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="day">Tag</SelectItem>
            <SelectItem value="week">Woche</SelectItem>
            <SelectItem value="month">Monat</SelectItem>
          </SelectContent>
        </Select>
      </CardHeader>
      <CardContent>
        {usingMockData && (
          <Alert className="mb-4 bg-yellow-50 border-yellow-200">
            <AlertDescription>
              Demo-Daten werden angezeigt. Verbinden Sie die Datenbank für echte Daten.
            </AlertDescription>
          </Alert>
        )}

        {debugInfo && <div className="mb-4 text-xs text-gray-500">{debugInfo}</div>}

        {chartData.length === 0 ? (
          <div className="flex items-center justify-center h-[300px] text-gray-500">
            Keine Produktionsdaten für den ausgewählten Zeitraum verfügbar
          </div>
        ) : (
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="name" />
              <YAxis />
              <Tooltip />
              <Legend />
              <Bar dataKey="Gesamt" fill="#8884d8" />
              {/* Render bars for each machine */}
              {machineIds.map((machineId, index) => (
                <Bar key={machineId} dataKey={machineId} fill={`hsl(${(index * 60) % 360}, 70%, 50%)`} />
              ))}
            </BarChart>
          </ResponsiveContainer>
        )}
      </CardContent>
    </Card>
  )
}
