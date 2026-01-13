"use client"

import { useState, useEffect } from "react"
import { supabase, isSupabaseConfigured, testSupabaseConnection } from "@/lib/supabase"
import type { Database } from "@/lib/database.types"
import { mockMachineData } from "@/lib/mock-data"

type MachineData = Database["public"]["Tables"]["machine_data"]["Row"]

export function useMachineData(machineId: string) {
  const [data, setData] = useState<MachineData | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [usingMockData, setUsingMockData] = useState(false)

  useEffect(() => {
    if (!machineId) return

    fetchLatestData()

    // Only set up real-time subscription if we have a working connection
    let subscription: any = null

    const setupRealtimeSubscription = async () => {
      if (isSupabaseConfigured && (await testSupabaseConnection())) {
        try {
          const client = supabase()
          if (client) {
            subscription = client
              .channel(`machine_data_${machineId}`)
              .on(
                "postgres_changes",
                {
                  event: "INSERT",
                  schema: "public",
                  table: "machine_data",
                  filter: `machine_id=eq.${machineId}`,
                },
                (payload) => {
                  setData(payload.new as MachineData)
                  setUsingMockData(false)
                },
              )
              .subscribe()
          }
        } catch (err) {
          console.warn("Failed to set up real-time subscription:", err)
        }
      }
    }

    setupRealtimeSubscription()

    return () => {
      if (subscription) {
        subscription.unsubscribe()
      }
    }
  }, [machineId])

  const fetchLatestData = async () => {
    try {
      setLoading(true)
      setError(null)

      // If Supabase is not configured, use mock data immediately
      if (!isSupabaseConfigured) {
        console.info(`Supabase not configured, using mock data for machine ${machineId}`)
        const mockData = mockMachineData[machineId] || mockMachineData[`MOCK-${machineId}`]
        setData(mockData || null)
        setUsingMockData(true)
        return
      }

      // Test connection first
      const connectionWorks = await testSupabaseConnection()
      if (!connectionWorks) {
        console.warn(`Database connection failed, using mock data for machine ${machineId}`)
        const mockData = mockMachineData[machineId] || mockMachineData[`MOCK-${machineId}`]
        setData(mockData || null)
        setUsingMockData(true)
        setError("Database connection failed. Using mock data.")
        return
      }

      // Connection works, fetch from Supabase
      const client = supabase()
      if (!client) {
        const mockData = mockMachineData[machineId] || mockMachineData[`MOCK-${machineId}`]
        setData(mockData || null)
        setUsingMockData(true)
        return
      }

      const { data: machineData, error } = await client
        .from("machine_data")
        .select("*")
        .eq("machine_id", machineId)
        .order("timestamp", { ascending: false })
        .limit(1)
        .single()

      if (error && error.code !== "PGRST116") {
        // PGRST116 is "no rows returned" - not an error, just no data
        throw error
      }

      // Successfully connected to Supabase - use real data only (even if null)
      setData(machineData || null)
      setUsingMockData(false)
      if (machineData) {
        console.info(`Loaded machine data for ${machineId} from database`)
      } else {
        console.info(`No machine data found for ${machineId} in database`)
      }
    } catch (err) {
      console.error(`Error fetching data for machine ${machineId}:`, err)
      setError("Failed to connect to database. Using mock data.")
      const mockData = mockMachineData[machineId] || mockMachineData[`MOCK-${machineId}`]
      setData(mockData || null)
      setUsingMockData(true)
    } finally {
      setLoading(false)
    }
  }

  const insertMachineData = async (newData: Omit<MachineData, "id" | "timestamp">) => {
    // Only allow inserting to database if connection works
    if (!isSupabaseConfigured || usingMockData) {
      throw new Error("Database not available. Cannot insert machine data.")
    }

    try {
      const client = supabase()
      if (!client) throw new Error("Supabase client not available")

      const { data: insertedData, error } = await client.from("machine_data").insert(newData).select().single()

      if (error) throw error
      return insertedData
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to insert machine data")
      throw err
    }
  }

  return {
    data,
    loading,
    error,
    usingMockData,
    insertMachineData,
    refetch: fetchLatestData,
  }
}
