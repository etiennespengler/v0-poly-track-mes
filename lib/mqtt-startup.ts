// Server-side MQTT initialization that runs on app startup
// This ensures MQTT connects immediately when the server starts

import { autoInitializeMqtt } from "./mqtt-init"

// Initialize MQTT immediately when this module is imported
// This runs once on server startup
if (typeof window === "undefined") {
  console.log("[MQTT Startup] Module loaded - initializing MQTT client...")
  autoInitializeMqtt()
    .then(() => {
      console.log("[MQTT Startup] Initialization complete")
    })
    .catch((error) => {
      console.error("[MQTT Startup] Initialization failed:", error)
    })
}
