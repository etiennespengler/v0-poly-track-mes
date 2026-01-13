"use client"

import { useState, useEffect } from "react"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Label } from "@/components/ui/label"
import { Input } from "@/components/ui/input"

// Updated mock data for orders
const ordersData = [
  { id: "AUF001", customer: "Acme GmbH", product: "Kunststoffgehäuse A1", quantity: 10000 },
  { id: "AUF002", customer: "TechCorp AG", product: "Spritzgussteile B2", quantity: 50000 },
  { id: "AUF003", customer: "InnoPlast KG", product: "Kunststoffprofile C3", quantity: 25000 },
]

export function OrderSelector({ onOrderSelect }) {
  const [selectedOrder, setSelectedOrder] = useState(null)
  const [quantity, setQuantity] = useState("")

  useEffect(() => {
    if (selectedOrder) {
      const order = ordersData.find((o) => o.id === selectedOrder)
      setQuantity(order.quantity.toString())
      onOrderSelect({ ...order, quantity: Number.parseInt(quantity) || order.quantity })
    }
  }, [selectedOrder, quantity, onOrderSelect])

  return (
    <div className="space-y-4">
      <div className="space-y-2">
        <Label htmlFor="order-select">Auftrag auswählen</Label>
        <Select onValueChange={setSelectedOrder} value={selectedOrder}>
          <SelectTrigger id="order-select">
            <SelectValue placeholder="Wählen Sie einen Auftrag" />
          </SelectTrigger>
          <SelectContent>
            {ordersData.map((order) => (
              <SelectItem key={order.id} value={order.id}>
                {order.id} - {order.customer} - {order.product}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      {selectedOrder && (
        <div className="space-y-2">
          <Label htmlFor="quantity">Stückzahl</Label>
          <Input id="quantity" type="number" value={quantity} onChange={(e) => setQuantity(e.target.value)} min="1" />
        </div>
      )}
    </div>
  )
}
