import { type NextRequest, NextResponse } from "next/server"
import { supabase } from "@/lib/supabase"
import { sendOrderTelemetryToThingsBoard } from "@/app/actions/thingsboard-actions"

// Helper function to find the current active order for a machine
async function getCurrentOrderForMachine(machineId: string) {
  const supabaseClient = supabase()
  if (!supabaseClient) {
    console.error("❌ getCurrentOrderForMachine: Supabase client is NOT available.")
    return null
  }

  console.log(`🔍 getCurrentOrderForMachine: Searching for current active order for machine_id: ${machineId}`)
  // Fetch all orders assigned to this machine, ordered by planned_start
  const { data: orders, error } = await supabaseClient
    .from("orders")
    .select("*")
    .eq("machine_id", machineId)
    .order("planned_start", { ascending: true }) // Earliest start date first

  if (error) {
    console.error("❌ getCurrentOrderForMachine: Error fetching orders:", error.message, error.details)
    return null
  }

  // Filter in application to find the first uncompleted order
  const currentOrder = orders.find((order) => (order.actual_quantity || 0) < (order.target_quantity || 0))

  if (currentOrder) {
    console.log(`✅ getCurrentOrderForMachine: Found current order: ${currentOrder.id} for machine ${machineId}`)
  } else {
    console.log(`ℹ️ getCurrentOrderForMachine: No active orders found for machine ${machineId}.`)
  }
  return currentOrder
}

// Helper function to find the next order for a machine
async function getNextOrderForMachine(machineId: string) {
  const supabaseClient = supabase()
  if (!supabaseClient) {
    console.error("❌ getNextOrderForMachine: Supabase client is NOT available.")
    return null
  }

  console.log(`🔍 getNextOrderForMachine: Searching for next order for machine_id: ${machineId}`)
  // Fetch all orders assigned to this machine, ordered by planned_start
  const { data: orders, error } = await supabaseClient
    .from("orders")
    .select("*")
    .eq("machine_id", machineId)
    .order("planned_start", { ascending: true }) // Earliest start date first

  if (error) {
    console.error("❌ getNextOrderForMachine: Error fetching orders:", error.message, error.details)
    return null
  }

  // Filter in application to find the first uncompleted order
  const nextOrder = orders.find((order) => (order.actual_quantity || 0) < (order.target_quantity || 0))

  if (nextOrder) {
    console.log(`✅ getNextOrderForMachine: Found next order: ${nextOrder.id} for machine ${machineId}`)
  } else {
    console.log(`ℹ️ getNextOrderForMachine: No uncompleted orders found for machine ${machineId}.`)
  }
  return nextOrder
}

// Helper function to get machine ID from machine name
async function getMachineIdFromName(machineName: string) {
  const supabaseClient = supabase()
  if (!supabaseClient) {
    console.error("❌ getMachineIdFromName: Supabase client is NOT available.")
    return null
  }

  console.log(`🔍 getMachineIdFromName: Looking up machine ID for name: ${machineName}`)
  const { data: machine, error } = await supabaseClient
    .from("machines")
    .select("id, name")
    .eq("name", machineName)
    .single()

  if (error) {
    console.error("❌ getMachineIdFromName: Error fetching machine:", error.message, error.details)
    return null
  }

  if (machine) {
    console.log(`✅ getMachineIdFromName: Found machine ID ${machine.id} for name ${machineName}`)
    return machine.id
  }

  console.log(`ℹ️ getMachineIdFromName: No machine found with name ${machineName}`)
  return null
}

// Helper function to check if an order is completed
function isOrderCompleted(actualQuantity: number, targetQuantity: number): boolean {
  return actualQuantity >= targetQuantity
}

