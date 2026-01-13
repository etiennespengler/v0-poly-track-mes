'use client'

import dynamic from "next/dynamic"

const DynamicOrdersPage = dynamic(() => import("@/components/orders-page"), { ssr: false })

export default function OrdersPage() {
  return <DynamicOrdersPage />
}
