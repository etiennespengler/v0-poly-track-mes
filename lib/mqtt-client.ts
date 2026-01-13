import mqtt, { type MqttClient } from "mqtt"
import { supabase } from "./supabase"
import type { Database } from "./database.types"

type Machine = Database["public"]["Tables"]["machines"]["Row"]
type Order = Database["public"]["Tables"]["orders"]["Row"]

// MQTT Topic Structure Documentation
// ====================================
// Topic Pattern: polytrack/{machineId}/{dataType}
//
// Where:
//   - machineId: The machine's database ID (e.g., "machine-123")
//   - dataType: Type of data being sent
//
// Supported Data Types:
//   - telemetry: Real-time production data (quantities, status, metrics)
//   - attributes: Configuration and static attributes
//   - status: Machine status updates (online, offline, error)
//
// Examples:
//   - polytrack/machine-123/telemetry
//   - polytrack/machine-456/attributes
//   - polytrack/machine-789/status
//
// Message Format (JSON):
// {
//   "timestamp": 1234567890,
//   "actual_quantity": 850,
//   "target_quantity": 1000,
//   "status": "production",
//   "temperature": 45.2,
//   "pressure": 120,
//   "quality_index": 0.98
// }

interface MqttClientConfig {
  brokerUrl: string
  options?: mqtt.IClientOptions
}

interface TelemetryMessage {
  timestamp?: number
  CurrentTime?: string // Time from MQTT message
  DeviceTime?: string // Time from device
  JobGoodPartsCounter?: number // Added new field name from ThingsBoard
  LastCycleTime?: number // Added new field name from ThingsBoard
  MachineStatus?: number | string // Added new field name from ThingsBoard
  temperature?: number
  pressure?: number
  speed?: number

  // Legacy fields (kept for backwards compatibility)
  actual_quantity?: number
  cycle_time?: number
  status?: string
}

// Map numeric MachineStatus values to database status strings
// 0 → Idle (maps to 'active')
// 1 → Running (maps to 'active')
// 2 → Stopped (maps to 'offline')
// 3 → Error (maps to 'error')
function mapMachineStatus(status: number | string | undefined): string | undefined {
  if (status === undefined) return undefined

  // If already a string, return as-is
  if (typeof status === "string") return status

  // Map numeric values to valid database status values
  switch (status) {
    case 0:
      return "active" // Idle but powered on - machine is active
    case 1:
      return "active" // Running and producing - machine is active
    case 2:
      return "offline" // Stopped - machine is offline
    case 3:
      return "error" // Machine has an error
    default:
      console.warn(`[MQTT] Unknown MachineStatus value: ${status}`)
      return "active"
  }
}

/**
 * Parse custom datetime format: DD:MM:YYYY HH:mm:ss.SSS
 * Example: 13:01:2026 14:04:23.198
 */
function parseCustomDateTime(dateTimeStr: string | undefined): Date | null {
  if (!dateTimeStr) return null

  try {
    // Format: DD:MM:YYYY HH:mm:ss.SSS
    const [datePart, timePart] = dateTimeStr.split(" ")
    const [day, month, year] = datePart.split(":").map(Number)
    const [hour, minute, secondWithMs] = timePart.split(":")
    const [second, millisecond] = secondWithMs.split(".").map(Number)

    return new Date(year, month - 1, day, Number(hour), Number(minute), second, millisecond || 0)
  } catch (error) {
    console.error(`[MQTT] Failed to parse datetime: ${dateTimeStr}`, error)
    return null
  }
}

/**
 * Calculate time difference in milliseconds
 */
function calculateTimeDiff(time1: Date | null, time2: Date | null): number | null {
  if (!time1 || !time2) return null
  return time1.getTime() - time2.getTime()
}

class PolyTrackMqttClient {
  private client: MqttClient | null = null
  private subscribedMachines: Set<string> = new Set()
  private reconnectAttempts = 0
  private maxReconnectAttempts = 5
  private reconnectDelay = 5000 // 5 seconds

  constructor(private config: MqttClientConfig) {}

