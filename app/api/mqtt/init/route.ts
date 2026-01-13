import { NextResponse } from "next/server"
import { initializeMqttClient } from "@/lib/mqtt-client"

// GET /api/mqtt/init - Initialize MQTT client
export async function GET() {
  try {
    const client = await initializeMqttClient()

    if (client) {
      const subscribedMachines = client.getSubscribedMachines()

      return NextResponse.json({
        success: true,
        message: "MQTT client initialized successfully",
        data: {
          subscribed_machines_count: subscribedMachines.length,
          subscribed_machines: subscribedMachines,
        },
      })
    } else {
      return NextResponse.json(
        {
          success: false,
          error: "Failed to initialize MQTT client",
        },
        { status: 500 },
      )
    }
  } catch (error: any) {
    console.error("Error initializing MQTT client:", error)
    return NextResponse.json(
      {
        success: false,
        error: error.message || "Internal server error",
      },
      { status: 500 },
    )
  }
}
