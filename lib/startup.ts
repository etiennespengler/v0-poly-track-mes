// This file runs on server startup to initialize background services
import { autoInitializeMqtt } from "./mqtt-init"

console.log("[Startup] ========================================")
console.log("[Startup] PolyTrack Application Starting...")
console.log("[Startup] ========================================")

// Initialize MQTT on startup (don't block startup if it fails)
autoInitializeMqtt()
  .then(() => {
    console.log("[Startup] Background services initialized successfully")
  })
  .catch((error) => {
    console.error("[Startup] Warning: Background service initialization failed:", error)
    console.error("[Startup] The application will continue, but MQTT may not be available")
  })
