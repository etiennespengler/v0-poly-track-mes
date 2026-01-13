"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog"
import { Label } from "@/components/ui/label"
import { PlusCircle } from "lucide-react"

interface Tool {
  id: string
  product: string
  manufacturer: string
  yearBuilt: number
  mountingDimensions: string
  cavities: number
  partWeight: number
}

const initialTools: Tool[] = [
  {
    id: "WZ001",
    product: "Kunststoffgehäuse A1",
    manufacturer: "ToolTech GmbH",
    yearBuilt: 2020,
    mountingDimensions: "500x600",
    cavities: 4,
    partWeight: 150,
  },
  {
    id: "WZ002",
    product: "Spritzgussteile B2",
    manufacturer: "MoldMasters AG",
    yearBuilt: 2019,
    mountingDimensions: "600x700",
    cavities: 8,
    partWeight: 75,
  },
  {
    id: "WZ003",
    product: "Kunststoffprofile C3",
    manufacturer: "InjectionPro KG",
    yearBuilt: 2021,
    mountingDimensions: "400x500",
    cavities: 2,
    partWeight: 200,
  },
]

export function ToolParkView() {
  const [tools, setTools] = useState<Tool[]>(initialTools)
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

  const filteredTools = tools.filter(
    (tool) =>
      tool.id.toLowerCase().includes(searchTerm.toLowerCase()) ||
      tool.product.toLowerCase().includes(searchTerm.toLowerCase()) ||
      tool.manufacturer.toLowerCase().includes(searchTerm.toLowerCase()),
  )

  const handleAddTool = (e: React.FormEvent) => {
    e.preventDefault()
    setTools([...tools, { ...newTool, id: `WZ${(tools.length + 1).toString().padStart(3, "0")}` }])
    setNewTool({
      id: "",
      product: "",
      manufacturer: "",
      yearBuilt: 0,
      mountingDimensions: "",
      cavities: 0,
      partWeight: 0,
    })
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Werkzeugübersicht</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="flex justify-between items-center mb-4">
          <Input
            placeholder="Suche nach Werkzeug-ID, Produkt oder Hersteller..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="max-w-sm"
          />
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
            {filteredTools.map((tool) => (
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
      </CardContent>
    </Card>
  )
}
