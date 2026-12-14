"use client"

import { useEffect, useMemo, useState } from "react"
import { useRouter } from "next/navigation"
import { Bell, CalendarX, CheckCheck, CircleAlert, Cpu, HeartHandshake, MailWarning, Siren, type LucideIcon } from "lucide-react"
import { useReadings } from "@/components/providers/readings-provider"
import { useI18n } from "@/lib/i18n"
import { loadAlerts, loadLog } from "@/lib/alerts"
import { VERY_HIGH, loadCaregivers, missedSlots, notifyCaregiversMissed } from "@/lib/care"
import { isTest } from "@/lib/bp/types"
import { loadHistory } from "@/lib/sim/client"
import { cn } from "@/lib/utils"
import { DropdownMenu, DropdownMenuContent, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"

type Level = "urgent" | "error" | "task"

interface Note {
  id: string
  level: Level
  icon: LucideIcon
  title: string
  body: string
  href?: string
}

const SEEN_KEY = "bimster-notifications-seen"
const LEVEL_STYLE: Record<Level, string> = { urgent: "bg-red-600 text-white", error: "bg-amber-500 text-white", task: "bg-zinc-200 text-zinc-800" }
const LEVEL_LABEL: Record<Level, string> = { urgent: "Urgent", error: "Issue", task: "To do" }

const ISSUE = /fail|impossible|disconnect|cannot|error|not sent/i

export function NotificationBell() {
  const { data, link, status, user } = useReadings()
  const { href } = useI18n()
  const router = useRouter()
  const [seen, setSeen] = useState<Set<string>>(new Set())
  const [now, setNow] = useState<Date | null>(null)
  const [open, setOpen] = useState(false)

  useEffect(() => {
    try {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- read state and clock are browser-only
      setSeen(new Set(JSON.parse(localStorage.getItem(SEEN_KEY) || "[]")))
    } catch {}
    setNow(new Date())
    const t = setInterval(() => setNow(new Date()), 5 * 6e4)
    return () => clearInterval(t)
  }, [])

  const missed = useMemo(() => (now ? missedSlots(data, now) : []), [data, now])

  /* caregivers who were given permission hear about missed slots automatically, once per slot */
  useEffect(() => {
    if (missed.length) notifyCaregiversMissed(missed, user?.name || data.at(-1)?.person || "Your family member").catch(() => {})
  }, [missed, user, data])

  const notes = useMemo<Note[]>(() => {
    if (!now) return []
    const out: Note[] = []
    const weekAgo = new Date(now.getTime() - 7 * 864e5).toISOString().slice(0, 10)
    data
      .filter((r) => VERY_HIGH(r) && r.date >= weekAgo)
      .slice(-3)
      .forEach((r) =>
        out.push({
          id: `high:${r.date}:${r.time}:${r.sys}`,
          level: "urgent",
          icon: Siren,
          title: `Very high reading ${r.sys}/${r.dia}${isTest(r) ? " (test data)" : ""}`,
          body: `${r.date} ${r.time}. Rest 5 minutes and measure again; contact a doctor if it stays high.`,
          href: "/dashboard",
        }),
      )
    const run = loadHistory()[0]
    if (run?.critical)
      out.push({
        id: `sim:${run.at}`,
        level: "urgent",
        icon: Siren,
        title: `Simulation · ${run.patient}: ${run.critical} critical alert(s)`,
        body: `${run.alerts} alert(s) in the last run${run.valid ? ", all matching the expected alerts" : ""}. Synthetic data.`,
        href: "/dashboard/simulation",
      })
    if (ISSUE.test(link)) out.push({ id: `device:${link}`, level: "error", icon: Cpu, title: "Device", body: link, href: "/dashboard/measure" })
    if (ISSUE.test(status)) out.push({ id: `status:${status}`, level: "error", icon: CircleAlert, title: "Data", body: status, href: "/dashboard/readings" })
    loadLog()
      .filter((e) => e.status === "failed")
      .slice(0, 2)
      .forEach((e) => out.push({ id: `mail:${e.at}`, level: "error", icon: MailWarning, title: "Alert email not sent", body: `${e.reading} — ${e.detail}`, href: "/dashboard/alerts" }))
    missed.forEach((m) =>
      out.push({ id: `missed:${m.date}:${m.slot}`, level: "task", icon: CalendarX, title: `Missed ${m.slot} reading`, body: `${m.date} — measure now, or note why.`, href: "/dashboard/measure" }),
    )
    const last = data.filter((r) => !isTest(r)).at(-1)
    if (last && last.date < new Date(now.getTime() - 3 * 864e5).toISOString().slice(0, 10))
      out.push({ id: `stale:${last.date}`, level: "task", icon: CalendarX, title: "No reading for 3+ days", body: `Last real reading on ${last.date}.`, href: "/dashboard/measure" })
    const alerts = loadAlerts()
    if (!alerts.enabled || !alerts.recipients.length)
      out.push({ id: "task:alerts", level: "task", icon: MailWarning, title: "Email alerts are off", body: "Add an email to hear about high readings and device problems.", href: "/dashboard/alerts" })
    const pending = loadCaregivers().filter((c) => !c.consentAt)
    if (pending.length)
      out.push({
        id: `task:consent:${pending.map((c) => c.id).join(",")}`,
        level: "task",
        icon: HeartHandshake,
        title: "Caregiver waiting for permission",
        body: `${pending.map((c) => c.name || c.email).join(", ")} will get nothing until you allow it.`,
        href: "/dashboard/caregivers",
      })
    return out
  }, [data, link, status, missed, now])

  const unread = notes.filter((n) => !seen.has(n.id))
  const markAll = () => {
    const next = new Set([...seen, ...notes.map((n) => n.id)])
    setSeen(next)
    localStorage.setItem(SEEN_KEY, JSON.stringify([...next].slice(-200)))
  }

  return (
    <DropdownMenu open={open} onOpenChange={setOpen}>
      <DropdownMenuTrigger
        className="relative inline-flex size-9 items-center justify-center rounded-full text-white/90 transition-colors hover:bg-white/10 hover:text-white"
        aria-label={`Notifications${unread.length ? `, ${unread.length} unread` : ""}`}
      >
        <Bell className="size-[18px]" />
        {unread.length > 0 && (
          <span className="tabular absolute -end-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-white px-1 text-[10px] font-black text-crimson shadow-[0_1px_3px_rgb(0_0_0/0.35)]">
            {unread.length > 9 ? "9+" : unread.length}
          </span>
        )}
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-[22rem] rounded-none p-0">
        <div className="flex items-center justify-between border-b px-4 py-3">
          <p className="text-sm font-extrabold">Notifications</p>
          <button type="button" onClick={markAll} disabled={!unread.length} className="inline-flex items-center gap-1 text-xs font-semibold text-zinc-600 hover:text-zinc-900 disabled:opacity-40">
            <CheckCheck className="size-3.5" /> Mark all read
          </button>
        </div>
        <ul className="max-h-[26rem] divide-y overflow-y-auto">
          {notes.map((n) => (
            <li key={n.id}>
              <button
                type="button"
                onClick={() => {
                  setOpen(false)
                  setSeen((s) => {
                    const next = new Set(s).add(n.id)
                    localStorage.setItem(SEEN_KEY, JSON.stringify([...next].slice(-200)))
                    return next
                  })
                  if (n.href) router.push(href(n.href))
                }}
                className={cn("flex w-full gap-3 px-4 py-3 text-start transition hover:bg-zinc-50", !seen.has(n.id) && "bg-zinc-50/80")}
              >
                <n.icon className="mt-0.5 size-4 shrink-0 text-zinc-900" />
                <span className="min-w-0 flex-1">
                  <span className="flex items-center gap-2">
                    <span className="truncate text-sm font-bold text-zinc-900">{n.title}</span>
                    <span className={cn("shrink-0 px-1.5 py-px text-[9px] font-black uppercase", LEVEL_STYLE[n.level])}>{LEVEL_LABEL[n.level]}</span>
                    {!seen.has(n.id) && <span className="ms-auto size-2 shrink-0 rounded-full bg-red-600" aria-label="unread" />}
                  </span>
                  <span className="mt-0.5 line-clamp-2 block text-xs text-zinc-600">{n.body}</span>
                </span>
              </button>
            </li>
          ))}
          {!notes.length && <li className="px-4 py-10 text-center text-sm text-zinc-500">All clear — nothing needs your attention.</li>}
        </ul>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
