"use server"

import { supabase } from "@/lib/supabase"
import type { Database } from "@/lib/database.types"
import { toast } from "@/components/ui/use-toast"
import { revalidatePath } from "next/cache"
import { THINGSBOARD_CONFIG } from "@/lib/config"

type Machine = Database["public"]["Tables"]["machines"]["Row"]
type Order = Database["public"]["Tables"]["orders"]["Row"]

const THINGSBOARD_URL = THINGSBOARD_CONFIG.url
const THINGSBOARD_USERNAME = THINGSBOARD_CONFIG.username
const THINGSBOARD_PASSWORD = THINGSBOARD_CONFIG.password

if (!THINGSBOARD_USERNAME || !THINGSBOARD_PASSWORD || !THINGSBOARD_URL) {
  console.warn("Missing ThingsBoard environment variables. ThingsBoard integration may not work.")
}

async function getThingsBoardJwtToken(): Promise<string | null> {
  if (!THINGSBOARD_URL || !THINGSBOARD_USERNAME || !THINGSBOARD_PASSWORD) {
    console.error("ThingsBoard environment variables are not fully configured.")
    return null
  }

  const authUrl = `${THINGSBOARD_URL}/api/auth/login`
  try {
    const response = await fetch(authUrl, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        username: THINGSBOARD_USERNAME,
        password: THINGSBOARD_PASSWORD,
      }),
    })

    if (!response.ok) {
      const errorText = await response.text()
      console.error(`Failed to get ThingsBoard JWT: ${response.status} - ${errorText}`)
      return null
    }

    const data = await response.json()
    return data.token
  } catch (error) {
    console.error("Error fetching ThingsBoard JWT:", error)
    return null
  }
}

