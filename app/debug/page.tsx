import { EnvDebug } from "@/components/env-debug"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"

export default function DebugPage() {
  const envExampleText = [
    "NEXT_PUBLIC_SUPABASE_URL=https://your-project-id.supabase.co",
    "NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key-here",
    "SUPABASE_SERVICE_ROLE_KEY=your-service-role-key-here"
  ].join("\n")

  return (
    <div className="container mx-auto p-4">
      <h1 className="text-2xl font-bold mb-4">Environment Debug Page</h1>

      <EnvDebug />

      <Card>
        <CardHeader>
          <CardTitle>Expected .env.local Format</CardTitle>
        </CardHeader>
        <CardContent>
          <pre className="bg-muted p-4 rounded text-sm">
            {envExampleText}
          </pre>
          <div className="mt-4 text-sm text-muted-foreground">
            <p>
              <strong>Important:</strong>
            </p>
            <ul className="list-disc list-inside space-y-1">
              <li>
                File must be named exactly <code>.env.local</code>
              </li>
              <li>File must be in the project root directory</li>
              <li>No spaces around the = sign</li>
              <li>
                Variables for browser must start with <code>NEXT_PUBLIC_</code>
              </li>
              <li>Restart development server after changes</li>
            </ul>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
