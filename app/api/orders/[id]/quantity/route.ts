import { type NextRequest, NextResponse } from "next/server"
import { supabase } from "@/lib/supabase"
import { mockOrders } from "@/lib/mock-data"

// GET /api/orders/[id]/quantity - Get order quantity data
export async function GET(request: NextRequest, { params }: { params: { id: string } }) {
  try {
    const { id } = params
    const supabaseClient = supabase()

    if (!supabaseClient) {
      // Return mock data if Supabase is not configured
      const order = mockOrders.find((o) => o.id === id)
      if (!order) {
        return NextResponse.json({ success: false, error: "Order not found" }, { status: 404 })
      }

      return NextResponse.json({
        success: true,
        data: {
          id: order.id,
          target_quantity: order.target_quantity,
          actual_quantity: order.actual_quantity,
          quantity_difference: order.target_quantity - order.actual_quantity,
          completion_percentage: Math.round((order.actual_quantity / order.target_quantity) * 100),
          updated_at: order.updated_at,
        },
        source: "mock",
      })
    }

    const { data, error } = await supabaseClient
      .from("orders")
      .select("id, target_quantity, actual_quantity, updated_at")
      .eq("id", id)
      .single()

    if (error) {
      if (error.code === "PGRST116") {
        return NextResponse.json({ success: false, error: "Order not found" }, { status: 404 })
      }
      return NextResponse.json({ success: false, error: error.message }, { status: 500 })
    }

    const quantityData = {
      id: data.id,
      target_quantity: data.target_quantity,
      actual_quantity: data.actual_quantity,
      quantity_difference: data.target_quantity - data.actual_quantity,
      completion_percentage: Math.round((data.actual_quantity / data.target_quantity) * 100),
      updated_at: data.updated_at,
    }

    return NextResponse.json({
      success: true,
      data: quantityData,
      source: "database",
    })
  } catch (error) {
    return NextResponse.json({ success: false, error: "Internal server error" }, { status: 500 })
  }
}

// PATCH /api/orders/[id]/quantity - Update order quantity data
export async function PATCH(request: NextRequest, { params }: { params: { id: string } }) {
  try {
    const { id } = params
    const body = await request.json()
    const supabaseClient = supabase()

    if (!supabaseClient) {
      return NextResponse.json({ success: false, error: "Database not configured" }, { status: 503 })
    }

    // Validate input
    const allowedFields = ["target_quantity", "actual_quantity"]
    const updateData: any = { updated_at: new Date().toISOString() }

    for (const field of allowedFields) {
      if (body[field] !== undefined) {
        if (typeof body[field] !== "number" || body[field] < 0) {
          return NextResponse.json({ success: false, error: `${field} must be a non-negative number` }, { status: 400 })
        }
        updateData[field] = body[field]
      }
    }

    if (Object.keys(updateData).length === 1) {
      // Only updated_at
      return NextResponse.json({ success: false, error: "No valid quantity fields provided" }, { status: 400 })
    }

    const { data, error } = await supabaseClient
      .from("orders")
      .update(updateData)
      .eq("id", id)
      .select("id, target_quantity, actual_quantity, updated_at")
      .single()

    if (error) {
      if (error.code === "PGRST116") {
        return NextResponse.json({ success: false, error: "Order not found" }, { status: 404 })
      }
      return NextResponse.json({ success: false, error: error.message }, { status: 400 })
    }

    const quantityData = {
      id: data.id,
      target_quantity: data.target_quantity,
      actual_quantity: data.actual_quantity,
      quantity_difference: data.target_quantity - data.actual_quantity,
      completion_percentage: Math.round((data.actual_quantity / data.target_quantity) * 100),
      updated_at: data.updated_at,
    }

    return NextResponse.json({
      success: true,
      data: quantityData,
      message: "Quantity data updated successfully",
    })
  } catch (error) {
    return NextResponse.json({ success: false, error: "Internal server error" }, { status: 500 })
  }
}