// POST /api/thingsboard/telemetry - Receive telemetry data from ThingsBoard
export async function POST(request: NextRequest) {
  console.log("--- TELEMETRY ROUTE HIT ---")
  try {
    const body = await request.json()
    const supabaseClient = supabase()

    console.log("Received ThingsBoard telemetry:", JSON.stringify(body, null, 2))
    console.log("Request headers:", Object.fromEntries(request.headers.entries()))

    // Extract machine/device name from various possible sources
    let machineName = null

    // Try to get device name from headers (common ThingsBoard patterns)
    machineName =
      request.headers.get("device-name") ||
      request.headers.get("devicename") ||
      request.headers.get("x-device-name") ||
      body.deviceName ||
      body.device_name ||
      body.device

    if (!machineName) {
      console.error("❌ Missing machine/device name in request headers or body.")
      console.log("Available headers:", Object.fromEntries(request.headers.entries()))
      console.log("Body keys:", Object.keys(body))
      return NextResponse.json(
        {
          success: false,
          error: "Missing machine/device name in request",
        },
        { status: 400 },
      )
    }

    console.log(`🔍 Extracted machine name: ${machineName}`)

    // Get the actual quantity from the body
    const newActualQuantity = Number(body["actual quantity"] || body.actualQuantity || body.actual_quantity || 0)

    if (newActualQuantity === 0) {
      console.error("❌ Missing or invalid actual quantity in telemetry data.")
      return NextResponse.json(
        {
          success: false,
          error: "Missing or invalid actual quantity in telemetry data",
        },
        { status: 400 },
      )
    }

    console.log(`🔍 Extracted actual quantity: ${newActualQuantity}`)

    if (!supabaseClient) {
      console.error("❌ Supabase client is NOT available. Check lib/supabase.ts and lib/config.ts.")
      return NextResponse.json({
        success: true,
        message: "Telemetry received (mock mode)",
        data: { machineName, newActualQuantity },
        source: "mock",
      })
    }

    // 1. Get machine ID from machine name
    const machineId = await getMachineIdFromName(machineName)
    if (!machineId) {
      console.error(`❌ Machine not found with name: ${machineName}`)
      return NextResponse.json(
        {
          success: false,
          error: `Machine not found with name: ${machineName}`,
        },
        { status: 404 },
      )
    }

    // 2. Find the current active order for this machine
    const currentOrder = await getCurrentOrderForMachine(machineId)
    if (!currentOrder) {
      console.log(`ℹ️ No active order found for machine ${machineName} (ID: ${machineId}). No order quantity updated.`)
      return NextResponse.json({
        success: true,
        message: `No active order found for machine ${machineName}. No order quantity updated.`,
        data: { machineName, machineId, newActualQuantity },
      })
    }

    const orderId = currentOrder.id
    const targetQuantity = currentOrder.target_quantity

    // 3. Update the current order with the new actual quantity
    const updateData = {
      actual_quantity: newActualQuantity,
      updated_at: new Date().toISOString(),
    }

    console.log(`🔍 Attempting to update order ${orderId} with data:`, updateData)
    const { data, error } = await supabaseClient
      .from("orders")
      .update(updateData)
      .eq("id", orderId)
      .select("id, target_quantity, actual_quantity, updated_at, machine_id")
      .single()

    if (error) {
      console.error("❌ Database update error:", error.message, error.details, error.hint)
      return NextResponse.json(
        {
          success: false,
          error: error.message,
        },
        { status: 400 },
      )
    }
    console.log("✅ Order updated successfully:", data)

    const orderCompleted = isOrderCompleted(data.actual_quantity, data.target_quantity)
    console.log(
      `Order completion check: actual_quantity (${data.actual_quantity}) >= target_quantity (${data.target_quantity}) = ${orderCompleted}`,
    )

    let nextOrderData = null
    let machineStatusMessage = ""

    if (orderCompleted) {
      console.log(`Order ${orderId} is completed! Processing machine transition for machine ${machineId}...`)

      // 1. Remove the machine from the completed order
      console.log(`🔍 Attempting to unassign machine ${machineId} from completed order ${orderId}.`)
      const { error: unassignError } = await supabaseClient
        .from("orders")
        .update({
          machine_id: null,
          updated_at: new Date().toISOString(),
        })
        .eq("id", orderId)

      if (unassignError) {
        console.error(
          "❌ Error unassigning machine from completed order:",
          unassignError.message,
          unassignError.details,
        )
        machineStatusMessage = "Order completed, but failed to unassign machine."
      } else {
        console.log(`✅ Machine ${machineId} unassigned from completed order ${orderId} in DB.`)

        // Verify the unassignment
        const { data: verifiedOrder, error: verifyError } = await supabaseClient
          .from("orders")
          .select("machine_id")
          .eq("id", orderId)
          .single()

        if (verifyError) {
          console.error("❌ Error verifying unassignment:", verifyError.message)
        } else {
          console.log(`✅ Verified order ${orderId} machine_id after unassignment: ${verifiedOrder?.machine_id}`)
        }

        // 2. Find the next order for this machine (now that the previous one is unassigned)
        const nextOrder = await getNextOrderForMachine(machineId)

        if (nextOrder) {
          console.log(`✅ Found next order for machine ${machineId}: ${nextOrder.id}.`)

          // 3. Assign the machine to the next order
          console.log(`🔍 Attempting to assign machine ${machineId} to next order ${nextOrder.id}.`)
          const { error: assignError } = await supabaseClient
            .from("orders")
            .update({
              machine_id: machineId,
              updated_at: new Date().toISOString(),
            })
            .eq("id", nextOrder.id)

          if (assignError) {
            console.error("❌ Error assigning machine to next order:", assignError.message, assignError.details)
            machineStatusMessage = "Order completed, but failed to assign next order."
          } else {
            console.log(`✅ Machine ${machineId} assigned to next order ${nextOrder.id} in DB.`)

            // 4. Send the new order's attributes to ThingsBoard
            const telemetrySent = await sendOrderTelemetryToThingsBoard(machineId, {
              id: nextOrder.id,
              customer: nextOrder.customer,
              product: nextOrder.product,
              target_quantity: nextOrder.target_quantity,
              actual_quantity: nextOrder.actual_quantity || 0,
            })

            if (telemetrySent) {
              console.log(`✅ New order attributes sent to ThingsBoard for machine ${machineId}.`)
              machineStatusMessage = `Order completed. Machine assigned to next order: ${nextOrder.id}`
              nextOrderData = {
                id: nextOrder.id,
                customer: nextOrder.customer,
                product: nextOrder.product,
                target_quantity: nextOrder.target_quantity,
                actual_quantity: nextOrder.actual_quantity || 0,
              }
            } else {
              console.error("❌ Failed to send new order attributes to ThingsBoard.")
              machineStatusMessage = "Order completed, next order assigned, but ThingsBoard update failed."
            }
          }
        } else {
          console.log(
            `ℹ️ No more uncompleted orders found for machine ${machineId}. Sending empty attributes to ThingsBoard.`,
          )

          // 5. Send empty attributes to ThingsBoard to indicate no active order
          const telemetrySent = await sendOrderTelemetryToThingsBoard(machineId, {
            id: "",
            customer: "",
            product: "",
            target_quantity: 0,
            actual_quantity: 0,
          })

          if (telemetrySent) {
            console.log(`✅ Empty attributes sent to ThingsBoard for machine ${machineId}.`)
            machineStatusMessage = "Order completed. No more orders available for this machine."
          } else {
            console.error("❌ Failed to send empty attributes to ThingsBoard.")
            machineStatusMessage = "Order completed, no more orders, but ThingsBoard update failed."
          }
        }
      }
    } else {
      machineStatusMessage = "Order in progress"
      console.log(`ℹ️ Order ${orderId} is not completed yet. Status: ${machineStatusMessage}`)
    }

    const responseData = {
      id: data.id,
      machine_name: machineName,
      machine_id: machineId,
      target_quantity: data.target_quantity,
      actual_quantity: data.actual_quantity,
      quantity_difference: data.target_quantity - data.actual_quantity,
      completion_percentage: Math.round((data.actual_quantity / data.target_quantity) * 100),
      updated_at: data.updated_at,
      order_completed: orderCompleted,
      machine_status: machineStatusMessage,
      next_order: nextOrderData,
    }

    return NextResponse.json({
      success: true,
      message: "Telemetry processed successfully",
      data: responseData,
    })
  } catch (error: any) {
    console.error("❌ ThingsBoard telemetry route caught an unexpected error:", error.message, error.stack)
    return NextResponse.json(
      {
        success: false,
        error: "Internal server error",
      },
      { status: 500 },
    )
  }
}
