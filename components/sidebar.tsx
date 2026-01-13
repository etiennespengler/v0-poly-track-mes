"use client"

import { useState } from "react"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { cn } from "@/lib/utils"
import {
  BarChart,
  Home,
  Settings,
  Wrench,
  ClipboardList,
  Hammer,
  Activity,
  Calendar,
  FileText,
  Edit,
  ChevronLeft,
  ChevronRight,
} from "lucide-react"
import { Button } from "@/components/ui/button"

const navItems = [
  { name: "Dashboard", href: "/", icon: Home },
  { type: "divider" },
  { type: "section", name: "Planung" },
  { name: "Aufträge", href: "/orders", icon: ClipboardList },
  { name: "Auftragsplanung", href: "/auftragsplanung", icon: Calendar },
  { name: "Plankorrektur", href: "/planung/plankorrektur", icon: Edit },
  { type: "divider" },
  { type: "section", name: "Park" },
  { name: "Maschinenstatus", href: "/machine-status", icon: Activity },
  { name: "Maschinenpark", href: "/machines", icon: Settings },
  { name: "Werkzeugpark", href: "/tools", icon: Hammer },
  { type: "divider" },
  { type: "section", name: "Wartung" },
  { name: "Maschinenwartung", href: "/machine-maintenance", icon: Wrench },
  { name: "Werkzeugwartung", href: "/tool-maintenance", icon: Wrench },
  { type: "divider" },
  { type: "section", name: "Berichte" },
  { name: "Berichte & Analytics", href: "/reports", icon: BarChart },
  { name: "Produktionsreport", href: "/production-report", icon: FileText },
]

export default function Sidebar() {
  const pathname = usePathname()
  const [isCollapsed, setIsCollapsed] = useState(false)

  return (
    <nav
      className={cn(
        "bg-gray-100 dark:bg-gray-800 p-4 transition-all duration-300 ease-in-out",
        isCollapsed ? "w-20" : "w-64",
      )}
    >
      <div className="flex justify-between items-center mb-4">
        <div
          className={cn(
            "flex flex-col items-start transition-all duration-300 ease-in-out",
            isCollapsed ? "items-center" : "items-start",
          )}
        >
          <span
            className={cn(
              "text-xl font-bold transition-all duration-300 ease-in-out",
              isCollapsed ? "text-sm" : "text-xl",
            )}
          >
            {isCollapsed ? "PT" : "PolyTrack"}
          </span>
          <span
            className={cn(
              "text-[10px] text-gray-500 transition-all duration-300 ease-in-out",
              isCollapsed ? "hidden" : "block",
            )}
          >
            ODIN TEC UG
          </span>
        </div>
        <Button variant="ghost" size="icon" onClick={() => setIsCollapsed(!isCollapsed)} className="ml-auto">
          {isCollapsed ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
        </Button>
      </div>
      <div className="space-y-1">
        {navItems.map((item, index) => {
          if (item.type === "divider") {
            return <hr key={`divider-${index}`} className="my-1 border-gray-200 dark:border-gray-700" />
          }
          if (item.type === "section") {
            return (
              <div
                key={`section-${index}`}
                className={cn(
                  "mt-2 mb-1 px-3 text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase",
                  isCollapsed ? "hidden" : "block",
                )}
              >
                {item.name}
              </div>
            )
          }
          return (
            <Link
              key={item.name}
              href={item.href}
              className={cn(
                "flex items-center space-x-2 px-3 py-1.5 rounded-md text-sm font-medium",
                pathname === item.href
                  ? "bg-gray-200 dark:bg-gray-700 text-blue-600"
                  : "text-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-700",
                isCollapsed ? "justify-center" : "justify-start",
              )}
              title={isCollapsed ? item.name : ""}
            >
              <item.icon className="w-4 h-4" />
              <span className={cn("transition-all duration-300 ease-in-out", isCollapsed ? "hidden" : "block")}>
                {item.name}
              </span>
            </Link>
          )
        })}
      </div>
    </nav>
  )
}