export async function createThingsBoardDeviceAndDashboard(
  machineName: string,
  machineId: string,
): Promise<{ thingsboardDeviceId: string; thingsboardMqttUrl: string; thingsboardDashboardUrl: string }> {
  const token = await getThingsBoardJwtToken()
  if (!token) {
    throw new Error("Failed to authenticate with ThingsBoard. Check environment variables and ThingsBoard status.")
  }

  const thingsboardApiUrl = `${THINGSBOARD_URL}/api`

  // 1. Create Device
  console.log(`Creating ThingsBoard device for machine: ${machineName} (ID: ${machineId})`)
  const createDeviceResponse = await fetch(`${thingsboardApiUrl}/device`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "X-Authorization": `Bearer ${token}`,
    },
    body: JSON.stringify({
      name: machineName,
      type: "machine",
      label: `PolyTrack Machine ${machineId}`,
      additionalInfo: {
        description: `Device for PolyTrack machine with internal ID: ${machineId}`,
        polytrackMachineId: machineId, // Store internal ID for reference
      },
    }),
  })

  if (!createDeviceResponse.ok) {
    const errorBody = await createDeviceResponse.text()
    console.error(`Failed to create ThingsBoard device: ${createDeviceResponse.status} - ${errorBody}`)
    throw new Error(`Failed to create ThingsBoard device: ${errorBody}`)
  }
  const device = await createDeviceResponse.json()
  const thingsboardDeviceId = device.id.id
  const deviceAccessToken = device.credentials.credentialsId // This is the device access token

  console.log(`ThingsBoard device created: ${device.name} (Device ID: ${thingsboardDeviceId})`)

  // 2. Create Dashboard (Optional, but good for quick setup)
  console.log(`Creating ThingsBoard dashboard for device: ${device.name}`)
  const createDashboardResponse = await fetch(`${thingsboardApiUrl}/dashboard`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "X-Authorization": `Bearer ${token}`,
    },
    body: JSON.stringify({
      title: `Dashboard for ${machineName}`,
      configuration: {
        // Minimal configuration for a new dashboard
        widgets: [],
        timewindow: {
          realtime: {
            timewindowMs: 60000,
          },
        },
      },
    }),
  })

  if (!createDashboardResponse.ok) {
    const errorBody = await createDashboardResponse.text()
    console.error(`Failed to create ThingsBoard dashboard: ${createDashboardResponse.status} - ${errorBody}`)
    // Don't throw, dashboard creation is less critical than device
  }
  const dashboard = await createDashboardResponse.json()
  const thingsboardDashboardUrl = dashboard ? `${THINGSBOARD_URL}/dashboards/${dashboard.id.id}` : ""

  // 3. Assign Dashboard to Device (Optional, but good for quick setup)
  if (dashboard) {
    console.log(`Assigning dashboard ${dashboard.id.id} to device ${thingsboardDeviceId}`)
    const assignDashboardResponse = await fetch(
      `${thingsboardApiUrl}/customer/public/dashboard/${dashboard.id.id}/device/${thingsboardDeviceId}`,
      {
        method: "POST", // Or PUT, depending on ThingsBoard version/API
        headers: {
          "Content-Type": "application/json",
          "X-Authorization": `Bearer ${token}`,
        },
      },
    )
    if (!assignDashboardResponse.ok) {
      const errorBody = await assignDashboardResponse.text()
      console.error(`Failed to assign dashboard to device: ${assignDashboardResponse.status} - ${errorBody}`)
    } else {
      console.log("Dashboard assigned to device successfully.")
    }
  }

  // Construct MQTT URL for the device
  const thingsboardMqttUrl = `mqtt://${THINGSBOARD_URL}?token=${deviceAccessToken}`

  // Update the machine in Supabase with the ThingsBoard details
  const supabaseClient = supabase()
  if (!supabaseClient) {
    throw new Error("Supabase client not configured")
  }

  const { error: updateError } = await supabaseClient
    .from("machines")
    .update({
      thingsboard_device_id: thingsboardDeviceId,
      thingsboard_mqtt_url: thingsboardMqttUrl,
      thingsboard_dashboard_url: thingsboardDashboardUrl,
      thingsboard_access_token: deviceAccessToken, // Store the access token directly
    })
    .eq("id", machineId)

  if (updateError) {
    console.error("Failed to update machine with ThingsBoard details in Supabase:", updateError.message)
    throw new Error(`Failed to update machine with ThingsBoard details: ${updateError.message}`)
  }

  return { thingsboardDeviceId, thingsboardMqttUrl, thingsboardDashboardUrl }
}

export async function sendOrderAttributesToThingsBoard(thingsboardDeviceId: string, order: Order) {
  const token = await getThingsBoardJwtToken()
  if (!token) {
    console.error("Failed to get ThingsBoard JWT token for sending order attributes.")
    return
  }

  const thingsboardApiUrl = `${THINGSBOARD_URL}/api`

  const attributes = {
    id: order.id,
    customer: order.customer,
    product: order.product,
    "target quantity": order.target_quantity,
    "actual quantity": order.actual_quantity,
    "planned start": order.planned_start,
    "planned end": order.planned_end,
    status: order.status,
  }

  console.log(`Sending order attributes to ThingsBoard device ${thingsboardDeviceId}:`, attributes)

  try {
    const response = await fetch(
      `${thingsboardApiUrl}/plugins/telemetry/DEVICE/${thingsboardDeviceId}/attributes/SHARED_SCOPE`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-Authorization": `Bearer ${token}`,
        },
        body: JSON.stringify(attributes),
      },
    )

    if (!response.ok) {
      const errorText = await response.text()
      console.error(`Failed to send order attributes to ThingsBoard: ${response.status} - ${errorText}`)
      toast({
        title: "Fehler beim Senden der Auftragsattribute",
        description: `Konnte Attribute nicht an ThingsBoard senden: ${errorText}`,
        variant: "destructive",
      })
    } else {
      console.log("Order attributes sent to ThingsBoard successfully.")
      toast({
        title: "Auftragsattribute gesendet",
        description: "Auftragsattribute wurden erfolgreich an ThingsBoard gesendet.",
      })
    }
  } catch (error) {
    console.error("Error sending order attributes to ThingsBoard:", error)
    toast({
      title: "Fehler beim Senden der Auftragsattribute",
      description: `Ein unerwarteter Fehler ist aufgetreten: ${error}`,
      variant: "destructive",
    })
  }
}

