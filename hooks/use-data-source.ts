"use client"

import { useState, useEffect } from "react"
import { supabase } from "@/lib/supabase"

export type DataSourceStatus = "mock-no-db" | "mock-db-error" | "live"

export function useDataSource() {
  const [status, setStatus] = useState<DataSourceStatus>("mock-no-db")
  const [isUsingMockData, setIsUsingMockData] = useState(true)

  useEffect(() => {
    const checkSupabaseConnection = async () => {
      try {
        // Get the Supabase client instance
        const supabaseClient = supabase()

        if (!supabaseClient) {
          console.warn("Supabase client not configured - using mock data")
          setStatus("mock-no-db")
          setIsUsingMockData(true)
          return
        }

        // Test the connection
        const { data, error } = await supabaseClient.from("machines").select("id").limit(1)

        if (error) {
          console.error("Supabase connection error:", error)
          setStatus("mock-db-error")
          setIsUsingMockData(true)
        } else {
          console.log("Supabase connected successfully")
          setStatus("live")
          setIsUsingMockData(false)
        }
      } catch (error) {
        console.error("Error checking Supabase connection:", error)
        setStatus("mock-db-error")
        setIsUsingMockData(true)
      }
    }

    checkSupabaseConnection()
  }, [])

  return { status, isLive: status === "live", isUsingMockData }
}
