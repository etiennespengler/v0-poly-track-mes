"use client"

import { useState, useEffect, useCallback } from "react"
import { supabase } from "@/lib/supabase"
import { toast } from "@/components/ui/use-toast"
import type { Database } from "@/lib/database.types"

type Machine = Database["public"]["Tables"]["machines"]["Row"]
type MachineInsert = Database["public"]["Tables"]["machines"]["Insert"]
type MachineUpdate = Database["public"]["Tables"]["machines"]["Update"]

export function useMachines() {
  const [machines, setMachines] = useState<Machine[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const fetchMachines = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const supabaseClient = supabase()
      if (!supabaseClient) {
        throw new Error("Supabase client not configured")
      }

      const { data, error: fetchError } = await supabaseClient.from("machines").select("*")

      if (fetchError) {
        throw fetchError
      }
      setMachines(data || [])
    } catch (err: any) {
      console.error("Error fetching machines:", err.message)
      setError(err.message)
      toast({
        title: "Fehler beim Laden der Maschinen",
        description: err.message,
        variant: "destructive",
      })
    } finally {
      setLoading(false)
    }
  }, [])

  const addMachine = useCallback(async (newMachine: MachineInsert) => {
    try {
      const supabaseClient = supabase()
      if (!supabaseClient) {
        throw new Error("Supabase client not configured")
      }

      const { data, error: insertError } = await supabaseClient.from("machines").insert(newMachine).select().single()

      if (insertError) {
        throw insertError
      }
      setMachines((prev) => (data ? [...prev, data] : prev))
      return data
    } catch (err: any) {
      console.error("Error adding machine:", err.message)
      setError(err.message)
      throw err // Re-throw to be caught by the component
    }
  }, [])

  const updateMachine = useCallback(async (id: string, updatedFields: MachineUpdate) => {
    try {
      const supabaseClient = supabase()
      if (!supabaseClient) {
        throw new Error("Supabase client not configured")
      }

      const { data, error: updateError } = await supabaseClient
        .from("machines")
        .update(updatedFields)
        .eq("id", id)
        .select()
        .single()

      if (updateError) {
        throw updateError
      }
      setMachines((prev) => prev.map((machine) => (machine.id === id ? data : machine)))
      return data
    } catch (err: any) {
      console.error("Error updating machine:", err.message)
      setError(err.message)
      throw err
    }
  }, [])

  const deleteMachine = useCallback(async (id: string) => {
    try {
      const supabaseClient = supabase()
      if (!supabaseClient) {
        throw new Error("Supabase client not configured")
      }

      const { error: deleteError } = await supabaseClient.from("machines").delete().eq("id", id)

      if (deleteError) {
        throw deleteError
      }
      setMachines((prev) => prev.filter((machine) => machine.id !== id))
    } catch (err: any) {
      console.error("Error deleting machine:", err.message)
      setError(err.message)
      throw err
    }
  }, [])

  const updateMachineFirmware = useCallback(async (machineId: string, firmwareJson: string) => {
    try {
      const supabaseClient = supabase()
      if (!supabaseClient) {
        throw new Error("Supabase client not configured")
      }

      const { data, error } = await supabaseClient
        .from("machines")
        .update({ firmware: firmwareJson as any }) // Cast to any because Supabase JSON type might not match directly
        .eq("id", machineId)
        .select()

      if (error) {
        throw error
      }
      // Optionally update local state if needed, or rely on re-fetch after dialog closes
      // For now, we'll just return data and let the component handle UI updates
      return data
    } catch (error: any) {
      console.error("Error updating machine firmware:", error.message)
      throw error
    }
  }, [])

  useEffect(() => {
    fetchMachines()
  }, [fetchMachines])

  return { machines, loading, error, addMachine, updateMachine, deleteMachine, updateMachineFirmware, fetchMachines }
}
