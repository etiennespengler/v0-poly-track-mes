"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from "recharts"
import { Button } from "@/components/ui/button"
import { ChevronLeft, ChevronRight, RefreshCw } from "lucide-react"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { supabase } from "@/lib/supabase"

// Fallback mock data in case database connection fails
const mockData = [
  { name: "Jan", Kosten: 4000, Frequenz: 24 },
  { name: "Feb", Kosten: 3000, Frequenz: 13 },
  { name: "Mär", Kosten: 2000, Frequenz: 98 },
  { name: "Apr", Kosten: 2780, Frequenz: 39 },
  { name: "Mai", Kosten: 1890, Frequenz: 48 },
  { name: "Jun", Kosten: 2390, Frequenz: 38 },
  { name: "Jul", Kosten: 3490, Frequenz: 43 },
  { name: "Aug", Kosten: 3200, Frequenz: 33 },
  { name: "Sep", Kosten: 2800, Frequenz: 29 },
  { name: "Okt", Kosten: 3100, Frequenz: 31 },
  { name: "Nov", Kosten: 2700, Frequenz: 27 },
  { name: "Dez", Kosten: 3600, Frequenz: 36 },
]

// Month names in German
const monthNames = ["Jan", "Feb", "Mär", "Apr", "Mai", "Jun", "Jul", "Aug", "Sep", "Okt", "Nov", "Dez"]

export function MaintenanceCostChart() {
  const [selectedYear, setSelectedYear] = useState(new Date().getFullYear())
  const [chartData, setChartData] = useState(mockData)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [usingMockData, setUsingMockData] = useState(false)

  const fetchMaintenanceData = async () => {
    setLoading(true)
    setError(null)

    try {
      const client = supabase()

      if (!client) {
        console.log("No Supabase client available, using mock data")
        setUsingMockData(true)
        setChartData(mockData)
        setLoading(false)
        return
      }

      // Fetch maintenance tasks for the selected year using scheduled_date
      const { data: tasks, error } = await client
        .from("maintenance_tasks")
        .select("*")
        .gte("scheduled_date", `${selectedYear}-01-01`)
        .lte("scheduled_date", `${selectedYear}-12-31`)

      if (error) {
        console.error("Error fetching maintenance tasks:", error)
        setError("Fehler beim Laden der Wartungsaufgaben")
        setUsingMockData(true)
        setChartData(mockData)
        setLoading(false)
        return
      }

      console.log(`Fetched ${tasks?.length || 0} maintenance tasks for ${selectedYear}`)

      // Initialize data for all months
      const monthlyData = monthNames.map((name, index) => ({
        name,
        month: index + 1,
        Kosten: 0,
        Frequenz: 0,
      }))

      // Process tasks and calculate costs and frequency
      if (tasks && tasks.length > 0) {
        tasks.forEach((task) => {
          if (task.scheduled_date) {
            const taskDate = new Date(task.scheduled_date)
            const month = taskDate.getMonth() // 0-based index

            // Calculate cost as 100 * duration_hours
            const durationHours = task.duration_hours || 0
            const cost = 100 * durationHours

            // Update monthly data
            monthlyData[month].Kosten += cost
            monthlyData[month].Frequenz += 1
          }
        })
      }

      console.log("Processed monthly data:", monthlyData)
      setChartData(monthlyData)
      setUsingMockData(false)
    } catch (err) {
      console.error("Failed to fetch maintenance data:", err)
      setError("Fehler beim Laden der Daten")
      setUsingMockData(true)
      setChartData(mockData)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchMaintenanceData()
  }, [selectedYear])

  const navigateYear = (direction: number) => {
    setSelectedYear((prev) => prev + direction)
  }

  const formatCurrency = (value: number) => {
    return `${value.toLocaleString("de-DE")} €`
  }

  const CustomTooltip = ({ active, payload, label }: any) => {
    if (active && payload && payload.length) {
      return (
        <div className="bg-white p-3 border rounded shadow-sm">
          <p className="font-bold">
            {label} {selectedYear}
          </p>
          <p className="text-[#8884d8]">Kosten: {formatCurrency(payload[0].value)}</p>
          <p className="text-[#82ca9d]">Anzahl: {payload[1].value} Wartungen</p>
        </div>
      )
    }
    return null
  }

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between pb-2">
        <CardTitle>Wartungskosten und Frequenzanalyse</CardTitle>
        <div className="flex items-center space-x-2">
          <Button variant="outline" size="icon" onClick={() => navigateYear(-1)} aria-label="Vorheriges Jahr">
            <ChevronLeft className="h-4 w-4" />
          </Button>
          <span className="font-medium">{selectedYear}</span>
          <Button variant="outline" size="icon" onClick={() => navigateYear(1)} aria-label="Nächstes Jahr">
            <ChevronRight className="h-4 w-4" />
          </Button>
          <Button
            variant="outline"
            size="icon"
            onClick={fetchMaintenanceData}
            disabled={loading}
            aria-label="Aktualisieren"
          >
            <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} />
          </Button>
        </div>
      </CardHeader>
      <CardContent>
        {usingMockData && (
          <Alert className="mb-4 bg-yellow-50 border-yellow-200">
            <AlertDescription>⚠️ Datenbankverbindung nicht verfügbar - Demo-Daten werden angezeigt</AlertDescription>
          </Alert>
        )}

        {error && (
          <Alert className="mb-4 bg-red-50 border-red-200">
            <AlertDescription>❌ {error}</AlertDescription>
          </Alert>
        )}

        {loading ? (
          <div className="flex justify-center items-center h-[300px]">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
          </div>
        ) : (
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="name" />
              <YAxis yAxisId="left" orientation="left" stroke="#8884d8" />
              <YAxis yAxisId="right" orientation="right" stroke="#82ca9d" />
              <Tooltip content={<CustomTooltip />} />
              <Legend />
              <Bar yAxisId="left" dataKey="Kosten" name="Wartungskosten (€)" fill="#8884d8" />
              <Bar yAxisId="right" dataKey="Frequenz" name="Wartungsfrequenz" fill="#82ca9d" />
            </BarChart>
          </ResponsiveContainer>
        )}

        <div className="mt-4 text-sm text-gray-500">
          <p>Kostenberechnung: 100€ × Wartungsdauer (Stunden)</p>
        </div>
      </CardContent>
    </Card>
  )
}
