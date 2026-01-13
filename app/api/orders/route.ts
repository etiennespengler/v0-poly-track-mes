import { type NextRequest, NextResponse } from "next/server"
import { supabase } from "@/lib/supabase"
import { mockOrders } from "@/lib/mock-data"

// GET /api/orders - Get all orders
export async function GET(request: NextRequest) {
  console.log("Server: /api/orders GET route hit.")
  try {
    const supabaseClient = supabase()

    if (!supabaseClient) {
      console.log("Server: Supabase not configured, returning mock data for /api/orders.")
      return NextResponse.json({
        success: true,
        data: mockOrders.map((order) => ({
          id: order.id,
          customer: order.customer,
          product: order.product,
          target_quantity: order.target_quantity,
          actual_quantity: order.actual_quantity,
          status: order.status,
          delivery_date: order.delivery_date,
          planned_start: order.planned_start,
          planned_end: order.planned_end,
          machine_id: order.machine_id,
          tool_id: order.tool_id,
          updated_at: order.updated_at,
        })),
        source: "mock",
      })
    }

    console.log("[v0] Attempting to fetch orders from Supabase...")

    let data, error
    try {
      const result = await supabaseClient
        .from("orders")
        .select(
          "id, customer, product, target_quantity, actual_quantity, status, delivery_date, planned_start, planned_end, machine_id, tool_id, updated_at",
        )
        .order("created_at", { ascending: false })

      data = result.data
      error = result.error
    } catch (queryError: any) {
      console.error("[v0] Query exception:", queryError)
      // If it's a JSON parsing error, fall back to mock data immediately
      if (queryError instanceof SyntaxError || queryError?.message?.includes("JSON")) {
        console.log("[v0] JSON parsing error detected - falling back to mock data")
        return NextResponse.json({
          success: true,
          data: mockOrders.map((order) => ({
            id: order.id,
            customer: order.customer,
            product: order.product,
            target_quantity: order.target_quantity,
            actual_quantity: order.actual_quantity,
            status: order.status,
            delivery_date: order.delivery_date,
            planned_start: order.planned_start,
            planned_end: order.planned_end,
            machine_id: order.machine_id,
            tool_id: order.tool_id,
            updated_at: order.updated_at,
          })),
          source: "mock",
        })
      }
      throw queryError
    }

    if (error) {
      console.error("[v0] Supabase error object:", JSON.stringify(error, null, 2))
      console.error("Server: Supabase error fetching orders:", error.message)

      console.log("[v0] Falling back to mock data due to Supabase error")
      return NextResponse.json({
        success: true,
        data: mockOrders.map((order) => ({
          id: order.id,
          customer: order.customer,
          product: order.product,
          target_quantity: order.target_quantity,
          actual_quantity: order.actual_quantity,
          status: order.status,
          delivery_date: order.delivery_date,
          planned_start: order.planned_start,
          planned_end: order.planned_end,
          machine_id: order.machine_id,
          tool_id: order.tool_id,
          updated_at: order.updated_at,
        })),
        source: "mock",
      })
    }

    console.log("[v0] Successfully fetched orders. Count:", data?.length || 0)
    console.log("Server: Successfully fetched orders from database.")
    return NextResponse.json({
      success: true,
      data: data,
      source: "database",
    })
  } catch (error) {
    console.error("[v0] Caught exception in GET /api/orders:", error)
    console.error("[v0] Exception type:", error instanceof Error ? error.constructor.name : typeof error)
    console.error("[v0] Exception message:", error instanceof Error ? error.message : String(error))
    console.error("Server: Supabase error fetching orders:", error instanceof Error ? error.message : String(error))

    console.log("[v0] Falling back to mock data due to exception")
    return NextResponse.json({
      success: true,
      data: mockOrders.map((order) => ({
        id: order.id,
        customer: order.customer,
        product: order.product,
        target_quantity: order.target_quantity,
        actual_quantity: order.actual_quantity,
        status: order.status,
        delivery_date: order.delivery_date,
        planned_start: order.planned_start,
        planned_end: order.planned_end,
        machine_id: order.machine_id,
        tool_id: order.tool_id,
        updated_at: order.updated_at,
      })),
      source: "mock",
    })
  }
}

// POST /api/orders - Create new order
export async function POST(request: NextRequest) {
  console.log("Server: /api/orders POST route hit.")
  try {
    const body = await request.json()
    const supabaseClient = supabase()

    if (!supabaseClient) {
      console.error("Server: Database not configured for /api/orders POST.")
      return NextResponse.json({ success: false, error: "Database not configured" }, { status: 503 })
    }

    const { data, error } = await supabaseClient
      .from("orders")
      .insert({ ...body, created_at: new Date().toISOString(), updated_at: new Date().toISOString() })
      .select()
      .single()

    if (error) {
      console.error("Server: Supabase error adding order:", error.message)
      return NextResponse.json({ success: false, error: error.message }, { status: 400 })
    }

    console.log("Server: Successfully added new order.")
    return NextResponse.json({
      success: true,
      data: data,
    })
  } catch (error) {
    console.error("Server: Internal server error in /api/orders POST:", error)
    return NextResponse.json({ success: false, error: "Internal server error" }, { status: 500 })
  }
}
