'use client'

import dynamic from "next/dynamic"

const DynamicPlanCorrectionView = dynamic(() => import("@/components/plan-correction-view"), {
  ssr: false,
  loading: () => <p>Loading...</p>,
})

export default function PlanCorrectionPage() {
  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-bold">Plankorrektur</h1>
      <DynamicPlanCorrectionView />
    </div>
  )
}
