// This console.log will tell us if the file is even being loaded by Next.js
console.log("Loading app/api/thingsboard/webhook/route.ts")

import { type NextRequest, NextResponse } from "next/server"
import { supabase } from "@/lib/supabase"
import type { Database } from "@/lib/database.types"

// Helper to safely stringify and truncate large objects for internal logging
const safeStringifyAndTruncate = (obj: any, maxLength = 2000) => {
  try {
    const str = JSON.stringify(obj)
    if (str.length > maxLength) {
      return `[Payload too large, truncated. Size: ${str.length} bytes]`
    }
    return obj
  } catch (e) {
    return "[Could not stringify payload]"
  }
}

// POST /api/thingsboard/webhook - Generic webhook for ThingsBoard
export async function POST(request: NextRequest) {
  let body: any
  const requestHeaders = Object.fromEntries(request.headers.entries())

  try {
    console.log("Webhook received. Attempting to parse JSON body...")
    body = await request.json()
    console.log("Successfully parsed JSON body. Body size:", JSON.stringify(body).length, "bytes")
    console.log("Request Headers:", requestHeaders)
  } catch (parseError) {
    console.error("Failed to parse JSON body:", parseError)
    // Return 400 Bad Request with minimal body for parsing errors
    return NextResponse.json({}, { status: 400 })
  }

  try {
    const supabaseClient = supabase()
    console.log(
      "Supabase client initialized status:",
      supabaseClient ? "Available" : "Not Available (mock mode or config issue)",
    )

    // --- New Logic: Handle Machine Actual Quantity Update ---
    const machineNameHeader = request.headers.get("Device-Name")
    const actualQuantityBody = body["actual quantity"]
    console.log(
      `Checking for Machine Data: Device-Name='${machineNameHeader}', actual quantity='${actualQuantityBody}'`,
    )

    if (machineNameHeader && actualQuantityBody !== undefined) {
      const machineId = machineNameHeader // Assuming Device-Name directly maps to machine_id
      const actualQuantity = Number(actualQuantityBody)

      if (isNaN(actualQuantity) || actualQuantity < 0) {
        console.error("Invalid 'actual quantity' provided:", actualQuantityBody)
        // Return 400 Bad Request with minimal body for invalid input
        return NextResponse.json({}, { status: 400 })
      }

      const newMachineData: Omit<Database["public"]["Tables"]["machine_data"]["Insert"], "id"> = {
        machine_id: machineId,
        timestamp: new Date().toISOString(),
        actual_quantity: actualQuantity,
        status: null,
        production_rate: null,
        target_quantity: null,
        downtime_reason: null,
        energy_consumption: null,
      }

      if (!supabaseClient) {
        console.warn("Supabase client not available for machine data update. Using mock mode.")
        // Return 200 OK with minimal body for mock mode success
        return NextResponse.json({}, { status: 200 })
      }

      console.log("Attempting to insert machine data into Supabase:", newMachineData)
      const { data, error } = await supabaseClient.from("machine_data").insert(newMachineData).select().single()

      if (error) {
        console.error("Error inserting machine data into Supabase:", error)
        // Return 500 Internal Server Error with minimal body for database errors
        return NextResponse.json({}, { status: 500 })
      }

      console.log(`Successfully inserted new machine data for ${machineId}:`, data)
      // Return 200 OK with minimal body for successful machine update
      return NextResponse.json({}, { status: 200 })
    }

    // --- Existing Logic: Fallback to Order Data Update (if no machine data in headers/body) ---
    let orderId: string | null = null
    const updateData: any = { updated_at: new Date().toISOString() }

    // Check various formats for orderId and quantities
    if (body.orderId) {
      orderId = body.orderId
      if (body.actualQuantity !== undefined) updateData.actual_quantity = Number(body.actualQuantity)
      if (body.targetQuantity !== undefined) updateData.target_quantity = Number(body.targetQuantity)
      console.log("Detected Order Format 1 (direct telemetry). Order ID:", orderId)
    } else if (body.values && body.values.orderId) {
      orderId = body.values.orderId
      if (body.values.actualQuantity !== undefined) updateData.actual_quantity = Number(body.values.actualQuantity)
      if (body.values.targetQuantity !== undefined) updateData.target_quantity = Number(body.values.targetQuantity)
      console.log("Detected Order Format 2 (nested in values). Order ID:", orderId)
    } else if (body.attributes && body.attributes.orderId) {
      orderId = body.attributes.orderId
      if (body.attributes.actualQuantity !== undefined)
        updateData.actual_quantity = Number(body.attributes.actualQuantity)
      if (body.attributes.targetQuantity !== undefined)
        updateData.target_quantity = Number(body.attributes.targetQuantity)
      console.log("Detected Order Format 3 (nested in attributes). Order ID:", orderId)
    } else if (Array.isArray(body) && body.length > 0 && body[0].values) {
      const firstItem = body[0]
      if (firstItem.values.orderId) {
        orderId = firstItem.values.orderId
        if (firstItem.values.actualQuantity !== undefined)
          updateData.actual_quantity = Number(firstItem.values.actualQuantity)
        if (firstItem.values.targetQuantity !== undefined)
          updateData.target_quantity = Number(firstItem.values.targetQuantity)
      }
      console.log("Detected Order Format 4 (array of telemetry). Order ID:", orderId)
    }

    if (!orderId) {
      console.error("Could not extract orderId or machine data from payload/headers.")
      // Return 400 Bad Request with minimal body if no orderId found
      return NextResponse.json({}, { status: 400 })
    }

    if (!supabaseClient) {
      console.warn("Supabase client not available for order update. Using mock mode.")
      // Return 200 OK with minimal body for mock mode success
      return NextResponse.json({}, { status: 200 })
    }

    // Only update if we have actual data to update (beyond just updated_at)
    if (Object.keys(updateData).length === 1 && updateData.updated_at) {
      console.log("No quantity data to update for order. Only 'updated_at' present.")
      // Return 200 OK with minimal body if no relevant data to update
      return NextResponse.json({}, { status: 200 })
    }

    console.log(`Attempting to update order ${orderId} with data:`, updateData)
    const { data, error } = await supabaseClient
      .from("orders")
      .update(updateData)
      .eq("id", orderId)
      .select("id, target_quantity, actual_quantity, updated_at")
      .single()

    if (error) {
      console.error(`Error updating order ${orderId}:`, error)
      // Return 400 Bad Request with minimal body for database errors related to order update
      return NextResponse.json({}, { status: 400 })
    }

    console.log("Order webhook processed successfully. Updated data:", data)
    // Return 200 OK with minimal body for successful order update
    return NextResponse.json({}, { status: 200 })
  } catch (error) {
    console.error("ThingsBoard webhook caught an unexpected error:", error)
    // Return 500 Internal Server Error with minimal body for any uncaught exceptions
    return NextResponse.json({}, { status: 500 })
  }
}
