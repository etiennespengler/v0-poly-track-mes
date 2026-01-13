"use client"

import type React from "react"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog"
import { Label } from "@/components/ui/label"
import { PlusCircle } from "lucide-react"
import { useTools } from "@/hooks/use-tools"

interface Tool {
  id: string
  product: string
  manufacturer: string
  yearBuilt: number
  mountingDimensions: string
  cavities: number
  partWeight: number
}

export default function ToolsPage() {
  const { tools, loading, error, addTool, refreshTools } = useTools()
  const [searchTerm, setSearchTerm] = useState("")
  const [newTool, setNewTool] = useState<Tool>({
    id: "",
    product: "",
    manufacturer: "",
    yearBuilt: 0,
    mountingDimensions: "",
    cavities: 0,
    partWeight: 0,
  })

  const filteredTools = tools?.filter(
    (tool) =>
      tool.id.toLowerCase().includes(searchTerm.toLowerCase()) ||
      tool.product.toLowerCase().includes(searchTerm.toLowerCase()) ||
      tool.manufacturer.toLowerCase().includes(searchTerm.toLowerCase()),
  )

  const handleAddTool = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      await addTool(newTool)
      setNewTool({
        id: "",
        product: "",
        manufacturer: "",
        yearBuilt: 0,
        mountingDimensions: "",
        cavities: 0,
        partWeight: 0,
      })
    } catch (error) {
      console.error("Error adding tool:", error)
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-3xl font-bold">Werkzeugpark</h1>
        <Dialog>
          <DialogTrigger asChild>
            <Button>
              <PlusCircle className="mr-2 h-4 w-4" /> Neues Werkzeug anlegen
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Neues Werkzeug anlegen</DialogTitle>
            </DialogHeader>
            <form onSubmit={handleAddTool} className="space-y-4">
              <div>
                <Label htmlFor="product">Produkt</Label>
                <Input
                  id="product"
                  value={newTool.product}
                  onChange={(e) => setNewTool({ ...newTool, product: e.target.value })}
                  required
                />
              </div>
              <div>
                <Label htmlFor="manufacturer">Hersteller</Label>
                <Input
                  id="manufacturer"
                  value={newTool.manufacturer}
                  onChange={(e) => setNewTool({ ...newTool, manufacturer: e.target.value })}
                  required
                />
              </div>
              <div>
                <Label htmlFor="yearBuilt">Baujahr</Label>
                <Input
                  id="yearBuilt"
                  type="number"
                  value={newTool.yearBuilt || ""}
                  onChange={(e) => setNewTool({ ...newTool, yearBuilt: Number.parseInt(e.target.value) })}
                  required
                />
              </div>
              <div>
                <Label htmlFor="mountingDimensions">Aufspannmaß</Label>
                <Input
                  id="mountingDimensions"
                  value={newTool.mountingDimensions}
                  onChange={(e) => setNewTool({ ...newTool, mountingDimensions: e.target.value })}
                  required
                />
              </div>
              <div>
                <Label htmlFor="cavities">Kavitäten</Label>
                <Input
                  id="cavities"
                  type="number"
                  value={newTool.cavities || ""}
                  onChange={(e) => setNewTool({ ...newTool, cavities: Number.parseInt(e.target.value) })}
                  required
                />
              </div>
              <div>
                <Label htmlFor="partWeight">Teilegewicht (g)</Label>
                <Input
                  id="partWeight"
                  type="number"
                  value={newTool.partWeight || ""}
                  onChange={(e) => setNewTool({ ...newTool, partWeight: Number.parseFloat(e.target.value) })}
                  required
                />
              </div>
              <Button type="submit">Werkzeug hinzufügen</Button>
            </form>
          </DialogContent>
        </Dialog>
      </div>
      <Card>
        <CardHeader>
          <CardTitle>Werkzeugübersicht</CardTitle>
        </CardHeader>
        <CardContent>
          {loading && (
            <div className="flex justify-center items-center py-8">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-gray-900"></div>
              <span className="ml-2">Lade Werkzeuge...</span>
            </div>
          )}

          {error && (
            <div className="bg-yellow-50 border border-yellow-200 rounded-md p-4 mb-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center">
                  <span className="text-yellow-600">⚠️ {error}</span>
                </div>
                <Button variant="outline" size="sm" onClick={refreshTools}>
                  Erneut versuchen
                </Button>
              </div>
            </div>
          )}

          {!loading && (
            <>
              <Input
                placeholder="Suche nach Werkzeug-ID, Produkt oder Hersteller..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="mb-4"
              />
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Werkzeug ID</TableHead>
                    <TableHead>Produkt</TableHead>
                    <TableHead>Hersteller</TableHead>
                    <TableHead>Baujahr</TableHead>
                    <TableHead>Aufspannmaß</TableHead>
                    <TableHead>Kavitäten</TableHead>
                    <TableHead>Teilegewicht (g)</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredTools?.map((tool) => (
                    <TableRow key={tool.id}>
                      <TableCell>{tool.id}</TableCell>
                      <TableCell>{tool.product}</TableCell>
                      <TableCell>{tool.manufacturer}</TableCell>
                      <TableCell>{tool.yearBuilt}</TableCell>
                      <TableCell>{tool.mountingDimensions}</TableCell>
                      <TableCell>{tool.cavities}</TableCell>
                      <TableCell>{tool.partWeight}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
