"use client"

import { useState, useEffect } from "react"
import { supabase } from "@/lib/supabase"
import { mockTools } from "@/lib/mock-data"

export function useTools() {
  const [tools, setTools] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const fetchTools = async () => {
    try {
      setLoading(true)
      setError(null)

      const client = supabase()
      if (!client) {
        console.warn("Supabase not configured, using mock data")
        setTools(mockTools)
        setError("Using demo data - database not configured")
        return
      }

      const { data, error: supabaseError } = await client.from("tools").select("*").order("id")

      if (supabaseError) {
        console.warn("Database error, falling back to mock data:", supabaseError.message)
        setTools(mockTools)
        setError(`Database error: ${supabaseError.message}. Using demo data.`)
      } else if (data && data.length > 0) {
        setTools(data)
        console.log("✅ Tools loaded from database")
      } else {
        console.info("No tools found in database, using mock data")
        setTools(mockTools)
        setError("No tools found in database. Using demo data.")
      }
    } catch (err) {
      console.error("Error fetching tools:", err)
      setError("Failed to fetch tools. Using demo data instead.")
      setTools(mockTools)
    } finally {
      setLoading(false)
    }
  }

  const addTool = async (newTool: any) => {
    const client = supabase()
    if (!client) {
      // Add to local state only if no database
      const toolWithId = { ...newTool, id: `WZ${(tools.length + 1).toString().padStart(3, "0")}` }
      setTools([...tools, toolWithId])
      return
    }

    try {
      const { data, error: supabaseError } = await client.from("tools").insert([newTool]).select().single()

      if (supabaseError) {
        throw new Error(supabaseError.message)
      }

      // Refresh tools after adding
      await fetchTools()
      return data
    } catch (err) {
      console.error("Error adding tool:", err)
      // Fallback to local state
      const toolWithId = { ...newTool, id: `WZ${(tools.length + 1).toString().padStart(3, "0")}` }
      setTools([...tools, toolWithId])
      throw err
    }
  }

  const refreshTools = () => {
    fetchTools()
  }

  useEffect(() => {
    fetchTools()
  }, [])

  return {
    tools,
    loading,
    error,
    addTool,
    refreshTools,
  }
}
