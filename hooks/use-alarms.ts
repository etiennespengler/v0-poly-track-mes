"use client"

import { useState, useEffect } from "react"
import { createClientComponentClient } from "@supabase/auth-helpers-nextjs"
import { mockAlarms } from "@/lib/mock-data"

export function useAlarms() {
  const [alarms, setAlarms] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const supabase = createClientComponentClient()

  useEffect(() => {
    async function fetchAlarms() {
      try {
        setLoading(true)

        // Try to fetch from Supabase
        const { data, error } = await supabase.from("alarms").select("*").order("created_at", { ascending: false })

        if (error) {
          console.warn("Falling back to mock data:", error.message)
          setAlarms(mockAlarms)
        } else if (data && data.length > 0) {
          setAlarms(data)
        } else {
          console.info("No alarms found in database, using mock data")
          setAlarms(mockAlarms)
        }
      } catch (err) {
        console.error("Error fetching alarms:", err)
        setError("Failed to fetch alarms. Using mock data instead.")
        setAlarms(mockAlarms)
      } finally {
        setLoading(false)
      }
    }

    fetchAlarms()
  }, [supabase])

  return { alarms, loading, error }
}
