"use client"

import { useEffect, useMemo, useState } from "react"
import { BellRing, Mail, Send, X } from "lucide-react"
import { toast } from "sonner"
import { useReadings } from "@/components/providers/readings-provider"
import {
  DEFAULT_ALERTS,
  EMAIL_RE,
  MAX_RECIPIENTS,
  isHigh,
  loadAlerts,
  loadLog,
  saveAlerts,
  sendAlert,
  thresholdLabel,
  type AlertLogEntry,
  type AlertSettings,
  type Threshold,
} from "@/lib/alerts"
import { category, type Reading } from "@/lib/bp/types"
import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Switch } from "@/components/ui/switch"

const THRESHOLDS: { id: Threshold; title: string; text: string }[] = [
  { id: "stage2", title: "Stage 2", text: "140 / 90 or more" },
  { id: "severe", title: "Severe", text: "above 180 / 120" },
  { id: "custom", title: "Custom", text: "your own limits" },
]

const STATUS_CHIP: Record<AlertLogEntry["status"], string> = {
  sent: "bg-emerald-100 text-emerald-800",
  preview: "bg-sky-100 text-sky-800",
  failed: "bg-red-100 text-red-800",
  skipped: "bg-zinc-100 text-zinc-700",
}

export default function AlertsPage() {
  const { shown, user } = useReadings()
  const [s, setS] = useState<AlertSettings>(DEFAULT_ALERTS)
  const [log, setLog] = useState<AlertLogEntry[]>([])
  const [email, setEmail] = useState("")
  const [sending, setSending] = useState(false)
  const [preview, setPreview] = useState<{ subject: string; text: string } | null>(null)

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- settings live in localStorage, read after hydration
    setS(loadAlerts())
    setLog(loadLog())
  }, [])

  const update = (patch: Partial<AlertSettings>) =>
    setS((cur) => {
      const next = { ...cur, ...patch }
      saveAlerts(next)
      return next
    })

  const addRecipient = (e: React.FormEvent) => {
    e.preventDefault()
    const v = email.trim().toLowerCase()
    if (!EMAIL_RE.test(v)) return toast.error("That is not a valid email address.")
    if (s.recipients.includes(v)) return setEmail("")
    if (s.recipients.length >= MAX_RECIPIENTS) return toast.error(`At most ${MAX_RECIPIENTS} recipients.`)
    update({ recipients: [...s.recipients, v] })
    setEmail("")
  }

  const matching = useMemo(() => shown.filter((r) => isHigh(r, s)), [shown, s])
  const sample: Reading = matching.at(-1) ?? { date: "2026-12-07", time: "20:00", person: user?.name ?? "Example", sys: 184, dia: 96, pulse: 78, note: "", source: "example", cat: category(184, 96) }

  const sendTest = async () => {
    setSending(true)
    const res = await sendAlert(sample, s, { test: true })
    setSending(false)
    setLog(loadLog())
    if (res.status === "sent") toast.success(`Test email sent to ${s.recipients.join(", ")}`)
    else if (res.status === "preview") {
      setPreview({ subject: res.subject ?? "", text: res.text ?? "" })
      toast.info(user ? "No email provider configured yet — showing the email that would be sent." : "Sign in to send real emails — showing a preview.")
    } else toast.error(res.error ?? "Could not send")
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-black tracking-[-0.02em]">Email alerts</h1>
          <p className="mt-1 max-w-2xl text-sm text-muted-foreground">
            Get an email when a device reading crosses your threshold, fires a trigger rule, or the device reports a problem. Imported files never trigger alerts.
          </p>
        </div>
        <label className="flex items-center gap-3 rounded-lg bg-white px-4 py-2.5 shadow-depth-1">
          <span className="text-sm font-bold">{s.enabled ? "Alerts on" : "Alerts off"}</span>
          <Switch checked={s.enabled} onCheckedChange={(v) => update({ enabled: v })} aria-label="Enable email alerts" />
        </label>
      </div>

      <div className="grid gap-6 xl:grid-cols-[1.1fr_1fr]">
        <div className="space-y-6">
          <section className="rounded-lg bg-white p-5 shadow-depth-2">
            <h2 className="font-bold">Recipients</h2>
            <p className="mt-1 text-xs text-muted-foreground">Up to {MAX_RECIPIENTS} addresses — yourself, a family member, your clinician.</p>
            <form onSubmit={addRecipient} className="mt-3 flex gap-2">
              <Input type="email" placeholder="name@example.com" value={email} onChange={(e) => setEmail(e.target.value)} />
              <Button type="submit" variant="outline" disabled={!email.trim()}>
                Add
              </Button>
            </form>
            <ul className="mt-3 flex flex-wrap gap-2">
              {s.recipients.map((r) => (
                <li key={r} className="inline-flex items-center gap-1.5 rounded-full bg-brand/10 py-1 ps-3 pe-1.5 text-sm font-semibold text-brand">
                  <Mail className="size-3.5" /> {r}
                  <button type="button" onClick={() => update({ recipients: s.recipients.filter((x) => x !== r) })} className="rounded-full p-0.5 hover:bg-brand/15" aria-label={`Remove ${r}`}>
                    <X className="size-3.5" />
                  </button>
                </li>
              ))}
              {!s.recipients.length && <li className="text-sm text-muted-foreground">No recipients yet.</li>}
            </ul>
          </section>

          <section className="rounded-lg bg-white p-5 shadow-depth-2">
            <h2 className="font-bold">Alert when a reading is</h2>
            <div className="mt-3 grid gap-3 sm:grid-cols-3">
              {THRESHOLDS.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => update({ threshold: t.id })}
                  className={cn(
                    "rounded-lg border p-3 text-start transition",
                    s.threshold === t.id ? "border-brand bg-brand/5 shadow-depth-1 ring-1 ring-brand" : "hover:border-zinc-400",
                  )}
                >
                  <p className="text-sm font-bold">{t.title}</p>
                  <p className="text-xs text-muted-foreground">{t.text}</p>
                </button>
              ))}
            </div>
            {s.threshold === "custom" && (
              <div className="mt-4 grid max-w-xs grid-cols-2 gap-3">
                {(["sys", "dia"] as const).map((k) => (
                  <label key={k} className="text-xs font-semibold text-muted-foreground">
                    {k === "sys" ? "Systolic ≥" : "Diastolic ≥"}
                    <Input type="number" className="mt-1" value={s[k]} onChange={(e) => update({ [k]: Number(e.target.value) } as Partial<AlertSettings>)} />
                  </label>
                ))}
              </div>
            )}
            <div className="mt-5 border-t pt-4">
              <p className="text-sm font-semibold">Send emails about</p>
              <div className="mt-2 grid gap-2 sm:grid-cols-3">
                {(
                  [
                    ["bp", "Blood pressure issues"],
                    ["triggers", "Trigger rules"],
                    ["device", "Device messages"],
                  ] as const
                ).map(([k, label]) => (
                  <label key={k} className="flex items-center justify-between gap-2 border px-3 py-2 text-sm">
                    {label}
                    <Switch checked={s.topics[k]} onCheckedChange={(v) => update({ topics: { ...s.topics, [k]: v } })} />
                  </label>
                ))}
              </div>
            </div>
            <div className="mt-5 grid gap-4 border-t pt-4 sm:grid-cols-2">
              <label className="flex items-center justify-between gap-3 text-sm">
                <span>
                  <span className="font-semibold">Include test data</span>
                  <span className="block text-xs text-muted-foreground">Lets the simulation trigger alerts</span>
                </span>
                <Switch checked={s.includeTest} onCheckedChange={(v) => update({ includeTest: v })} />
              </label>
              <label className="text-sm">
                <span className="font-semibold">Quiet period</span>
                <select value={s.cooldownMin} onChange={(e) => update({ cooldownMin: Number(e.target.value) })} className="mt-1 block h-9 w-full rounded-md border bg-white px-2.5 text-sm">
                  <option value={15}>15 minutes between emails</option>
                  <option value={60}>1 hour between emails</option>
                  <option value={240}>4 hours between emails</option>
                </select>
              </label>
            </div>
            <p className="mt-4 text-xs text-muted-foreground">
              {matching.length} of {shown.length} readings in the current view are {thresholdLabel(s)}.
            </p>
          </section>
        </div>

        <div className="space-y-6">
          <section className="overflow-hidden rounded-lg bg-white shadow-depth-2">
            <div className="flex items-center justify-between border-b px-5 py-3.5">
              <h2 className="font-bold">Email preview</h2>
              <Button size="sm" onClick={sendTest} disabled={sending || !s.recipients.length}>
                <Send /> {sending ? "Sending…" : "Send test email"}
              </Button>
            </div>
            <div className="bg-zinc-50 p-5">
              <div className="mx-auto max-w-md overflow-hidden rounded-md border bg-white shadow-depth-1">
                <div className="bg-brand px-4 py-2.5 text-sm font-extrabold text-white">Bimster</div>
                <div className="space-y-1.5 p-4 text-sm text-zinc-700">
                  <p className="text-xs text-muted-foreground">
                    To: {s.recipients.join(", ") || "—"}
                    <br />
                    Subject: {preview?.subject ?? `Bimster alert: high blood pressure ${sample.sys}/${sample.dia} (${sample.cat})`}
                  </p>
                  <p className="tabular pt-2 text-3xl font-black text-red-700">
                    {sample.sys}/{sample.dia} <span className="text-sm font-semibold text-muted-foreground">mm Hg</span>
                  </p>
                  {preview ? (
                    <pre className="font-sans text-[13px] leading-6 whitespace-pre-wrap">{preview.text}</pre>
                  ) : (
                    <>
                      <p>A reading above your alert threshold was recorded.</p>
                      <p>
                        {sample.date} {sample.time} · {sample.cat} · pulse {sample.pulse ?? "–"} bpm
                      </p>
                      <p className="text-xs text-muted-foreground">If a reading is above 180/120, rest 5 minutes and measure again. If it stays high, contact a doctor.</p>
                    </>
                  )}
                </div>
              </div>
            </div>
          </section>

          <section className="rounded-lg bg-white shadow-depth-2">
            <h2 className="flex items-center gap-2 border-b px-5 py-3.5 font-bold">
              <BellRing className="size-4 text-brand" /> Alert history
            </h2>
            <ol className="max-h-72 divide-y overflow-y-auto">
              {log.map((e, i) => (
                <li key={i} className="px-5 py-2.5 text-sm">
                  <div className="flex items-center gap-2">
                    <span className={cn("rounded px-1.5 py-0.5 text-[10px] font-bold uppercase", STATUS_CHIP[e.status])}>{e.status}</span>
                    <span className="tabular font-semibold">{e.reading}</span>
                    <span className="tabular ms-auto text-xs text-muted-foreground">{e.at.slice(0, 16).replace("T", " ")}</span>
                  </div>
                  <p className="mt-0.5 text-xs text-muted-foreground">{e.detail}</p>
                </li>
              ))}
              {!log.length && <li className="px-5 py-8 text-center text-sm text-muted-foreground">No alerts yet.</li>}
            </ol>
          </section>
        </div>
      </div>
    </div>
  )
}
