"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip, Legend } from "recharts"
import { useMachines } from "@/hooks/use-machines"
import { useDataSource } from "@/hooks/use-data-source"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Skeleton } from "@/components/ui/skeleton"
import { Button } from "@/components/ui/button"
import { RefreshCw } from "lucide-react"

export function DowntimeChart() {
  const { machines, loading, error, refetch } = useMachines()
  const { isUsingMockData } = useDataSource()
  const [chartData, setChartData] = useState<{ name: string; value: number }[]>([])

  // Colors for the pie chart
  const COLORS = ["#0088FE", "#00C49F", "#FFBB28", "#FF8042", "#8884d8", "#82ca9d"]

  useEffect(() => {
    if (machines && machines.length > 0) {
      // Filter machines with downtime and sort by downtime (descending)
      const machinesWithDowntime = machines
        .filter((machine) => machine.downtime_minutes && machine.downtime_minutes > 0)
        .sort((a, b) => (b.downtime_minutes || 0) - (a.downtime_minutes || 0))

      // Map to chart data format
      const data = machinesWithDowntime.map((machine) => ({
        name: isUsingMockData ? `[DEMO] ${machine.name}` : machine.name,
        value: machine.downtime_minutes || 0,
      }))

      setChartData(data)
    }
  }, [machines, isUsingMockData])

  // Custom tooltip for the pie chart
  const CustomTooltip = ({ active, payload }: any) => {
    if (active && payload && payload.length) {
      const hours = Math.floor(payload[0].value / 60)
      const minutes = payload[0].value % 60
      return (
        <div className="bg-white p-2 border rounded shadow-sm">
          <p className="font-medium">{payload[0].name}</p>
          <p>
            Stillstandzeit: {hours}h {minutes}min
          </p>
        </div>
      )
    }
    return null
  }

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between pb-2">
        <CardTitle>Stillstandzeiten</CardTitle>
        <Button variant="ghost" size="sm" onClick={() => refetch()} disabled={loading} title="Daten aktualisieren">
          <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} />
        </Button>
      </CardHeader>
      <CardContent>
        {isUsingMockData && (
          <Alert className="mb-4 bg-yellow-50 border-yellow-200">
            <AlertDescription>
              Demo-Modus: Es werden Beispieldaten angezeigt. Konfigurieren Sie die Datenbankverbindung, um echte Daten
              zu sehen.
            </AlertDescription>
          </Alert>
        )}

        {loading ? (
          <div className="flex flex-col items-center justify-center h-[300px] space-y-4">
            <Skeleton className="h-[200px] w-[200px] rounded-full" />
            <Skeleton className="h-4 w-32" />
          </div>
        ) : error ? (
          <div className="flex flex-col items-center justify-center h-[300px] space-y-4">
            <p className="text-red-500">Fehler beim Laden der Daten: {error}</p>
            <Button onClick={() => refetch()}>Erneut versuchen</Button>
          </div>
        ) : chartData.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-[300px]">
            <p className="text-gray-500">Keine Stillstandzeiten verfügbar</p>
          </div>
        ) : (
          <ResponsiveContainer width="100%" height={300}>
            <PieChart>
              <Pie
                data={chartData}
                cx="50%"
                cy="50%"
                labelLine={false}
                outerRadius={80}
                fill="#8884d8"
                dataKey="value"
                nameKey="name"
              >
                {chartData.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                ))}
              </Pie>
              <Tooltip content={<CustomTooltip />} />
              <Legend />
            </PieChart>
          </ResponsiveContainer>
        )}
      </CardContent>
    </Card>
  )
}
