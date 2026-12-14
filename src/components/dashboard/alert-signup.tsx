"use client"

import { useEffect, useState } from "react"
import Link from "@/components/locale-link"
import { Activity, BellRing, Cpu, Mail, X, Zap } from "lucide-react"
import { toast } from "sonner"
import { DEFAULT_ALERTS, EMAIL_RE, MAX_RECIPIENTS, loadAlerts, saveAlerts, thresholdLabel, type AlertSettings, type AlertTopics } from "@/lib/alerts"
import { cn } from "@/lib/utils"
import { Switch } from "@/components/ui/switch"

const TOPICS: { key: keyof AlertTopics; icon: typeof Activity; title: string; text: (s: AlertSettings) => string }[] = [
  { key: "bp", icon: Activity, title: "Blood pressure issues", text: (s) => `Readings ${thresholdLabel(s)}` },
  { key: "triggers", icon: Zap, title: "Trigger rules", text: () => "Severe, Stage 2 streak, low pressure, evening rise…" },
  { key: "device", icon: Cpu, title: "Device messages", text: () => "Failed readings, wrong clock, USB disconnects" },
]

export function AlertSignup() {
  const [s, setS] = useState<AlertSettings>(DEFAULT_ALERTS)
  const [email, setEmail] = useState("")

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- settings live in localStorage, read after hydration
    setS(loadAlerts())
  }, [])

  const update = (patch: Partial<AlertSettings>) =>
    setS((cur) => {
      const next = { ...cur, ...patch }
      saveAlerts(next)
      return next
    })

  const subscribe = (e: React.FormEvent) => {
    e.preventDefault()
    const v = email.trim().toLowerCase()
    if (!EMAIL_RE.test(v)) return toast.error("Enter a valid email address.")
    if (s.recipients.includes(v)) {
      update({ enabled: true })
      return setEmail("")
    }
    if (s.recipients.length >= MAX_RECIPIENTS) return toast.error(`At most ${MAX_RECIPIENTS} addresses — remove one first.`)
    update({ recipients: [...s.recipients, v], enabled: true })
    setEmail("")
    toast.success(`${v} will receive Bimster alerts`)
  }

  return (
    <section className="grid bg-white shadow-depth-3 lg:grid-cols-[1fr_1.4fr]">
      <div className="bg-zinc-900 p-6 text-white">
        <p className="flex items-center gap-2 text-[11px] font-bold tracking-[0.14em] text-white/60 uppercase">
          <BellRing className="size-3.5" /> Email alerts
        </p>
        <h2 className="mt-2 text-xl font-extrabold">Get told the moment something needs attention</h2>
        <p className="mt-2 text-sm text-white/70">High readings, fired trigger rules and what your device reports — straight to your inbox.</p>
        <form onSubmit={subscribe} className="mt-5 flex">
          <label htmlFor="alert-email" className="sr-only">
            Email address for alerts
          </label>
          <input
            id="alert-email"
            type="email"
            placeholder="you@example.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="h-11 min-w-0 flex-1 border-0 bg-white px-3 text-sm text-zinc-900 outline-none placeholder:text-zinc-400"
          />
          <button type="submit" className="h-11 shrink-0 bg-white/15 px-4 text-sm font-bold transition hover:bg-white/25 disabled:opacity-40" disabled={!email.trim()}>
            Get alerts
          </button>
        </form>
        <ul className="mt-3 flex flex-wrap gap-1.5">
          {s.recipients.map((r) => (
            <li key={r} className="inline-flex items-center gap-1.5 bg-white/10 py-1 ps-2.5 pe-1 text-xs font-semibold">
              <Mail className="size-3" /> {r}
              <button type="button" onClick={() => update({ recipients: s.recipients.filter((x) => x !== r) })} className="p-0.5 hover:bg-white/15" aria-label={`Stop alerts to ${r}`}>
                <X className="size-3" />
              </button>
            </li>
          ))}
        </ul>
      </div>

      <div className="p-6">
        <div className="flex items-center justify-between gap-3">
          <p className="text-sm font-bold text-zinc-900">{s.enabled && s.recipients.length ? "Alerts are on" : "Alerts are off"}</p>
          <Switch checked={s.enabled} onCheckedChange={(v) => update({ enabled: v })} aria-label="Enable email alerts" />
        </div>
        <ul className="mt-4 divide-y border-y">
          {TOPICS.map((tp) => (
            <li key={tp.key} className={cn("flex items-center gap-3 py-3", !s.enabled && "opacity-50")}>
              <tp.icon className="size-[18px] shrink-0 text-zinc-900" />
              <span className="min-w-0 flex-1">
                <span className="block text-sm font-semibold text-zinc-900">{tp.title}</span>
                <span className="block truncate text-xs text-zinc-500">{tp.text(s)}</span>
              </span>
              <Switch
                checked={s.topics[tp.key]}
                onCheckedChange={(v) => update({ topics: { ...s.topics, [tp.key]: v } })}
                aria-label={tp.title}
              />
            </li>
          ))}
        </ul>
        <p className="mt-3 text-xs text-zinc-500">
          Thresholds, quiet period and test emails are on the{" "}
          <Link href="/dashboard/alerts" className="font-semibold text-zinc-900 underline underline-offset-2">
            Alerts page
          </Link>
          .
        </p>
      </div>
    </section>
  )
}
