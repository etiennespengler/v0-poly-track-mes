"use client"

import { useState } from "react"
import { mockOrders } from "@/lib/mock-data"

export function useOrders() {
  const [orders, setOrders] = useState(mockOrders)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const addOrder = async (order: any) => {
    const newOrder = {
      ...order,
      id: `AUF${(orders.length + 1).toString().padStart(3, "0")}`,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    }
    setOrders([...orders, newOrder])
    return newOrder
  }

  const updateOrder = async (id: string, updates: any) => {
    const updatedOrders = orders.map((order) =>
      order.id === id ? { ...order, ...updates, updated_at: new Date().toISOString() } : order,
    )
    setOrders(updatedOrders)
    return updatedOrders.find((o) => o.id === id)
  }

  const deleteOrder = async (id: string) => {
    setOrders(orders.filter((order) => order.id !== id))
  }

  const refetch = async () => {
    setOrders(mockOrders)
  }

  return {
    orders,
    loading,
    error,
    addOrder,
    updateOrder,
    deleteOrder,
    refetch,
  }
}
