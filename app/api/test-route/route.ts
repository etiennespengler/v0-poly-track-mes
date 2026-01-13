// This console.log will tell us if this test file is being loaded
console.log("Loading app/api/test-route/route.ts")

import { NextResponse } from "next/server"

export async function GET() {
  console.log("GET request received at /api/test-route")
  return NextResponse.json({ message: "Hello from test-route!" }, { status: 200 })
}

export async function POST() {
  console.log("POST request received at /api/test-route")
  return NextResponse.json({ message: "POST received at test-route!" }, { status: 200 })
}