  /**
   * Initialize the MQTT client and connect to the broker
   */
  async connect(): Promise<boolean> {
    try {
      console.log(`[MQTT] Connecting to broker: ${this.config.brokerUrl}`)

      this.client = mqtt.connect(this.config.brokerUrl, {
        clean: true,
        connectTimeout: 30000,
        reconnectPeriod: 5000,
        ...this.config.options,
      })

      return new Promise((resolve, reject) => {
        if (!this.client) {
          reject(new Error("MQTT client failed to initialize"))
          return
        }

        this.client.on("connect", () => {
          console.log("[MQTT] Successfully connected to broker")
          this.reconnectAttempts = 0
          resolve(true)
        })

        this.client.on("error", (error) => {
          console.error("[MQTT] Connection error:", error)
          reject(error)
        })

        this.client.on("offline", () => {
          console.warn("[MQTT] Client went offline")
        })

        this.client.on("reconnect", () => {
          this.reconnectAttempts++
          console.log(`[MQTT] Reconnecting... (attempt ${this.reconnectAttempts}/${this.maxReconnectAttempts})`)

          if (this.reconnectAttempts >= this.maxReconnectAttempts) {
            console.error("[MQTT] Max reconnect attempts reached")
            this.client?.end()
          }
        })

        this.client.on("message", this.handleMessage.bind(this))
      })
    } catch (error) {
      console.error("[MQTT] Failed to connect:", error)
      return false
    }
  }

  /**
   * Subscribe to all machines from the database
   */
  async subscribeToAllMachines(): Promise<void> {
    const supabaseClient = supabase()
    if (!supabaseClient) {
      console.error("[MQTT] Supabase client not available, cannot subscribe to machines")
      return
    }

    try {
      const { data: machines, error } = await supabaseClient
        .from("machines")
        .select("id, name, status")
        .not("status", "eq", "decommissioned") // Only subscribe to active machines

      if (error) {
        console.error("[MQTT] Error fetching machines:", error)
        return
      }

      if (!machines || machines.length === 0) {
        console.log("[MQTT] No machines found to subscribe to")
        return
      }

      console.log(`[MQTT] Subscribing to ${machines.length} machines`)

      for (const machine of machines) {
        await this.subscribeToMachine(machine.id)
      }
    } catch (error) {
      console.error("[MQTT] Error in subscribeToAllMachines:", error)
    }
  }

  /**
   * Subscribe to a specific machine's topics
   */
  async subscribeToMachine(machineId: string): Promise<void> {
    if (!this.client || !this.client.connected) {
      console.error("[MQTT] Client not connected, cannot subscribe")
      return
    }

    if (this.subscribedMachines.has(machineId)) {
      console.log(`[MQTT] Already subscribed to machine: ${machineId}`)
      return
    }

    const topics = [
      `polytrack/${machineId}/telemetry`,
      `polytrack/${machineId}/attributes`,
      `polytrack/${machineId}/status`,
    ]

    try {
      await Promise.all(
        topics.map(
          (topic) =>
            new Promise<void>((resolve, reject) => {
              this.client?.subscribe(topic, { qos: 1 }, (err) => {
                if (err) {
                  console.error(`[MQTT] Failed to subscribe to ${topic}:`, err)
                  reject(err)
                } else {
                  console.log(`[MQTT] Subscribed to topic: ${topic}`)
                  resolve()
                }
              })
            }),
        ),
      )

      this.subscribedMachines.add(machineId)
    } catch (error) {
      console.error(`[MQTT] Error subscribing to machine ${machineId}:`, error)
    }
  }

  /**
   * Unsubscribe from a specific machine's topics
   */
  async unsubscribeFromMachine(machineId: string): Promise<void> {
    if (!this.client || !this.client.connected) {
      return
    }

    const topics = [
      `polytrack/${machineId}/telemetry`,
      `polytrack/${machineId}/attributes`,
      `polytrack/${machineId}/status`,
    ]

    try {
      await Promise.all(
        topics.map(
          (topic) =>
            new Promise<void>((resolve) => {
              this.client?.unsubscribe(topic, () => {
                console.log(`[MQTT] Unsubscribed from topic: ${topic}`)
                resolve()
              })
            }),
        ),
      )

      this.subscribedMachines.delete(machineId)
    } catch (error) {
      console.error(`[MQTT] Error unsubscribing from machine ${machineId}:`, error)
    }
  }

