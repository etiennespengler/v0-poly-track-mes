"use client"

import React, { useState } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Alert, AlertDescription } from "@/components/ui/alert"
import {
  FolderSyncIcon as Sync,
  PlusCircle,
  ClipboardList,
  Factory,
  Truck,
  AlertTriangle,
  Loader2,
  AlertCircle,
} from "lucide-react"
import { useOrders } from "@/hooks/use-orders"
import { DataSourceIndicator } from "@/components/data-source-indicator"
import { isSupabaseConfigured } from "@/lib/supabase"

const statusIcons = {
  new: PlusCircle,
  planning: ClipboardList,
  production: Factory,
  shipping: Truck,
  completed: Factory,
  delayed: AlertTriangle,
}

const statusColors = {
  new: "bg-blue-100 text-blue-800",
  planning: "bg-yellow-100 text-yellow-800",
  production: "bg-green-100 text-green-800",
  shipping: "bg-purple-100 text-purple-800",
  completed: "bg-gray-100 text-gray-800",
  delayed: "bg-red-100 text-red-800",
}

const statusLabels = {
  new: "Neuer Auftrag",
  planning: "Auftrag in Planung",
  production: "Auftrag in Produktion",
  shipping: "Auftrag in Versand",
  completed: "Abgeschlossen",
  delayed: "Verzögerung",
}

export default function OrdersPage() {
  const { orders, loading, error, usingMockData } = useOrders()
  const [searchTerm, setSearchTerm] = useState("")

  const filteredOrders = orders.filter(
    (order) =>
      order.id.toLowerCase().includes(searchTerm.toLowerCase()) ||
      order.customer.toLowerCase().includes(searchTerm.toLowerCase()) ||
      order.product.toLowerCase().includes(searchTerm.toLowerCase()) ||
      order.status.toLowerCase().includes(searchTerm.toLowerCase()),
  )

  const handleSyncWithSAGE = () => {
    if (usingMockData) {
      alert("Synchronisierung nicht verfügbar - Datenbank nicht verbunden.")
      return
    }
    console.log("Synchronizing with SAGE ERP...")
    alert("Synchronisierung mit SAGE ERP gestartet.")
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="h-8 w-8 animate-spin" />
        <span className="ml-2">Lade Aufträge...</span>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div className="flex items-center gap-4">
          <h1 className="text-3xl font-bold">Aufträge</h1>
          <DataSourceIndicator usingMockData={usingMockData} isConfigured={isSupabaseConfigured} />
        </div>
        <Button onClick={handleSyncWithSAGE} disabled={usingMockData}>
          <Sync className="mr-2 h-4 w-4" /> Sync mit SAGE (ERP)
        </Button>
      </div>

      {usingMockData && (
        <Alert>
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>
            {!isSupabaseConfigured
              ? "Keine Datenbankverbindung konfiguriert. Verwende Beispieldaten zur Demonstration."
              : "Datenbankverbindung fehlgeschlagen. Verwende Beispieldaten. Funktionen zum Bearbeiten sind deaktiviert."}
          </AlertDescription>
        </Alert>
      )}

      {error && (
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      <Card>
        <CardHeader>
          <CardTitle>Auftragsübersicht</CardTitle>
        </CardHeader>
        <CardContent>
          <Input
            placeholder="Suche nach Auftragsnummer, Kunde, Produkt oder Status..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="mb-4"
          />
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Auftragsnummer</TableHead>
                <TableHead>Kunde</TableHead>
                <TableHead>Produktbezeichnung</TableHead>
                <TableHead>Liefertermin</TableHead>
                <TableHead>Plan Start</TableHead>
                <TableHead>Plan Ende</TableHead>
                <TableHead>Stückzahl Soll</TableHead>
                <TableHead>Stückzahl Ist</TableHead>
                <TableHead>Maschine</TableHead>
                <TableHead>Werkzeug</TableHead>
                <TableHead>Auftragsstatus</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredOrders.map((order) => (
                <TableRow key={order.id}>
                  <TableCell>{order.id}</TableCell>
                  <TableCell>{order.customer}</TableCell>
                  <TableCell>{order.product}</TableCell>
                  <TableCell>{order.delivery_date}</TableCell>
                  <TableCell>{order.planned_start}</TableCell>
                  <TableCell>{order.planned_end}</TableCell>
                  <TableCell>{order.target_quantity}</TableCell>
                  <TableCell>{order.actual_quantity}</TableCell>
                  <TableCell>{order.machine_id || "-"}</TableCell>
                  <TableCell>{order.tool_id || "-"}</TableCell>
                  <TableCell>
                    <Badge className={`flex items-center w-fit gap-1 ${statusColors[order.status]}`}>
                      {React.createElement(statusIcons[order.status], { className: "h-4 w-4" })}
                      {statusLabels[order.status]}
                    </Badge>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  )
}
