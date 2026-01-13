import { type NextRequest, NextResponse } from "next/server"
import { supabase } from "@/lib/supabase"
import { updateOrderQuantityAndSendTelemetry } from "@/app/actions/thingsboard-actions"

// GET /api/orders/[id] - Get a single order by ID
export async function GET(request: NextRequest, { params }: { params: Promise<{ id: string }> | { id: string } }) {
  console.log("Server: /api/orders/[id] GET route hit.")
  const resolvedParams = await params // Await params here
  console.log("Server: Params received:", resolvedParams)
  try {
    const { id } = resolvedParams // Destructure from the awaited object

    if (!id) {
      console.error("Server: Order ID is missing in params for GET /api/orders/[id].")
      return NextResponse.json({ success: false, error: "Order ID is required" }, { status: 400 })
    }

    const supabaseClient = supabase()

    if (!supabaseClient) {
      console.error("Server: Database not configured for GET /api/orders/[id].")
      return NextResponse.json({ success: false, error: "Database not configured" }, { status: 503 })
    }

    const { data, error } = await supabaseClient.from("orders").select("*").eq("id", id).single()

    if (error) {
      if (error.code === "PGRST116") {
        // No rows found
        console.warn(`Server: Order with ID ${id} not found.`)
        return NextResponse.json({ success: false, error: "Order not found" }, { status: 404 })
      }
      console.error(`Server: Supabase error fetching order ${id}:`, error.message)
      return NextResponse.json({ success: false, error: error.message }, { status: 500 })
    }

    console.log(`Server: Successfully fetched order ${id}.`)
    return NextResponse.json({ success: true, data: data })
  } catch (error: any) {
    // Catch any error during destructuring or execution
    console.error("Server: Error in GET /api/orders/[id]:", error)
    // Return a generic error message to the client, log detailed error on server
    return NextResponse.json({ success: false, error: error.message || "Internal server error" }, { status: 500 })
  }
}

// PUT /api/orders/[id] - Update an order by ID
export async function PUT(request: NextRequest, { params }: { params: Promise<{ id: string }> | { id: string } }) {
  console.log("Server: /api/orders/[id] PUT route hit.")
  const resolvedParams = await params // Await params here
  console.log("Server: Params received:", resolvedParams)
  try {
    const orderId = resolvedParams.id // Destructure from the awaited object
    const { actual_quantity } = await request.json()

    if (!orderId || actual_quantity === undefined) {
      return NextResponse.json({ error: "Missing orderId or actual_quantity" }, { status: 400 })
    }

    const result = await updateOrderQuantityAndSendTelemetry(orderId, actual_quantity)

    if (result.success) {
      return NextResponse.json(result.data)
    } else {
      return NextResponse.json({ error: result.error }, { status: 500 })
    }
  } catch (error: any) {
    console.error("Server: Error in PUT /api/orders/[id]:", error)
    return NextResponse.json({ success: false, error: error.message || "Internal server error" }, { status: 500 })
  }
}

// DELETE /api/orders/[id] - Delete an order by ID
export async function DELETE(request: NextRequest, { params }: { params: Promise<{ id: string }> | { id: string } }) {
  console.log("Server: /api/orders/[id] DELETE route hit.")
  const resolvedParams = await params // Await params here
  console.log("Server: Params received:", resolvedParams)
  try {
    const { id } = resolvedParams // Destructure from the awaited object

    if (!id) {
      console.error("Server: Order ID is missing in params for DELETE /api/orders/[id].")
      return NextResponse.json({ success: false, error: "Order ID is required" }, { status: 400 })
    }

    const supabaseClient = supabase()

    if (!supabaseClient) {
      console.error("Server: Database not configured for DELETE /api/orders/[id].")
      return NextResponse.json({ success: false, error: "Database not configured" }, { status: 503 })
    }

    const { error } = await supabaseClient.from("orders").delete().eq("id", id)

    if (error) {
      console.error(`Server: Supabase error deleting order ${id}:`, error.message)
      return NextResponse.json({ success: false, error: error.message }, { status: 400 })
    }

    console.log(`Server: Successfully deleted order ${id}.`)
    return NextResponse.json({ success: true, message: "Order deleted successfully" })
  } catch (error: any) {
    console.error("Server: Error in DELETE /api/orders/[id]:", error)
    return NextResponse.json({ success: false, error: error.message || "Internal server error" }, { status: 500 })
  }
}
