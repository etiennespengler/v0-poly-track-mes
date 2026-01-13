// This file handles automatic MQTT client initialization on application startup
import { initializeMqttClient } from "./mqtt-client"

let initializationPromise: Promise<void> | null = null

/**
 * Initialize MQTT client automatically on server startup
 * This is called once when the application starts
 */
export async function autoInitializeMqtt(): Promise<void> {
  // Prevent multiple simultaneous initialization attempts
  if (initializationPromise) {
    return initializationPromise
  }

  initializationPromise = (async () => {
    try {
      console.log("[MQTT Auto-Init] ========================================")
      console.log("[MQTT Auto-Init] Starting automatic MQTT client initialization...")
      console.log("[MQTT Auto-Init] ========================================")

      const brokerUrl = process.env.MQTT_BROKER_URL

      if (!brokerUrl) {
        console.warn("[MQTT Auto-Init] ========================================")
        console.warn(
          "[MQTT Auto-Init] ⚠️  MQTT_BROKER_URL not configured in environment variables"
        )
        console.warn("[MQTT Auto-Init] MQTT client will not be initialized.")
        console.warn("[MQTT Auto-Init] Set MQTT_BROKER_URL in .env.local to enable MQTT.")
        console.warn("[MQTT Auto-Init] Example: MQTT_BROKER_URL=mqtt://localhost:1883")
        console.warn("[MQTT Auto-Init] ========================================")
        return
      }

      console.log(`[MQTT Auto-Init] Broker URL configured: ${brokerUrl}`)
      console.log("[MQTT Auto-Init] Attempting to connect...")

      const client = await initializeMqttClient(brokerUrl)

      if (client) {
        console.log("[MQTT Auto-Init] ========================================")
        console.log("[MQTT Auto-Init] ✅ MQTT client initialized successfully!")
        const subscribedMachines = client.getSubscribedMachines()
        console.log(`[MQTT Auto-Init] ✅ Subscribed to ${subscribedMachines.length} machine(s)`)
        if (subscribedMachines.length > 0) {
          console.log(`[MQTT Auto-Init] Machine IDs: ${subscribedMachines.join(", ")}`)
        }
        console.log("[MQTT Auto-Init] ========================================")
      } else {
        console.error("[MQTT Auto-Init] ========================================")
        console.error("[MQTT Auto-Init] ❌ Failed to initialize MQTT client")
        console.error("[MQTT Auto-Init] Check broker URL and network connectivity")
        console.error("[MQTT Auto-Init] ========================================")
      }
    } catch (error) {
      console.error("[MQTT Auto-Init] ========================================")
      console.error("[MQTT Auto-Init] ❌ Error during automatic MQTT initialization:")
      console.error("[MQTT Auto-Init]", error)
      console.error("[MQTT Auto-Init] ========================================")
    }
  })()

  return initializationPromise
}
