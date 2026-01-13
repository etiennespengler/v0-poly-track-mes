import { NextResponse } from "next/server"
import type { NextRequest } from "next/server"

// This middleware runs on every request
// We use it to ensure MQTT is initialized (only once)
let mqttInitialized = false

export async function proxy(request: NextRequest) {
  // Initialize MQTT on first request (server-side only)
  if (!mqttInitialized && typeof window === "undefined") {
    mqttInitialized = true

    // Import dynamically to avoid issues with build
    const { autoInitializeMqtt } = await import("./lib/mqtt-init")

    // Don't await - let it initialize in background
    autoInitializeMqtt().catch((error) => {
      console.error("[Middleware] Failed to auto-initialize MQTT:", error)
    })
  }

  return NextResponse.next()
}

// Run middleware on all routes
export const config = {
  matcher: [
    /*
     * Match all request paths except for the ones starting with:
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico (favicon file)
     */
    "/((?!_next/static|_next/image|favicon.ico).*)",
  ],
}
