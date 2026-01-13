// This console.log will tell us if the file is even being loaded by Next.js
console.log("Loading app/api/thingsboard/webhook/route.ts")

import { type NextRequest, NextResponse } from "next/server"
import { supabase } from "@/lib/supabase"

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

    // --- New Logic: Handle Machine Actual Quantity Update for Linked Order ---
    const machineIdFromHeader = request.headers.get("Device-Name") // This is the machine ID
    const incomingActualQuantity = body["actual quantity"] // Use a distinct variable name
    console.log(
      `Checking for Machine Data: Device-Name='${machineIdFromHeader}', incoming actual quantity='${incomingActualQuantity}'`,
    )

    if (machineIdFromHeader && incomingActualQuantity !== undefined) {
      const actualQuantityValue = Number(incomingActualQuantity)

      if (isNaN(actualQuantityValue) || actualQuantityValue < 0) {
        console.error("Invalid 'actual quantity' provided for machine update:", incomingActualQuantity)
        return NextResponse.json({}, { status: 400 })
      }

      if (!supabaseClient) {
        console.warn("Supabase client not available for machine-linked order update. Using mock mode.")
        return NextResponse.json({}, { status: 200 })
      }

      console.log(`Attempting to find active order linked to machine: ${machineIdFromHeader}`)
      // Query the orders table to find an order assigned to this machine that is in 'planning' or 'production' status
      const { data: orderData, error: orderError } = await supabaseClient
        .from("orders")
        .select("id")
        .eq("machine_id", machineIdFromHeader)
        .in("status", ["planning", "production"]) // Assuming these are the active states
        .single() // Assumes a machine is only assigned to one active order at a time

      if (orderError) {
        // If no row found, it's not an error, just means no active order.
        // If it's a true database error, log it.
        if (orderError.code === "PGRST116") {
          // No rows found for single()
          console.warn(`No active order found for machine ${machineIdFromHeader}. No order quantity updated.`)
          return NextResponse.json({}, { status: 200 })
        }
        console.error(`Error fetching order for machine ${machineIdFromHeader}:`, orderError)
        return NextResponse.json({}, { status: 500 })
      }

      const linkedOrderId = orderData.id
      console.log(
        `Machine ${machineIdFromHeader} is linked to active order: ${linkedOrderId}. Attempting to update order quantity.`,
      )

      const { data: orderUpdateData, error: orderUpdateError } = await supabaseClient
        .from("orders")
        .update({ actual_quantity: actualQuantityValue, updated_at: new Date().toISOString() })
        .eq("id", linkedOrderId)
        .select("id, actual_quantity, target_quantity")
        .single()

      if (orderUpdateError) {
        console.error(`Error updating actual_quantity for order ${linkedOrderId}:`, orderUpdateError)
        return NextResponse.json({}, { status: 500 })
      }

      console.log(`Successfully updated order ${linkedOrderId} actual_quantity:`, orderUpdateData)
      return NextResponse.json({}, { status: 200 })
    }

    // --- Existing Logic: Fallback to Direct Order Data Update (if no machine data in headers/body) ---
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
      console.error("Could not extract orderId or machine data from payload/headers. No action taken.")
      return NextResponse.json({}, { status: 400 })
    }

    if (!supabaseClient) {
      console.warn("Supabase client not available for direct order update. Using mock mode.")
      return NextResponse.json({}, { status: 200 })
    }

    // Only update if we have actual data to update (beyond just updated_at)
    if (Object.keys(updateData).length === 1 && updateData.updated_at) {
      console.log("No quantity data to update for order. Only 'updated_at' present.")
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
      return NextResponse.json({}, { status: 400 })
    }

    console.log("Order webhook processed successfully. Updated data:", data)
    return NextResponse.json({}, { status: 200 })
  } catch (error) {
    console.error("ThingsBoard webhook caught an unexpected error:", error)
    return NextResponse.json({}, { status: 500 })
  }
}