export async function sendTelemetryToThingsBoard(accessToken: string, telemetryData: Record<string, any>) {
  if (!THINGSBOARD_URL) {
    return { success: false, error: "ThingsBoard URL is not configured." }
  }

  try {
    const response = await fetch(`${THINGSBOARD_URL}/api/v1/${accessToken}/telemetry`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(telemetryData),
    })

    if (!response.ok) {
      const errorText = await response.text()
      console.error("Failed to send telemetry to ThingsBoard:", errorText)
      return { success: false, error: `Failed to send telemetry: ${errorText}` }
    }

    console.log("Telemetry sent successfully to ThingsBoard:", telemetryData)
    return { success: true, data: "Telemetry sent" }
  } catch (error: any) {
    console.error("Error sending telemetry to ThingsBoard:", error)
    return { success: false, error: error.message || "An unknown error occurred while sending telemetry." }
  }
}

export async function sendAttributesToThingsBoard(accessToken: string, attributesData: Record<string, any>) {
  if (!THINGSBOARD_URL) {
    return { success: false, error: "ThingsBoard URL is not configured." }
  }

  try {
    const response = await fetch(`${THINGSBOARD_URL}/api/v1/${accessToken}/attributes`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(attributesData),
    })

    if (!response.ok) {
      const errorText = await response.text()
      console.error("Failed to send attributes to ThingsBoard:", errorText)
      return { success: false, error: `Failed to send attributes: ${errorText}` }
    }

    console.log("Attributes sent successfully to ThingsBoard:", attributesData)
    return { success: true, data: "Attributes sent" }
  } catch (error: any) {
    console.error("Error sending attributes to ThingsBoard:", error)
    return { success: false, error: error.message || "An unknown error occurred while sending attributes." }
  }
}

export async function isCurrentOrderForMachine(machineId: string, orderId: string): Promise<boolean> {
  console.log("=== CHECKING IF ORDER IS CURRENT FOR MACHINE ===")
  try {
    const supabaseClient = supabase()
    if (!supabaseClient) {
      console.error("Supabase client not initialized.")
      return false
    }

    // Call the new PostgreSQL function via RPC
    const { data, error } = await supabaseClient.rpc("is_order_current_for_machine", {
      p_machine_id: machineId,
      p_order_id: orderId,
    })

    if (error) {
      console.error("Error calling is_order_current_for_machine_rpc:", error)
      return false
    }

    const isCurrent = data // The RPC function directly returns a boolean
    console.log(`Is order ${orderId} current for machine ${machineId}? ${isCurrent}`)
    return isCurrent
  } catch (error) {
    console.error("Error in isCurrentOrderForMachine:", error)
    return false
  }
}

