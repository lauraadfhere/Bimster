"use client"

import { useState } from "react"
import Link from "@/components/locale-link"
import { useReadings } from "@/components/providers/readings-provider"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"

export function SettingsPanel() {
  const { backendInfo, user, logout, clearAll, loadDemo, data, status } = useReadings()
  const [armed, setArmed] = useState(false)

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle>Backend</CardTitle>
            <Badge variant={backendInfo.live ? "default" : "secondary"}>{backendInfo.live ? "Live" : "Demo"}</Badge>
          </div>
          <CardDescription>{backendInfo.label}</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <p className="text-sm leading-6 text-muted-foreground">{backendInfo.detail}</p>
          <div className="rounded-lg bg-muted/50 p-4 font-mono text-xs leading-6">
            NEXT_PUBLIC_PARSE_APP_ID=…
            <br />
            NEXT_PUBLIC_PARSE_JS_KEY=…
            <br />
            NEXT_PUBLIC_PARSE_URL=https://…/parse
          </div>
          <p className="text-xs leading-5 text-muted-foreground">
            Drop these in <code>.env.local</code> and restart — every screen switches to the live backend unchanged. The
            class schema is in <code>backend/schema.json</code>.
          </p>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Account</CardTitle>
          <CardDescription>
            {user ? `Signed in as ${user.name} (${user.role})` : "Not signed in — demo mode needs no account."}
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          {user ? (
            <Button variant="outline" onClick={logout}>
              Sign out
            </Button>
          ) : (
            <Button nativeButton={false} render={<Link href="/login" />}>Sign in or create an account</Button>
          )}
        </CardContent>
      </Card>

      <Card className="lg:col-span-2">
        <CardHeader>
          <CardTitle>Data</CardTitle>
          <CardDescription>
            {data.length} reading(s) in view. Real readings are stored on the configured backend; test data is never
            saved.
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-wrap items-center gap-3">
          <Button variant="outline" onClick={loadDemo}>
            Reload demonstration cohort
          </Button>
          <Button
            variant="destructive"
            disabled={!data.length}
            onClick={async () => {
              if (!armed) {
                setArmed(true)
                setTimeout(() => setArmed(false), 4000)
                return
              }
              setArmed(false)
              await clearAll()
            }}
          >
            {armed ? "Press again to delete all readings" : "Clear all readings"}
          </Button>
          {status && <p className="w-full text-sm text-muted-foreground">{status}</p>}
        </CardContent>
      </Card>
    </div>
  )
}
