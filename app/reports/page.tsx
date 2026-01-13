"use client"

import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Button } from "@/components/ui/button"
import { Download, Mail } from "lucide-react"
import { ProductionStatisticsChart } from "@/components/charts/production-statistics-chart"
import { DowntimeChart } from "@/components/charts/downtime-chart"
import { EnergyConsumptionChart } from "@/components/charts/energy-consumption-chart"
import { MaintenanceCostChart } from "@/components/charts/maintenance-cost-chart"
import { CustomizableDashboard } from "@/components/customizable-dashboard"

export default function ReportsPage() {
  const [selectedTab, setSelectedTab] = useState("production")

  const handleExport = (format: "pdf" | "excel") => {
    // Placeholder for export functionality
    console.log(`Exporting as ${format}`)
  }

  const handleEmailReport = () => {
    // Placeholder for email automation
    console.log("Sending report via email")
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-3xl font-bold">Berichte & Analytics</h1>
        <div className="space-x-2">
          <Button onClick={() => handleExport("pdf")} variant="outline">
            <Download className="mr-2 h-4 w-4" /> Als PDF exportieren
          </Button>
          <Button onClick={() => handleExport("excel")} variant="outline">
            <Download className="mr-2 h-4 w-4" /> Als Excel exportieren
          </Button>
          <Button onClick={handleEmailReport} variant="outline">
            <Mail className="mr-2 h-4 w-4" /> Per E-Mail versenden
          </Button>
        </div>
      </div>

      <Tabs defaultValue="production" onValueChange={(value) => setSelectedTab(value)}>
        <TabsList>
          <TabsTrigger value="production">Produktionsstatistik</TabsTrigger>
          <TabsTrigger value="downtime">Stillstandzeiten</TabsTrigger>
          <TabsTrigger value="energy">Energieverbrauch</TabsTrigger>
          <TabsTrigger value="maintenance">Wartungskosten</TabsTrigger>
          <TabsTrigger value="dashboard">Anpassbares Dashboard</TabsTrigger>
        </TabsList>

        <TabsContent value="production">
          <Card>
            <CardHeader>
              <CardTitle>Produktionsstatistik</CardTitle>
            </CardHeader>
            <CardContent>
              <ProductionStatisticsChart />
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="downtime">
          <Card>
            <CardHeader>
              <CardTitle>Stillstandzeiten</CardTitle>
            </CardHeader>
            <CardContent>
              <DowntimeChart />
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="energy">
          <Card>
            <CardHeader>
              <CardTitle>Energieverbrauchsstatistik</CardTitle>
            </CardHeader>
            <CardContent>
              <EnergyConsumptionChart />
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="maintenance">
          <Card>
            <CardHeader>
              <CardTitle>Wartungskosten und Frequenzanalyse</CardTitle>
            </CardHeader>
            <CardContent>
              <MaintenanceCostChart />
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="dashboard">
          <CustomizableDashboard />
        </TabsContent>
      </Tabs>
    </div>
  )
}
