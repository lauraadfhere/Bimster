"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { Activity, HeartPulse, LayoutDashboard, Settings, Table2, Users } from "lucide-react"
import { BimsterLogo } from "@/components/brand/logo"
import { useReadings } from "@/components/providers/readings-provider"
import { cn } from "@/lib/utils"
import { Badge } from "@/components/ui/badge"

const NAV = [
  { href: "/dashboard", label: "Overview", icon: LayoutDashboard },
  { href: "/dashboard/measure", label: "Measure", icon: HeartPulse },
  { href: "/dashboard/readings", label: "Readings", icon: Table2 },
  { href: "/dashboard/patients", label: "Patients", icon: Users },
  { href: "/dashboard/settings", label: "Settings", icon: Settings },
]

export function DashboardShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname()
  const { user, backendInfo } = useReadings()
  return (
    <div className="flex min-h-[calc(100dvh-7rem)]">
      <aside className="sticky top-28 hidden h-[calc(100dvh-8.5rem)] w-60 shrink-0 flex-col justify-between self-start border-r bg-white px-4 py-6 md:flex">
        <nav className="space-y-1">
          {NAV.map((n) => {
            const active = n.href === "/dashboard" ? pathname === n.href : pathname.startsWith(n.href)
            return (
              <Link
                key={n.href}
                href={n.href}
                className={cn(
                  "flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-semibold transition-colors",
                  active ? "bg-brand text-white" : "text-muted-foreground hover:bg-accent hover:text-foreground",
                )}
              >
                <n.icon className="size-4.5" />
                {n.label}
              </Link>
            )
          })}
        </nav>
        <div className="space-y-3">
          <div className="rounded-xl border bg-background p-3">
            <p className="flex items-center gap-2 text-xs font-semibold">
              <Activity className="size-3.5 text-brand" />
              Backend
            </p>
            <p className="mt-1 text-xs text-muted-foreground">{backendInfo.label}</p>
          </div>
          <div className="rounded-xl border bg-background p-3">
            {user ? (
              <>
                <p className="text-xs font-semibold">{user.name}</p>
                <p className="mt-0.5 text-xs text-muted-foreground">
                  {user.role}
                  {user.clinic ? ` · ${user.clinic}` : ""}
                </p>
              </>
            ) : (
              <>
                <p className="text-xs font-semibold">Demo mode</p>
                <Link href="/account" className="mt-0.5 block text-xs font-medium text-brand hover:underline">
                  Sign in to sync
                </Link>
              </>
            )}
          </div>
        </div>
      </aside>
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2 border-b bg-white px-4 py-3 md:hidden">
          <BimsterLogo dark href="/" />
          <Badge variant="secondary" className="ml-auto">
            {backendInfo.live ? "Live" : "Demo"}
          </Badge>
        </div>
        <div className="flex gap-1 overflow-x-auto border-b bg-white px-4 py-2 md:hidden">
          {NAV.map((n) => {
            const active = n.href === "/dashboard" ? pathname === n.href : pathname.startsWith(n.href)
            return (
              <Link
                key={n.href}
                href={n.href}
                className={cn(
                  "shrink-0 rounded-lg px-3 py-2 text-sm font-semibold",
                  active ? "bg-brand text-white" : "text-muted-foreground",
                )}
              >
                {n.label}
              </Link>
            )
          })}
        </div>
        <div className="px-4 py-8 sm:px-6 lg:px-8">{children}</div>
      </div>
    </div>
  )
}
