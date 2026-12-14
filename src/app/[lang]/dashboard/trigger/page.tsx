"use client"

import { useMemo, useState } from "react"
import { BellRing, Info, Siren, TriangleAlert, Zap } from "lucide-react"
import { useReadings } from "@/components/providers/readings-provider"
import { RULES, probe, run, type Level } from "@/lib/bp/engine"
import { CATEGORY_STYLE, category } from "@/lib/bp/types"
import { cn } from "@/lib/utils"
import { Switch } from "@/components/ui/switch"

const LEVEL: Record<Level, { label: string; icon: typeof Siren; chip: string }> = {
  urgent: { label: "Urgent", icon: Siren, chip: "bg-red-100 text-red-800" },
  warning: { label: "Warning", icon: TriangleAlert, chip: "bg-amber-100 text-amber-800" },
  info: { label: "Info", icon: Info, chip: "bg-sky-100 text-sky-800" },
}

export default function TriggerPage() {
  const { shown } = useReadings()
  const [enabled, setEnabled] = useState(() => new Set(RULES.map((r) => r.id)))
  const [sys, setSys] = useState(184)
  const [dia, setDia] = useState(96)
  const [pulse, setPulse] = useState(78)

  const firings = useMemo(() => run(shown, enabled), [shown, enabled])
  const perRule = useMemo(() => Object.fromEntries(RULES.map((r) => [r.id, firings.filter((f) => f.rule.id === r.id).length])), [firings])
  const last = shown.at(-1)
  const probed = useMemo(
    () => (sys > dia ? probe(shown, sys, dia, pulse || null, last?.date ?? "2026-12-07", "20:00").filter((f) => enabled.has(f.rule.id)) : []),
    [shown, sys, dia, pulse, last, enabled],
  )
  const toggle = (id: string, on: boolean) =>
    setEnabled((s) => {
      const n = new Set(s)
      if (on) n.add(id)
      else n.delete(id)
      return n
    })

  return (
    <div className="space-y-6">
      <div>
        <p className="inline-flex items-center gap-1.5 rounded-full bg-brand/10 px-2.5 py-1 text-xs font-bold text-brand">
          <Zap className="size-3.5" /> PressureEngine use case
        </p>
        <h1 className="mt-2 text-2xl font-black tracking-[-0.02em]">Trigger</h1>
        <p className="mt-1 max-w-2xl text-sm text-muted-foreground">
          Rules watch every reading as it arrives and fire an action — the same logic a Parse Cloud{" "}
          <code className="rounded bg-muted px-1 font-mono text-xs">afterSave</code> trigger would run on the server. Below it runs live
          over the {shown.length} readings in the current view.
        </p>
      </div>

      <div className="grid gap-6 xl:grid-cols-[1.1fr_1fr]">
        {/* Rules */}
        <section className="rounded-lg bg-white shadow-depth-2">
          <h2 className="border-b px-5 py-3.5 font-bold">Rules</h2>
          <ul className="divide-y">
            {RULES.map((r) => {
              const L = LEVEL[r.level]
              return (
                <li key={r.id} className={cn("flex items-start gap-4 px-5 py-4", !enabled.has(r.id) && "opacity-50")}>
                  <L.icon className="mt-0.5 size-5 shrink-0 text-muted-foreground" />
                  <div className="min-w-0 flex-1">
                    <p className="flex flex-wrap items-center gap-2 text-sm font-bold">
                      {r.name}
                      <span className={cn("rounded px-1.5 py-0.5 text-[10px] font-bold uppercase", L.chip)}>{L.label}</span>
                      <span className="tabular text-xs font-semibold text-muted-foreground">fired {perRule[r.id]}×</span>
                    </p>
                    <p className="mt-1 text-xs text-muted-foreground">
                      <span className="font-semibold text-foreground">When</span> {r.when}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      <span className="font-semibold text-foreground">Then</span> {r.action}
                    </p>
                  </div>
                  <Switch checked={enabled.has(r.id)} onCheckedChange={(on) => toggle(r.id, on)} aria-label={`Enable ${r.name}`} />
                </li>
              )
            })}
          </ul>
        </section>

        <div className="space-y-6">
          {/* Probe */}
          <section className="rounded-lg bg-white p-5 shadow-depth-2">
            <h2 className="font-bold">Test a reading</h2>
            <p className="mt-1 text-xs text-muted-foreground">Type a reading as if it arrived now; the engine checks it against the history.</p>
            <div className="mt-4 grid grid-cols-3 gap-3">
              {[
                ["Systolic", sys, setSys],
                ["Diastolic", dia, setDia],
                ["Pulse", pulse, setPulse],
              ].map(([label, v, set]) => (
                <label key={label as string} className="text-xs font-semibold text-muted-foreground">
                  {label as string}
                  <input
                    type="number"
                    value={v as number}
                    onChange={(e) => (set as (n: number) => void)(Number(e.target.value))}
                    className="tabular mt-1 block w-full rounded-md border bg-white px-2.5 py-2 text-base font-bold text-foreground shadow-depth-1 focus:border-brand focus:outline-none"
                  />
                </label>
              ))}
            </div>
            <div className="mt-4 rounded-md bg-muted/60 p-3">
              {sys > dia ? (
                <p className="text-sm font-semibold">
                  {sys}/{dia} is{" "}
                  <span style={{ color: CATEGORY_STYLE[category(sys, dia)].hex }}>{category(sys, dia)}</span>
                  {" — "}
                  {probed.length ? `${probed.length} rule(s) fire:` : "no rule fires."}
                </p>
              ) : (
                <p className="text-sm font-semibold text-red-700">Systolic must be above diastolic.</p>
              )}
              <ul className="mt-2 space-y-1.5">
                {probed.map((f) => (
                  <li key={f.rule.id} className="flex gap-2 text-xs">
                    <span className={cn("h-fit rounded px-1.5 py-0.5 font-bold uppercase", LEVEL[f.rule.level].chip)}>{LEVEL[f.rule.level].label}</span>
                    <span>
                      <span className="font-bold">{f.rule.name}:</span> {f.rule.action}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          </section>

          {/* Log */}
          <section className="rounded-lg bg-white shadow-depth-2">
            <h2 className="flex items-center gap-2 border-b px-5 py-3.5 font-bold">
              <BellRing className="size-4 text-brand" /> Firing log
              <span className="tabular ms-auto text-xs font-semibold text-muted-foreground">{firings.length} event(s)</span>
            </h2>
            <ol className="max-h-80 divide-y overflow-y-auto">
              {[...firings].reverse().map((f, i) => (
                <li key={i} className="flex items-center gap-3 px-5 py-2.5 text-sm">
                  <span className={cn("rounded px-1.5 py-0.5 text-[10px] font-bold uppercase", LEVEL[f.rule.level].chip)}>{LEVEL[f.rule.level].label}</span>
                  <span className="font-semibold">{f.rule.name}</span>
                  <span className="tabular ms-auto text-xs text-muted-foreground">
                    {f.reading.sys}/{f.reading.dia} · {f.reading.date} {f.reading.time}
                  </span>
                </li>
              ))}
              {!firings.length && <li className="px-5 py-8 text-center text-sm text-muted-foreground">No rule fired on these readings.</li>}
            </ol>
          </section>
        </div>
      </div>

      <p className="text-xs text-muted-foreground">
        Rules are guidance for follow-up, not a diagnosis. Urgent rules mirror the guide: above 180/120, rest and measure again, and contact a
        doctor if it stays high.
      </p>
    </div>
  )
}
