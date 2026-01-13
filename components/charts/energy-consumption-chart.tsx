"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from "recharts"
import { supabase } from "@/lib/supabase"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { RefreshCw, Loader2 } from "lucide-react"

// Mock data as fallback only when database connection fails
const mockData = [
  { name: "Jan 2024", Aktuell: 4000, Vorjahr: 2400 },
  { name: "Feb 2024", Aktuell: 3000, Vorjahr: 1398 },
  { name: "Mär 2024", Aktuell: 2000, Vorjahr: 9800 },
  { name: "Apr 2024", Aktuell: 2780, Vorjahr: 3908 },
  { name: "Mai 2024", Aktuell: 1890, Vorjahr: 4800 },
  { name: "Jun 2024", Aktuell: 2390, Vorjahr: 3800 },
  { name: "Jul 2024", Aktuell: 3490, Vorjahr: 4300 },
]

export function EnergyConsumptionChart() {
  const [timeFrame, setTimeFrame] = useState("month")
  const [energyData, setEnergyData] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [usingMockData, setUsingMockData] = useState(false)

  const currentYear = new Date().getFullYear()
  const previousYear = currentYear - 1

  const fetchEnergyData = async () => {
    setLoading(true)
    setError(null)
    setUsingMockData(false)

    try {
      const supabaseClient = supabase()

      if (!supabaseClient) {
        console.warn("Database not configured, using mock data")
        setEnergyData(mockData)
        setUsingMockData(true)
        setLoading(false)
        return
      }

      // Test database connection first
      const { data: testData, error: testError } = await supabaseClient.from("machines").select("id").limit(1)

      if (testError) {
        console.error("Database connection failed, using mock data:", testError)
        setEnergyData(mockData)
        setUsingMockData(true)
        setLoading(false)
        return
      }

      // Fetch orders in production or completed state
      const { data: orders, error: ordersError } = await supabaseClient
        .from("orders")
        .select(`
          id, 
          quantity, 
          machine_id, 
          product,
          planned_start, 
          planned_end, 
          start_time, 
          end_time, 
          status
        `)
        .in("status", ["production", "completed"])
        .gte("planned_start", `${previousYear}-01-01`)
        .lte("planned_end", `${currentYear}-12-31`)
        .order("planned_start", { ascending: true })

      if (ordersError) {
        console.error("Failed to fetch orders, using mock data:", ordersError)
        setEnergyData(mockData)
        setUsingMockData(true)
        setLoading(false)
        return
      }

      if (!orders || orders.length === 0) {
        console.warn("No orders found, using mock data")
        setEnergyData(mockData)
        setUsingMockData(true)
        setLoading(false)
        return
      }

      // Fetch tools to get cavities based on product matching
      const { data: tools, error: toolsError } = await supabaseClient.from("tools").select("id, product, cavities")

      if (toolsError) {
        console.error("Failed to fetch tools, using mock data:", toolsError)
        setEnergyData(mockData)
        setUsingMockData(true)
        setLoading(false)
        return
      }

      // Create a map of product to cavities
      const productCavitiesMap: { [key: string]: number } = {}
      tools?.forEach((tool) => {
        if (tool.product && tool.cavities) {
          productCavitiesMap[tool.product] = tool.cavities
        }
      })

      // Fetch machine data to get energy consumption values
      const { data: machineData, error: machineDataError } = await supabaseClient
        .from("machine_data")
        .select("machine_id, energy_consumption")
        .not("energy_consumption", "is", null)

      if (machineDataError) {
        console.error("Failed to fetch machine data, using mock data:", machineDataError)
        setEnergyData(mockData)
        setUsingMockData(true)
        setLoading(false)
        return
      }

      // Create a map of machine_id to energy_consumption
      const machineEnergyMap: { [key: string]: number } = {}
      machineData?.forEach((data) => {
        if (data.machine_id && data.energy_consumption) {
          if (!machineEnergyMap[data.machine_id]) {
            machineEnergyMap[data.machine_id] = data.energy_consumption
          } else {
            // Use average if multiple records
            machineEnergyMap[data.machine_id] = (machineEnergyMap[data.machine_id] + data.energy_consumption) / 2
          }
        }
      })

      // Process orders and calculate energy consumption
      const monthlyData: { [key: string]: { Aktuell: number; Vorjahr: number } } = {}
      const monthNames = ["Jan", "Feb", "Mär", "Apr", "Mai", "Jun", "Jul", "Aug", "Sep", "Okt", "Nov", "Dez"]

      // Initialize all months for both years
      monthNames.forEach((month) => {
        monthlyData[`${month} ${currentYear}`] = { Aktuell: 0, Vorjahr: 0 }
        monthlyData[`${month} ${previousYear}`] = { Aktuell: 0, Vorjahr: 0 }
      })

      // Calculate energy consumption for each order
      orders.forEach((order) => {
        // Skip if missing required data
        if (!order.machine_id || !order.product || !order.quantity) return

        // Get energy consumption for this machine
        const energyConsumption = machineEnergyMap[order.machine_id] || 100 // Default if not found

        // Get cavities from the tool based on matching product
        const cavities = productCavitiesMap[order.product] || 1 // Default to 1 if not found

        // Calculate total energy for this order using the formula
        const orderEnergy = (energyConsumption * order.quantity) / cavities

        // Determine which month/year to add this energy to
        const orderDate = new Date(
          order.planned_end || order.end_time || order.planned_start || order.start_time || new Date(),
        )
        const year = orderDate.getFullYear()
        const monthIndex = orderDate.getMonth()
        const monthName = monthNames[monthIndex]
        const key = `${monthName} ${year}`

        if (!monthlyData[key]) {
          monthlyData[key] = { Aktuell: 0, Vorjahr: 0 }
        }

        // Add to the appropriate year's data
        if (year === currentYear) {
          monthlyData[key].Aktuell += orderEnergy
        } else if (year === previousYear) {
          monthlyData[key].Vorjahr += orderEnergy
        }
      })

      // Convert to chart data format
      const chartData = monthNames.map((month) => ({
        name: `${month} ${currentYear}`,
        Aktuell: Math.round(monthlyData[`${month} ${currentYear}`]?.Aktuell || 0),
        Vorjahr: Math.round(monthlyData[`${month} ${previousYear}`]?.Vorjahr || 0),
      }))

      setEnergyData(chartData)
      setUsingMockData(false)
      console.log(`Calculated energy data for ${orders.length} orders`)
      console.log(`Found ${Object.keys(productCavitiesMap).length} product-cavity mappings`)
    } catch (err) {
      console.error("Error calculating energy data, using mock data:", err)
      setEnergyData(mockData)
      setUsingMockData(true)
      setError(err instanceof Error ? err.message : "Failed to calculate energy data")
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchEnergyData()
  }, [currentYear, previousYear])

  if (loading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Energieverbrauchsstatistik</CardTitle>
        </CardHeader>
        <CardContent className="flex items-center justify-center h-[300px]">
          <div className="flex items-center">
            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            Lade Energiedaten...
          </div>
        </CardContent>
      </Card>
    )
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Energieverbrauchsstatistik</CardTitle>
        <div className="flex items-center gap-2">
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
          <Button variant="outline" size="sm" onClick={fetchEnergyData}>
            <RefreshCw className="mr-2 h-4 w-4" />
            Aktualisieren
          </Button>
        </div>
      </CardHeader>
      <CardContent>
        {usingMockData && (
          <Alert className="mb-4 bg-yellow-50 border-yellow-200">
            <AlertDescription>⚠️ Datenbankverbindung nicht verfügbar - Demo-Daten werden angezeigt</AlertDescription>
          </Alert>
        )}

        {error && !usingMockData && (
          <Alert variant="destructive" className="mb-4">
            <AlertDescription>
              {error}
              <Button variant="outline" size="sm" className="ml-2" onClick={fetchEnergyData}>
                Erneut versuchen
              </Button>
            </AlertDescription>
          </Alert>
        )}

        <div className="mb-4 text-sm text-muted-foreground">
          Energieverbrauch basierend auf Aufträgen: energy_consumption × quantity ÷ cavities
          <br />
          Werkzeug-Kavitäten werden über Produktübereinstimmung ermittelt
        </div>

        <ResponsiveContainer width="100%" height={300}>
          <LineChart data={energyData}>
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis dataKey="name" />
            <YAxis label={{ value: "Energieverbrauch (kWh)", angle: -90, position: "insideLeft" }} />
            <Tooltip
              formatter={(value: number, name: string) => [
                `${value} kWh`,
                name === "Aktuell" ? `${currentYear}` : `${previousYear}`,
              ]}
            />
            <Legend />
            <Line type="monotone" dataKey="Aktuell" stroke="#8884d8" activeDot={{ r: 8 }} name={`${currentYear}`} />
            <Line type="monotone" dataKey="Vorjahr" stroke="#82ca9d" name={`${previousYear}`} />
          </LineChart>
        </ResponsiveContainer>
      </CardContent>
    </Card>
  )
}
