"use client"

import { useState, useEffect, useCallback } from "react"
import { toast } from "@/components/ui/use-toast"

interface OrderData {
  id: string
  customer: string
  product: string
  target_quantity: number
  actual_quantity: number | null
  status: string
  delivery_date: string
  planned_start: string | null
  planned_end: string | null
  machine_id: string | null
  tool_id: string | null
  updated_at: string
}

export function useOrders() {
  const [orders, setOrders] = useState<OrderData[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [usingMockData, setUsingMockData] = useState(false)

  const fetchOrders = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      console.log("Client: Fetching orders from /api/orders")
      const response = await fetch("/api/orders")
      console.log("Client: Received response status:", response.status)
      const data = await response.json()
      console.log("Client: Received data:", data)

      if (!response.ok) {
        if (data.source === "mock") {
          setUsingMockData(true)
          setOrders(data.data)
          toast({
            title: "Demo-Modus",
            description: "Datenbankverbindung nicht verfügbar. Es werden Beispieldaten angezeigt.",
            variant: "default",
          })
        } else {
          throw new Error(data.error || "Failed to fetch orders")
        }
      } else {
        setUsingMockData(false)
        setOrders(data.data)
      }
    } catch (err: any) {
      console.error("Client: Error fetching orders:", err)
      setError(err.message || "An unexpected error occurred while fetching orders.")
      setUsingMockData(true) // Fallback to mock data if API fails
      // Attempt to load mock data if API fails
      try {
        console.log("Client: Attempting mock data fallback...")
        const mockResponse = await fetch("/api/orders") // This will hit the mock data fallback in the API route
        const mockData = await mockResponse.json()
        if (mockResponse.ok || mockData.source === "mock") {
          setOrders(mockData.data)
          toast({
            title: "Fehler beim Laden der Daten",
            description: "Datenbankverbindung nicht verfügbar. Es werden Beispieldaten angezeigt.",
            variant: "destructive",
          })
        } else {
          throw new Error("Failed to load mock data fallback.")
        }
      } catch (mockErr) {
        console.error("Client: Failed to load mock data fallback:", mockErr)
        setError("Failed to fetch orders and no mock data fallback available.")
        setOrders([])
      }
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    fetchOrders()
  }, [fetchOrders])

  const addOrder = async (order: Partial<OrderData>) => {
    setLoading(true)
    try {
      const response = await fetch("/api/orders", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(order),
      })
      const data = await response.json()
      if (!response.ok) {
        throw new Error(data.error || "Failed to add order")
      }
      fetchOrders() // Re-fetch all orders to ensure consistency
      return data.data
    } catch (err: any) {
      setError(err.message || "An unexpected error occurred while adding order.")
      toast({
        title: "Fehler beim Hinzufügen",
        description: err.message || "Der Auftrag konnte nicht hinzugefügt werden.",
        variant: "destructive",
      })
      return null
    } finally {
      setLoading(false)
    }
  }

  const updateOrder = async (id: string, updates: Partial<OrderData>) => {
    setLoading(true)
    try {
      const response = await fetch(`/api/orders/${id}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(updates),
      })
      const data = await response.json()
      if (!response.ok) {
        throw new Error(data.error || "Failed to update order")
      }
      fetchOrders() // Re-fetch all orders to ensure consistency
      return data.data
    } catch (err: any) {
      setError(err.message || "An unexpected error occurred while updating order.")
      toast({
        title: "Fehler beim Aktualisieren",
        description: err.message || "Der Auftrag konnte nicht aktualisiert werden.",
        variant: "destructive",
      })
      return null
    } finally {
      setLoading(false)
    }
  }

  const deleteOrder = async (id: string) => {
    setLoading(true)
    try {
      const response = await fetch(`/api/orders/${id}`, {
        method: "DELETE",
      })
      const data = await response.json()
      if (!response.ok) {
        throw new Error(data.error || "Failed to delete order")
      }
      fetchOrders() // Re-fetch all orders to ensure consistency
      toast({
        title: "Auftrag gelöscht",
        description: `Auftrag ${id} wurde erfolgreich gelöscht.`,
      })
      return true
    } catch (err: any) {
      setError(err.message || "An unexpected error occurred while deleting order.")
      toast({
        title: "Fehler beim Löschen",
        description: err.message || "Der Auftrag konnte nicht gelöscht werden.",
        variant: "destructive",
      })
      return false
    } finally {
      setLoading(false)
    }
  }

  const refetch = fetchOrders

  return {
    orders,
    loading,
    error,
    usingMockData,
    addOrder,
    updateOrder,
    deleteOrder,
    refetch,
  }
}
