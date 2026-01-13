"use client"

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { useMachineData } from "@/hooks/use-machine-data"
import { Loader2 } from "lucide-react"

export function MachineDetailView({ machineId }: { machineId: string }) {
  const { data: machineData, loading, error } = useMachineData(machineId)

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="h-8 w-8 animate-spin" />
        <span className="ml-2">Lade Maschinendaten...</span>
      </div>
    )
  }

  if (error) {
    return <div className="text-red-600">Fehler beim Laden der Maschinendaten: {error}</div>
  }

  if (!machineData) {
    return <div className="text-gray-500">Keine aktuellen Daten für diese Maschine verfügbar.</div>
  }

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-4">
        <Card>
          <CardHeader>
            <CardTitle>Temperatur</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-bold">{machineData.temperature || 0}°C</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Druck</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-bold">{machineData.pressure || 0} bar</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Geschwindigkeit</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-bold">{machineData.speed || 0} U/min</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Materialfüllstand</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-bold">{machineData.material_level || 0}%</p>
          </CardContent>
        </Card>
      </div>
      <Card>
        <CardHeader>
          <CardTitle>Energieverbrauch</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-2xl font-bold">{machineData.energy_consumption || 0} kWh</p>
        </CardContent>
      </Card>
      <Card>
        <CardHeader>
          <CardTitle>Qualitätsindex</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-2xl font-bold">{machineData.quality_index || 0}%</p>
        </CardContent>
      </Card>
      <Card>
        <CardHeader>
          <CardTitle>Produktionsdaten</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-2">
            <p>Schusszähler: {machineData.shot_count || 0}</p>
            <p>Zykluszeit: {machineData.cycle_time || 0} s</p>
            <p>Produktionszähler: {machineData.production_count || 0} Teile</p>
            <p>Letzte Aktualisierung: {new Date(machineData.timestamp).toLocaleString("de-DE")}</p>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