// Server Action to update order quantity and send telemetry
export async function updateOrderQuantityAndSendTelemetry(orderId: string, newActualQuantity: number) {
  const supabaseClient = supabase()
  if (!supabaseClient) {
    return { success: false, error: "Database not configured" }
  }

  try {
    // 1. Update order in Supabase
    const { data: updatedOrder, error: updateError } = await supabaseClient
      .from("orders")
      .update({ actual_quantity: newActualQuantity, updated_at: new Date().toISOString() })
      .eq("id", orderId)
      .select()
      .single()

    if (updateError) {
      console.error("Error updating order quantity:", updateError)
      return { success: false, error: updateError.message }
    }

    // 2. Get associated machine details
    const { data: machine, error: machineError } = await supabaseClient
      .from("machines")
      .select("id, name, thingsboard_access_token, thingsboard_device_id")
      .eq("id", updatedOrder.machine_id)
      .single()

    if (machineError) {
      console.error("Error fetching machine for telemetry:", machineError)
      return { success: false, error: machineError.message }
    }

    if (!machine || !machine.thingsboard_access_token || !machine.thingsboard_device_id) {
      console.warn(`Machine ${machine?.name} has no ThingsBoard access token or device ID. Skipping telemetry.`)
      return { success: true, message: "Order updated, telemetry skipped." }
    }

    // 3. Send telemetry if this is the current order for the machine
    const isCurrent = await isCurrentOrderForMachine(machine.id, orderId)
    if (isCurrent) {
      const telemetryData = {
        orderId: updatedOrder.id,
        actualQuantity: updatedOrder.actual_quantity,
        targetQuantity: updatedOrder.target_quantity,
        status: updatedOrder.status,
        product: updatedOrder.product,
        customer: updatedOrder.customer,
      }
      await sendTelemetryToThingsBoard(machine.thingsboard_access_token, telemetryData)
    } else {
      console.log(`Order ${orderId} is not the current order for machine ${machine.name}. Telemetry not sent.`)
    }

    revalidatePath("/auftragsplanung")
    revalidatePath(`/orders/${orderId}`)
    revalidatePath(`/machines/${machine.id}`)

    return { success: true, data: updatedOrder }
  } catch (error: any) {
    console.error("Unhandled error in updateOrderQuantityAndSendTelemetry:", error)
    return { success: false, error: error.message }
  }
}

// Server Action to assign an order to a machine and tool
export async function assignOrderToMachineAndTool(
  orderId: string,
  machineId: string | null,
  toolId: string | null,
  plannedStart: string | null,
  plannedEnd: string | null,
) {
  const supabaseClient = supabase()
  if (!supabaseClient) {
    return { success: false, error: "Database not configured" }
  }

  try {
    const { data: updatedOrder, error: updateError } = await supabaseClient
      .from("orders")
      .update({
        machine_id: machineId,
        tool_id: toolId,
        planned_start: plannedStart,
        planned_end: plannedEnd,
        updated_at: new Date().toISOString(),
      })
      .eq("id", orderId)
      .select()
      .single()

    if (updateError) {
      console.error("Error assigning order:", updateError)
      return { success: false, error: updateError.message }
    }

    // If a machine is assigned, send its attributes to ThingsBoard
    if (machineId) {
      const { data: machine, error: machineError } = await supabaseClient
        .from("machines")
        .select("id, name, thingsboard_access_token, thingsboard_device_id")
        .eq("id", machineId)
        .single()

      if (machineError) {
        console.error("Error fetching machine for attribute update:", machineError)
        return { success: false, error: machineError.message }
      }

      if (machine && machine.thingsboard_access_token && machine.thingsboard_device_id) {
        const attributesData = {
          id: updatedOrder.id,
          product: updatedOrder.product,
          customer: updatedOrder.customer,
          "target quantity": updatedOrder.target_quantity,
          "actual quantity": updatedOrder.actual_quantity,
          status: updatedOrder.status,
          "planned start": updatedOrder.planned_start,
          "planned end": updatedOrder.planned_end,
          toolId: updatedOrder.tool_id,
        }
        await sendAttributesToThingsBoard(machine.thingsboard_access_token, attributesData)

        // Also send initial telemetry if this is the current order
        const isCurrent = await isCurrentOrderForMachine(machine.id, orderId)
        if (isCurrent) {
          const telemetryData = {
            orderId: updatedOrder.id,
            actualQuantity: updatedOrder.actual_quantity,
            targetQuantity: updatedOrder.target_quantity,
            status: updatedOrder.status,
            product: updatedOrder.product,
            customer: updatedOrder.customer,
          }
          await sendTelemetryToThingsBoard(machine.thingsboard_access_token, telemetryData)
        }
      } else {
        console.warn(
          `Machine ${machine?.name} has no ThingsBoard access token or device ID. Skipping attribute update.`,
        )
      }
    }

    revalidatePath("/auftragsplanung")
    revalidatePath(`/orders/${orderId}`)
    if (machineId) {
      revalidatePath(`/machines/${machineId}`)
    }

    return { success: true, data: updatedOrder }
  } catch (error: any) {
    console.error("Unhandled error in assignOrderToMachineAndTool:", error)
    return { success: false, error: error.message }
  }
}