  /**
   * Handle incoming MQTT messages
   */
  private async handleMessage(topic: string, payload: Buffer): Promise<void> {
    try {
      const message = payload.toString()
      const appTime = new Date()

      // Parse JSON payload first to get all timestamps
      let data: any
      try {
        data = JSON.parse(message)
      } catch (parseError) {
        console.error(`[MQTT] Failed to parse JSON message:`, parseError)
        return
      }

      const deviceTime = parseCustomDateTime(data.DeviceTime)
      const currentTime = parseCustomDateTime(data.CurrentTime)

      // Calculate time differences
      const currentMinusDevice = calculateTimeDiff(currentTime, deviceTime)
      const appMinusDevice = calculateTimeDiff(appTime, deviceTime)

      data.AppTime = appTime.toISOString()

      console.log(`[MQTT] ${appTime.toISOString()} ============================================`)
      console.log(`[MQTT] ${appTime.toISOString()} Incoming message:`)
      console.log(`[MQTT] ${appTime.toISOString()} Topic: ${topic}`)
      console.log(`[MQTT] ${appTime.toISOString()} Timestamps:`, {
        DeviceTime: data.DeviceTime,
        CurrentTime: data.CurrentTime,
        AppTime: data.AppTime,
      })
      console.log(`[MQTT] ${appTime.toISOString()} Time Differences (ms):`, {
        "CurrentTime - DeviceTime": currentMinusDevice !== null ? `${currentMinusDevice} ms` : "N/A",
        "AppTime - DeviceTime": appMinusDevice !== null ? `${appMinusDevice} ms` : "N/A",
      })
      console.log(`[MQTT] ${appTime.toISOString()} Full Payload:`, data)
      console.log(`[MQTT] ${appTime.toISOString()} ============================================`)

      // Parse topic: polytrack/{machineId}/{dataType}
      const topicParts = topic.split("/")
      if (topicParts.length !== 3 || topicParts[0] !== "polytrack") {
        console.error(`[MQTT] Invalid topic format: ${topic}`)
        return
      }

      const machineId = topicParts[1]
      const dataType = topicParts[2]

      // Route to appropriate handler based on data type
      switch (dataType) {
        case "telemetry":
          await this.handleTelemetry(machineId, data)
          break
        case "attributes":
          await this.handleAttributes(machineId, data)
          break
        case "status":
          await this.handleStatus(machineId, data)
          break
        default:
          console.warn(`[MQTT] Unknown data type: ${dataType}`)
      }
    } catch (error) {
      console.error(`[MQTT] ${new Date().toISOString()} Error handling message:`, error)
    }
  }

