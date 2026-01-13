import { type NextRequest, NextResponse } from "next/server"
import { getMqttClient } from "@/lib/mqtt-client"

// POST /api/mqtt/subscribe - Subscribe to a specific machine
export async function POST(request: NextRequest) {
  try {
    const { machineId } = await request.json()

    if (!machineId) {
      return NextResponse.json(
        {
          success: false,
          error: "machineId is required",
        },
        { status: 400 },
      )
    }

    const client = getMqttClient()
    if (!client) {
      return NextResponse.json(
        {
          success: false,
          error: "MQTT client not initialized",
        },
        { status: 500 },
      )
    }

    await client.subscribeToMachine(machineId)

    return NextResponse.json({
      success: true,
      message: `Subscribed to machine ${machineId}`,
      data: {
        machine_id: machineId,
        subscribed_topics: [
          `polytrack/${machineId}/telemetry`,
          `polytrack/${machineId}/attributes`,
          `polytrack/${machineId}/status`,
        ],
      },
    })
  } catch (error: any) {
    console.error("Error subscribing to machine:", error)
    return NextResponse.json(
      {
        success: false,
        error: error.message || "Internal server error",
      },
      { status: 500 },
    )
  }
}