// Server Action to create a new machine in Supabase and ThingsBoard
export async function createMachine(machineData: {
  name: string
  location: string
  status: string
  firmware_version: string
}) {
  const supabaseClient = supabase()
  if (!supabaseClient) {
    return { success: false, error: "Database not configured" }
  }

  try {
    // 1. Create machine in Supabase
    const { data: newMachine, error: supabaseError } = await supabaseClient
      .from("machines")
      .insert(machineData)
      .select()
      .single()

    if (supabaseError) {
      console.error("Error creating machine in Supabase:", supabaseError)
      return { success: false, error: supabaseError.message }
    }

    // 2. Create device in ThingsBoard
    if (THINGSBOARD_URL && THINGSBOARD_USERNAME && THINGSBOARD_PASSWORD) {
      try {
        const { thingsboardDeviceId, thingsboardMqttUrl, thingsboardDashboardUrl } =
          await createThingsBoardDeviceAndDashboard(newMachine.name, newMachine.id)

        // 3. Update Supabase machine with ThingsBoard details (already done in createThingsBoardDeviceAndDashboard)
        // This step is now integrated into createThingsBoardDeviceAndDashboard

        // 4. Assign dashboard to the new device (already done in createThingsBoardDeviceAndDashboard)
      } catch (tbError: any) {
        console.error("Error during ThingsBoard integration:", tbError)
        // If ThingsBoard integration fails, delete the machine from Supabase
        await supabaseClient.from("machines").delete().eq("id", newMachine.id)
        return {
          success: false,
          error: `ThingsBoard integration failed: ${tbError.message}`,
        }
      }
    } else {
      console.warn("ThingsBoard API URL or credentials not set. Skipping ThingsBoard device creation.")
    }

    revalidatePath("/machines")
    return { success: true, data: newMachine }
  } catch (error: any) {
    console.error("Unhandled error in createMachine:", error)
    return { success: false, error: error.message }
  }
}