  /**
   * Handle telemetry data (production quantities, metrics)
   */
  private async handleTelemetry(machineId: string, data: TelemetryMessage): Promise<void> {
    const supabaseClient = supabase()
    if (!supabaseClient) {
      console.error("[MQTT] Supabase client not available")
      return
    }

    const timestamp = new Date().toISOString()
    console.log(`[MQTT] ${timestamp} Processing telemetry for machine ${machineId}:`, data)

    const actualQuantity = data.JobGoodPartsCounter ?? data.actual_quantity
    const cycleTime = data.LastCycleTime ?? data.cycle_time
    const machineStatus = mapMachineStatus(data.MachineStatus) ?? data.status

    console.log(`[MQTT] ${timestamp} Mapped values:`, {
      actualQuantity,
      cycleTime,
      machineStatus,
      originalData: {
        JobGoodPartsCounter: data.JobGoodPartsCounter,
        actual_quantity: data.actual_quantity,
        MachineStatus: data.MachineStatus,
        MachineStatusType: typeof data.MachineStatus,
      },
    })

    try {
      if (machineStatus !== undefined) {
        try {
          const { error: statusError } = await supabaseClient
            .from("machines")
            .update({
              status: machineStatus,
              updated_at: new Date().toISOString(),
            })
            .eq("id", machineId)

          if (statusError) {
            console.error(`[MQTT] ${timestamp} Error updating machine status:`, statusError)
          } else {
            console.log(`[MQTT] ${timestamp} ✅ Updated machine ${machineId} status to: ${machineStatus}`)
          }
        } catch (error) {
          console.error(`[MQTT] ${timestamp} Error updating machine status:`, error)
        }
      }

      if (actualQuantity !== undefined) {
        console.log(`[MQTT] ${timestamp} Fetching orders for machine: ${machineId}`)

        const { data: orders, error: ordersError } = await supabaseClient
          .from("orders")
          .select("*")
          .eq("machine_id", machineId)
          .order("planned_start", { ascending: true })

        if (ordersError) {
          console.error(`[MQTT] ${timestamp} Error fetching orders for machine ${machineId}:`, ordersError)
          return
        }

        console.log(
          `[MQTT] ${timestamp} Found ${orders?.length || 0} orders for machine ${machineId}:`,
          orders?.map((o) => ({
            id: o.id,
            actual: o.actual_quantity,
            target: o.target_quantity,
            status: o.status,
            complete: (o.actual_quantity || 0) >= (o.target_quantity || 0),
          })),
        )

        const currentOrder = orders?.find((order) => (order.actual_quantity || 0) < (order.target_quantity || 0))

        if (currentOrder) {
          console.log(`[MQTT] ${timestamp} Current order found:`, {
            orderId: currentOrder.id,
            currentActual: currentOrder.actual_quantity,
            targetQuantity: currentOrder.target_quantity,
            newActual: actualQuantity,
            willBeComplete: actualQuantity >= (currentOrder.target_quantity || 0),
          })

          const { data: updatedOrder, error: updateError } = await supabaseClient
            .from("orders")
            .update({
              actual_quantity: actualQuantity,
              updated_at: new Date().toISOString(),
            })
            .eq("id", currentOrder.id)
            .select()

          if (updateError) {
            console.error(`[MQTT] ${timestamp} Error updating order ${currentOrder.id}:`, updateError)
            console.error(`[MQTT] ${timestamp} Update details:`, {
              orderId: currentOrder.id,
              attemptedQuantity: actualQuantity,
              previousQuantity: currentOrder.actual_quantity,
            })
            return
          }

          console.log(`[MQTT] ${timestamp} ✅ Successfully updated order ${currentOrder.id}:`, {
            previousQuantity: currentOrder.actual_quantity,
            newQuantity: actualQuantity,
            updatedOrderData: updatedOrder,
          })

          const orderCompleted = actualQuantity >= (currentOrder.target_quantity || 0)

          if (orderCompleted) {
            console.log(`[MQTT] ${timestamp} 🎉 Order ${currentOrder.id} COMPLETED! Transitioning to next order...`)
            console.log(`[MQTT] ${timestamp} Completion details:`, {
              finalQuantity: actualQuantity,
              targetQuantity: currentOrder.target_quantity,
              overage: actualQuantity - (currentOrder.target_quantity || 0),
            })

            await supabaseClient
              .from("orders")
              .update({
                status: "completed",
                machine_id: null,
                end_time: new Date().toISOString(),
              })
              .eq("id", currentOrder.id)

            const nextOrder = orders?.find(
              (order) => order.id !== currentOrder.id && (order.actual_quantity || 0) < (order.target_quantity || 0),
            )

            if (nextOrder) {
              await supabaseClient
                .from("orders")
                .update({
                  machine_id: machineId,
                  status: "production",
                  start_time: new Date().toISOString(),
                })
                .eq("id", nextOrder.id)

              console.log(`[MQTT] ${timestamp} ✅ Assigned next order ${nextOrder.id} to machine ${machineId}`)
            } else {
              console.log(`[MQTT] ${timestamp} ℹ️  No more orders available for machine ${machineId}`)
            }
          }
        } else {
          console.warn(`[MQTT] ${timestamp} ⚠️  No active order for machine ${machineId}`)
          console.warn(`[MQTT] ${timestamp} Reason: All orders are either complete or no orders assigned`)
          console.warn(`[MQTT] ${timestamp} Received quantity ${actualQuantity} cannot be saved`)
          console.warn(
            `[MQTT] ${timestamp} Available orders:`,
            orders?.map((o) => ({
              id: o.id,
              actual: o.actual_quantity,
              target: o.target_quantity,
              isComplete: (o.actual_quantity || 0) >= (o.target_quantity || 0),
            })),
          )
        }
      }

      // machine_data is for temperature, pressure, speed, etc. - sensor readings
      // Production counts are stored in orders.actual_quantity
      if (data.temperature !== undefined || data.pressure !== undefined || data.speed !== undefined) {
        const { error: telemetryError } = await supabaseClient.from("machine_data").insert({
          machine_id: machineId,
          temperature: data.temperature,
          pressure: data.pressure,
          speed: data.speed,
          cycle_time: cycleTime,
          timestamp: new Date().toISOString(),
        })

        if (telemetryError) {
          console.error(`[MQTT] ${timestamp} Error storing sensor data:`, telemetryError)
        } else {
          console.log(`[MQTT] ${timestamp} ✅ Stored sensor data for machine ${machineId}`)
        }
      }
    } catch (error) {
      console.error(`[MQTT] ${timestamp} ❌ Error processing telemetry for machine ${machineId}:`, error)
      if (error instanceof Error) {
        console.error(`[MQTT] ${timestamp} Error stack:`, error.stack)
      }
    }
  }

