"use client"

import Link from "@/components/locale-link"
import { usePathname } from "next/navigation"
import { Activity, House, BellRing, FileText, HeartHandshake, HeartPulse, LayoutDashboard, Pill, LogOut, Settings, Table2, UserRound, Users, Zap } from "lucide-react"
import { useRouter } from "next/navigation"
import { toast } from "sonner"
import { UserAvatar } from "@/components/brand/user-avatar"
import { Topbar } from "@/components/site/topbar"
import { Loader } from "@/components/brand/loader"
import { useReadings } from "@/components/providers/readings-provider"
import { useI18n } from "@/lib/i18n"
import { stripLocale } from "@/lib/i18n/config"
import { cn } from "@/lib/utils"

const GROUPS = [
  {
    label: "Monitor",
    items: [
      { href: "/dashboard/start", label: "Start", icon: House },
      { href: "/dashboard", label: "Overview", icon: LayoutDashboard },
      { href: "/dashboard/simulation", label: "Simulation", icon: Activity },
      { href: "/dashboard/measure", label: "Measure", icon: HeartPulse },
      { href: "/dashboard/readings", label: "Readings", icon: Table2 },
      { href: "/dashboard/report", label: "Doctor report", icon: FileText },
    ],
  },
  {
    label: "Care",
    items: [
      { href: "/dashboard/patients", label: "Patients", icon: Users },
      { href: "/dashboard/medication", label: "Medication", icon: Pill },
      { href: "/dashboard/trigger", label: "Trigger", icon: Zap },
      { href: "/dashboard/alerts", label: "Email alerts", icon: BellRing },
      { href: "/dashboard/caregivers", label: "Family & caregivers", icon: HeartHandshake },
    ],
  },
  {
    label: "Account",
    items: [
      { href: "/dashboard/profile", label: "Profile", icon: UserRound },
      { href: "/dashboard/settings", label: "Settings", icon: Settings },
    ],
  },
]
const ALL = GROUPS.flatMap((g) => g.items)

const isActive = (pathname: string, href: string) => (href === "/dashboard" ? pathname === href : pathname.startsWith(href))

export function DashboardShell({ children }: { children: React.ReactNode }) {
  const pathname = stripLocale(usePathname())
  const { href } = useI18n()
  const { user, backendInfo, hydrated, logout } = useReadings()
  const router = useRouter()
  return (
    <div className="bm-dash min-h-dvh">
      <Topbar variant="app" />
      <div className="flex min-h-[calc(100dvh-4rem)]">
        <aside className="sticky top-16 hidden print:!hidden h-[calc(100dvh-4rem)] w-56 shrink-0 flex-col self-start border-e bg-white shadow-depth-1 md:flex">
          <nav className="flex-1 space-y-6 overflow-y-auto px-3 py-5">
            {GROUPS.map((g) => (
              <div key={g.label}>
                <p className="px-3 pb-1.5 text-[10px] font-bold tracking-[0.14em] text-[#6b6b6b] uppercase">{g.label}</p>
                <ul className="space-y-0.5">
                  {g.items.map((n) => {
                    const active = isActive(pathname, n.href)
                    return (
                      <li key={n.href}>
                        <Link
                          href={n.href}
                          aria-current={active ? "page" : undefined}
                          className={cn(
                            "flex h-9 items-center gap-3 px-3 text-sm transition-colors",
                            active ? "bg-crimson/[0.07] font-bold text-crimson" : "font-medium text-ink hover:bg-zinc-100",
                          )}
                        >
                          <n.icon className={cn("size-[18px] shrink-0", active ? "text-crimson" : "text-ink")} strokeWidth={active ? 2.25 : 1.75} />
                          {n.label}
                        </Link>
                      </li>
                    )
                  })}
                </ul>
              </div>
            ))}
          </nav>

          <div className="m-3 flex items-center gap-2 border p-2">
            <Link href={user ? "/dashboard/profile" : "/login"} className="flex min-w-0 flex-1 items-center gap-2.5">
              <UserAvatar user={user} />
              <span className="min-w-0">
                <span className="block truncate text-sm font-bold text-zinc-900">{user ? user.name : "Demo mode"}</span>
                <span className="flex items-center gap-1.5 truncate text-[11px] text-zinc-500">
                  <span className={cn("size-1.5 rounded-full", backendInfo.live ? "bg-emerald-500" : "bg-zinc-400")} />
                  {user ? user.role : "Sign in to sync"} · {backendInfo.live ? "Parse" : "Local"}
                </span>
              </span>
            </Link>
            {user && (
              <button
                type="button"
                aria-label="Log out"
                title="Log out"
                onClick={async () => {
                  await logout()
                  toast.success("Signed out")
                  router.push(href("/login"))
                }}
                className="p-2 text-zinc-900 transition-colors hover:bg-zinc-100"
              >
                <LogOut className="size-4 rtl:rotate-180" />
              </button>
            )}
          </div>
        </aside>

        <div className="min-w-0 flex-1">
          <div className="flex gap-1 overflow-x-auto border-b bg-white px-4 py-2 md:hidden print:hidden">
            {ALL.map((n) => (
              <Link
                key={n.href}
                href={n.href}
                className={cn("shrink-0 rounded-md px-3 py-1.5 text-sm font-semibold", isActive(pathname, n.href) ? "bg-crimson text-white" : "text-zinc-700")}
              >
                {n.label}
              </Link>
            ))}
          </div>
          <div className="bm-square px-4 py-8 sm:px-6 lg:px-8 print:p-0">{hydrated ? children : <Loader className="py-32 text-zinc-700" label="Loading readings" />}</div>
        </div>
      </div>
    </div>
  )
}
