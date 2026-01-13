import { type NextRequest, NextResponse } from "next/server"
import { supabase } from "@/lib/supabase"

// POST /api/thingsboard/attributes - Receive attribute updates from ThingsBoard
export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const supabaseClient = supabase()

    // ThingsBoard attributes format:
    // {
    //   "deviceName": "ProductionLine1",
    //   "deviceType": "ProductionCounter",
    //   "attributes": {
    //     "orderId": "AUF001",
    //     "status": "production",
    //     "targetQuantity": 1000
    //   }
    // }

    console.log("Received ThingsBoard attributes:", body)

    if (!body.attributes || !body.attributes.orderId) {
      return NextResponse.json(
        {
          success: false,
          error: "Missing orderId in attributes",
        },
        { status: 400 },
      )
    }

    const orderId = body.attributes.orderId
    const updateData: any = {
      updated_at: new Date().toISOString(),
    }

    // Map ThingsBoard attributes to our order fields
    if (body.attributes.status) {
      updateData.status = body.attributes.status
    }
    if (body.attributes.targetQuantity !== undefined) {
      updateData.target_quantity = Number(body.attributes.targetQuantity)
    }
    if (body.attributes.actualQuantity !== undefined) {
      updateData.actual_quantity = Number(body.attributes.actualQuantity)
    }

    if (!supabaseClient) {
      return NextResponse.json({
        success: true,
        message: "Attributes received (mock mode)",
        data: { orderId, updateData },
        source: "mock",
      })
    }

    const { data, error } = await supabaseClient
      .from("orders")
      .update(updateData)
      .eq("id", orderId)
      .select("*")
      .single()

    if (error) {
      return NextResponse.json(
        {
          success: false,
          error: error.message,
        },
        { status: 400 },
      )
    }

    return NextResponse.json({
      success: true,
      message: "Attributes processed successfully",
      data: data,
    })
  } catch (error) {
    console.error("ThingsBoard attributes error:", error)
    return NextResponse.json(
      {
        success: false,
        error: "Internal server error",
      },
      { status: 500 },
    )
  }
}