  /**
   * Handle attribute updates
   */
  private async handleAttributes(machineId: string, data: any): Promise<void> {
    const supabaseClient = supabase()
    if (!supabaseClient) {
      return
    }

    const timestamp = new Date().toISOString()
    console.log(`[MQTT] ${timestamp} Processing attributes for machine ${machineId}:`, data)

    // Update machine attributes in database if needed
    // This could include configuration changes, firmware updates, etc.
  }

  /**
   * Handle status updates
   */
  private async handleStatus(machineId: string, data: any): Promise<void> {
    const supabaseClient = supabase()
    if (!supabaseClient) {
      return
    }

    const timestamp = new Date().toISOString()
    console.log(`[MQTT] ${timestamp} Processing status for machine ${machineId}:`, data)

    const mappedStatus = mapMachineStatus(data.status ?? data.MachineStatus)

    if (mappedStatus) {
      try {
        await supabaseClient
          .from("machines")
          .update({
            status: mappedStatus,
            updated_at: new Date().toISOString(),
          })
          .eq("id", machineId)

        console.log(`[MQTT] ${timestamp} ✅ Updated machine ${machineId} status to: ${mappedStatus}`)
      } catch (error) {
        console.error(`[MQTT] ${timestamp} Error updating machine status:`, error)
      }
    }
  }

  /**
   * Publish a message to a topic
   */
  async publish(topic: string, message: any): Promise<void> {
    if (!this.client || !this.client.connected) {
      console.error("[MQTT] Client not connected, cannot publish")
      return
    }

    try {
      const payload = JSON.stringify(message)
      await new Promise<void>((resolve, reject) => {
        this.client?.publish(topic, payload, { qos: 1 }, (err) => {
          if (err) {
            console.error(`[MQTT] Failed to publish to ${topic}:`, err)
            reject(err)
          } else {
            console.log(`[MQTT] Published to topic: ${topic}`)
            resolve()
          }
        })
      })
    } catch (error) {
      console.error(`[MQTT] Error publishing to ${topic}:`, error)
    }
  }

  /**
   * Disconnect from the broker
   */
  async disconnect(): Promise<void> {
    if (this.client) {
      this.client.end()
      this.subscribedMachines.clear()
      console.log("[MQTT] Disconnected from broker")
    }
  }

  /**
   * Get list of subscribed machines
   */
  getSubscribedMachines(): string[] {
    return Array.from(this.subscribedMachines)
  }
}

// Singleton instance
let mqttClient: PolyTrackMqttClient | null = null

/**
 * Initialize the MQTT client (call this on app startup)
 */
export async function initializeMqttClient(brokerUrl?: string): Promise<PolyTrackMqttClient | null> {
  if (mqttClient) {
    console.log("[MQTT] Client already initialized")
    return mqttClient
  }

  const url = brokerUrl || process.env.MQTT_BROKER_URL || "mqtt://localhost:1883"

  try {
    mqttClient = new PolyTrackMqttClient({ brokerUrl: url })
    const connected = await mqttClient.connect()

    if (connected) {
      await mqttClient.subscribeToAllMachines()
      return mqttClient
    }

    return null
  } catch (error) {
    console.error("[MQTT] Failed to initialize MQTT client:", error)
    return null
  }
}

/**
 * Get the current MQTT client instance
 */
export function getMqttClient(): PolyTrackMqttClient | null {
  return mqttClient
}

export { PolyTrackMqttClient }
