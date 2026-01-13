"use client"

import { Badge } from "@/components/ui/badge"
import { AlertCircle, Database, WifiOff } from "lucide-react"

interface DataSourceIndicatorProps {
  usingMockData?: boolean
  isConfigured?: boolean
  className?: string
}

export function DataSourceIndicator({ usingMockData, isConfigured, className }: DataSourceIndicatorProps) {
  if (!isConfigured) {
    return (
      <Badge variant="secondary" className={className}>
        <WifiOff className="w-3 h-3 mr-1" />
        No Database Configured
      </Badge>
    )
  }

  if (usingMockData) {
    return (
      <Badge variant="destructive" className={className}>
        <AlertCircle className="w-3 h-3 mr-1" />
        Database Offline - Mock Data
      </Badge>
    )
  }

  return (
    <Badge variant="default" className={className}>
      <Database className="w-3 h-3 mr-1" />
      Live Database Connected
    </Badge>
  )
}
