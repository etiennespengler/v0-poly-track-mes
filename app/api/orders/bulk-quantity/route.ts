import { type NextRequest, NextResponse } from "next/server"
import { supabase } from "@/lib/supabase"

// POST /api/orders/bulk-quantity - Update multiple orders' quantity data
export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const supabaseClient = supabase()

    if (!supabaseClient) {
      return NextResponse.json({ success: false, error: "Database not configured" }, { status: 503 })
    }

    if (!Array.isArray(body.updates)) {
      return NextResponse.json({ success: false, error: "Updates must be an array" }, { status: 400 })
    }

    const results = []
    const errors = []

    for (const update of body.updates) {
      if (!update.id) {
        errors.push({ error: "Missing order ID", update })
        continue
      }

      const updateData: any = { updated_at: new Date().toISOString() }

      if (update.target_quantity !== undefined) {
        if (typeof update.target_quantity !== "number" || update.target_quantity < 0) {
          errors.push({ error: "target_quantity must be a non-negative number", update })
          continue
        }
        updateData.target_quantity = update.target_quantity
      }

      if (update.actual_quantity !== undefined) {
        if (typeof update.actual_quantity !== "number" || update.actual_quantity < 0) {
          errors.push({ error: "actual_quantity must be a non-negative number", update })
          continue
        }
        updateData.actual_quantity = update.actual_quantity
      }

      try {
        const { data, error } = await supabaseClient
          .from("orders")
          .update(updateData)
          .eq("id", update.id)
          .select("id, target_quantity, actual_quantity, updated_at")
          .single()

        if (error) {
          errors.push({ error: error.message, update })
        } else {
          results.push({
            id: data.id,
            target_quantity: data.target_quantity,
            actual_quantity: data.actual_quantity,
            quantity_difference: data.target_quantity - data.actual_quantity,
            completion_percentage: Math.round((data.actual_quantity / data.target_quantity) * 100),
            updated_at: data.updated_at,
          })
        }
      } catch (err) {
        errors.push({ error: "Database error", update })
      }
    }

    return NextResponse.json({
      success: true,
      data: {
        updated: results,
        errors: errors,
        total_processed: body.updates.length,
        successful_updates: results.length,
        failed_updates: errors.length,
      },
    })
  } catch (error) {
    return NextResponse.json({ success: false, error: "Internal server error" }, { status: 500 })
  }
}