// Server Action to update an existing machine in Supabase and ThingsBoard
export async function updateMachine(
  machineId: string,
  machineData: Partial<{
    name: string
    location: string
    status: string
    firmware_version: string
  }>,
) {
  const supabaseClient = supabase()
  if (!supabaseClient) {
    return { success: false, error: "Database not configured" }
  }

  try {
    // 1. Update machine in Supabase
    const { data: updatedMachine, error: supabaseError } = await supabaseClient
      .from("machines")
      .update(machineData)
      .eq("id", machineId)
      .select()
      .single()

    if (supabaseError) {
      console.error("Error updating machine in Supabase:", supabaseError)
      return { success: false, error: supabaseError.message }
    }

    // 2. Update device name in ThingsBoard if name changed
    if (machineData.name && THINGSBOARD_URL && THINGSBOARD_USERNAME && THINGSBOARD_PASSWORD) {
      try {
        const { data: existingMachine, error: fetchError } = await supabaseClient
          .from("machines")
          .select("thingsboard_device_id")
          .eq("id", machineId)
          .single()

        if (fetchError || !existingMachine?.thingsboard_device_id) {
          console.warn(
            `Could not fetch ThingsBoard device ID for machine ${machineId}. Skipping ThingsBoard name update.`,
          )
        } else {
          const token = await getThingsBoardJwtToken()
          if (!token) {
            throw new Error("Failed to obtain ThingsBoard JWT for update.")
          }
          const thingsboardApiUrl = `${THINGSBOARD_URL}/api`

          const updateDeviceResponse = await fetch(`${thingsboardApiUrl}/device`, {
            method: "POST", // ThingsBoard uses POST for updates if ID is present
            headers: {
              "Content-Type": "application/json",
              "X-Authorization": `Bearer ${token}`,
            },
            body: JSON.stringify({
              id: { id: existingMachine.thingsboard_device_id, entityType: "DEVICE" },
              name: machineData.name,
            }),
          })

          if (!updateDeviceResponse.ok) {
            const errorText = await updateDeviceResponse.text()
            console.error(
              `Failed to update device name in ThingsBoard: ${updateDeviceResponse.status} ${updateDeviceResponse.statusText} - ${errorText}`,
            )
          } else {
            console.log(`Device name updated in ThingsBoard for machine ${machineData.name}.`)
          }
        }
      } catch (tbError: any) {
        console.error("Error during ThingsBoard device name update:", tbError)
      }
    }

    revalidatePath("/machines")
    revalidatePath(`/machines/${machineId}`)
    return { success: true, data: updatedMachine }
  } catch (error: any) {
    console.error("Unhandled error in updateMachine:", error)
    return { success: false, error: error.message }
  }
}

// Server Action to delete a machine from Supabase and ThingsBoard
export async function deleteMachine(machineId: string) {
  const supabaseClient = supabase()
  if (!supabaseClient) {
    return { success: false, error: "Database not configured" }
  }

  try {
    // Get ThingsBoard device ID before deleting from Supabase
    const { data: machineToDelete, error: fetchError } = await supabaseClient
      .from("machines")
      .select("thingsboard_device_id")
      .eq("id", machineId)
      .single()

    if (fetchError) {
      console.error("Error fetching machine for deletion:", fetchError)
      return { success: false, error: fetchError.message }
    }

    // 1. Delete machine from Supabase
    const { error: supabaseError } = await supabaseClient.from("machines").delete().eq("id", machineId)

    if (supabaseError) {
      console.error("Error deleting machine from Supabase:", supabaseError)
      return { success: false, error: supabaseError.message }
    }

    // 2. Delete device from ThingsBoard
    if (machineToDelete?.thingsboard_device_id && THINGSBOARD_URL && THINGSBOARD_USERNAME && THINGSBOARD_PASSWORD) {
      try {
        const token = await getThingsBoardJwtToken()
        if (!token) {
          throw new Error("Failed to obtain ThingsBoard JWT for deletion.")
        }
        const thingsboardApiUrl = `${THINGSBOARD_URL}/api`

        const deleteDeviceResponse = await fetch(
          `${thingsboardApiUrl}/device/${machineToDelete.thingsboard_device_id}`,
          {
            method: "DELETE",
            headers: {
              "X-Authorization": `Bearer ${token}`,
            },
          },
        )

        if (!deleteDeviceResponse.ok) {
          const errorText = await deleteDeviceResponse.text()
          console.error(
            `Failed to delete device from ThingsBoard: ${deleteDeviceResponse.status} ${deleteDeviceResponse.statusText} - ${errorText}`,
          )
          // Log but don't fail the whole operation as Supabase deletion succeeded
        } else {
          console.log(`Device ${machineToDelete.thingsboard_device_id} deleted from ThingsBoard.`)
        }
      } catch (tbError: any) {
        console.error("Error during ThingsBoard device deletion:", tbError)
      }
    } else {
      console.warn("ThingsBoard device ID not found or API config missing. Skipping ThingsBoard device deletion.")
    }

    revalidatePath("/machines")
    return { success: true, message: "Machine deleted successfully" }
  } catch (error: any) {
    console.error("Unhandled error in deleteMachine:", error)
    return { success: false, error: error.message }
  }
}

