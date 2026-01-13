import { ToolParkView } from "@/components/tool-park-view"

export default function WerkzeugManagementPage() {
  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-bold">Werkzeug-Management</h1>
      <ToolParkView />
      {/* Hier könnten weitere Komponenten oder Inhalte für das Werkzeug-Management stehen */}
    </div>
  )
}