// Server Action to send machine status telemetry
export async function sendMachineStatusTelemetry(machineId: string, status: string) {
  const supabaseClient = supabase()
  if (!supabaseClient) {
    return { success: false, error: "Database not configured" }
  }

  try {
    const { data: machine, error: machineError } = await supabaseClient
      .from("machines")
      .select("id, name, thingsboard_access_token, thingsboard_device_id")
      .eq("id", machineId)
      .single()

    if (machineError) {
      console.error("Error fetching machine for status telemetry:", machineError)
      return { success: false, error: machineError.message }
    }

    if (!machine || !machine.thingsboard_access_token || !machine.thingsboard_device_id) {
      console.warn(`Machine ${machine?.name} has no ThingsBoard access token or device ID. Skipping status telemetry.`)
      return { success: true, message: "Machine has no TB token/device ID, status telemetry skipped." }
    }

    const telemetryData = {
      machineStatus: status,
    }
    await sendTelemetryToThingsBoard(machine.thingsboard_access_token, telemetryData)
    return { success: true, message: "Machine status telemetry sent." }
  } catch (error: any) {
    console.error("Unhandled error in sendMachineStatusTelemetry:", error)
    return { success: false, error: error.message }
  }
}

// Server Action to send machine firmware version as attribute
export async function sendMachineFirmwareAttribute(machineId: string, firmwareVersion: string) {
  const supabaseClient = supabase()
  if (!supabaseClient) {
    return { success: false, error: "Database not configured" }
  }

  try {
    const { data: machine, error: machineError } = await supabaseClient
      .from("machines")
      .select("id, name, thingsboard_access_token, thingsboard_device_id")
      .eq("id", machineId)
      .single()

    if (machineError) {
      console.error("Error fetching machine for firmware attribute:", machineError)
      return { success: false, error: machineError.message }
    }

    if (!machine || !machine.thingsboard_access_token || !machine.thingsboard_device_id) {
      console.warn(
        `Machine ${machine?.name} has no ThingsBoard access token or device ID. Skipping firmware attribute.`,
      )
      return { success: true, message: "Machine has no TB token/device ID, firmware attribute skipped." }
    }

    const attributesData = {
      firmwareVersion: firmwareVersion,
    }
    await sendAttributesToThingsBoard(machine.thingsboard_access_token, attributesData)
    return { success: true, message: "Machine firmware attribute sent." }
  } catch (error: any) {
    console.error("Unhandled error in sendMachineFirmwareAttribute:", error)
    return { success: false, error: error.message }
  }
}

// Server Action to send order telemetry to ThingsBoard
export async function sendOrderTelemetryToThingsBoard(
  machineId: string,
  orderData: {
    id: string
    customer: string
    product: string
    target_quantity: number
    actual_quantity: number
  },
): Promise<boolean> {
  const supabaseClient = supabase()
  if (!supabaseClient) {
    console.error("Supabase client not configured")
    return false
  }

  try {
    const { data: machine, error: machineError } = await supabaseClient
      .from("machines")
      .select("thingsboard_access_token, thingsboard_device_id")
      .eq("id", machineId)
      .single()

    if (machineError || !machine) {
      console.error("Error fetching machine for telemetry:", machineError)
      return false
    }

    if (!machine.thingsboard_access_token || !machine.thingsboard_device_id) {
      console.log(`Machine ${machineId} has no ThingsBoard access token or device ID.`)
      return false
    }

    const attributesData = {
      id: orderData.id,
      customer: orderData.customer,
      product: orderData.product,
      "target quantity": orderData.target_quantity,
      "actual quantity": orderData.actual_quantity,
    }

    const result = await sendAttributesToThingsBoard(machine.thingsboard_access_token, attributesData)
    return result.success
  } catch (error: any) {
    console.error("Error in sendOrderTelemetryToThingsBoard:", error)
    return false
  }
}
