"use client"

import { useEffect, useState } from "react"
import Link from "@/components/locale-link"
import { FileText, Loader2, Play } from "lucide-react"
import { toast } from "sonner"
import { SCENARIOS, type ScenarioId } from "@/lib/sim/scenarios"
import { simulate, type SimulationResult, type VitalRecord } from "@/lib/sim/vitals"
import { loadRecords } from "@/lib/sim/client"
import { openSimulationPdf } from "@/lib/sim/pdf"
import { cn } from "@/lib/utils"

type Loaded = { records: VitalRecord[]; result: SimulationResult }

export function SimulationPdfButtons() {
  const [busy, setBusy] = useState<ScenarioId | null>(null)
  return (
    <div className="flex flex-wrap items-center gap-2 rounded-xl bg-white p-3 shadow-depth-2 print:hidden">
      <FileText className="ms-1 size-4 text-ink" />
      <span className="me-auto text-sm font-bold text-ink">Simulation results as PDF</span>
      {SCENARIOS.map((s) => (
        <button
          key={s.id}
          type="button"
          disabled={busy === s.id}
          onClick={async () => {
            setBusy(s.id)
            try {
              const records = await loadRecords(s)
              await openSimulationPdf(records, simulate(records))
            } catch (e) {
              toast.error((e as Error).message)
            } finally {
              setBusy(null)
            }
          }}
          className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-zinc-300 bg-white px-3 text-sm font-bold text-ink hover:border-ink disabled:opacity-40"
        >
          {busy === s.id && <Loader2 className="size-3.5 animate-spin" />}
          {s.patient} · {s.label}
        </button>
      ))}
    </div>
  )
}

/* the two CSV patients, read from public/simulations through the same parser and engine as the simulation page */
export function SimulationPatients() {
  const [loaded, setLoaded] = useState<Partial<Record<ScenarioId, Loaded>>>({})
  const [busy, setBusy] = useState<ScenarioId | null>(null)

  useEffect(() => {
    SCENARIOS.forEach((s) =>
      loadRecords(s)
        .then((records) => setLoaded((m) => ({ ...m, [s.id]: { records, result: simulate(records) } })))
        .catch(() => {}),
    )
  }, [])

  return (
    <section className="space-y-3">
      <div>
        <h2 className="text-lg font-extrabold text-ink">Simulation patients</h2>
        <p className="text-sm text-muted-foreground">Read from the two CSV files. Synthetic data, kept apart from real readings.</p>
      </div>
      <div className="grid gap-4 md:grid-cols-2">
        {SCENARIOS.map((s) => {
          const l = loaded[s.id]
          const r = l?.result
          const crit = r?.events.filter((e) => e.level === "CRITICAL").length ?? 0
          return (
            <article key={s.id} className="rounded-xl bg-white p-5 shadow-depth-2">
              <div className="flex items-center gap-3">
                <span className={cn("grid size-11 shrink-0 place-items-center rounded-full text-sm font-black text-white", s.kind === "condition" ? "bg-crimson" : "bg-steel")}>
                  {s.patient.slice(0, 2).toUpperCase()}
                </span>
                <div className="min-w-0">
                  <p className="text-lg leading-tight font-extrabold text-ink">{s.patient}</p>
                  <p className="text-xs text-muted-foreground">
                    {r ? `${r.profile.age} y · ${r.profile.sex} · BMI ${r.profile.bmi} · ${r.profile.patientId}` : "Loading…"}
                  </p>
                </div>
                <span className={cn("ms-auto rounded-full px-2.5 py-1 text-[11px] font-bold", s.kind === "condition" ? "bg-crimson/10 text-crimson" : "bg-zinc-100 text-ink")}>
                  {s.label}
                </span>
              </div>
              <dl className="mt-4 grid grid-cols-3 gap-3 border-t pt-3">
                <div>
                  <dt className="text-xs text-muted-foreground">Average</dt>
                  <dd className="bm-figure text-xl font-extrabold text-ink">{r?.summary.avgSys != null ? `${Math.round(r.summary.avgSys)}/${Math.round(r.summary.avgDia ?? 0)}` : "–"}</dd>
                </div>
                <div>
                  <dt className="text-xs text-muted-foreground">Records</dt>
                  <dd className="bm-figure text-xl font-extrabold text-ink">{r?.summary.records ?? "–"}</dd>
                </div>
                <div>
                  <dt className="text-xs text-muted-foreground">Alerts</dt>
                  <dd className={cn("bm-figure text-xl font-extrabold", crit ? "text-crimson" : "text-ink")}>
                    {r ? r.events.length : "–"}
                    {r && <span className="ms-1 font-sans text-xs font-medium text-muted-foreground">{crit} critical</span>}
                  </dd>
                </div>
              </dl>
              <div className="mt-4 flex flex-wrap gap-2">
                <Link href={`/dashboard/simulation?patient=${s.id}`} className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-crimson px-3 text-sm font-bold text-white hover:bg-crimson-deep">
                  <Play className="size-3.5 fill-current" /> Run simulation
                </Link>
                <button
                  type="button"
                  disabled={!l || busy === s.id}
                  onClick={async () => {
                    if (!l) return
                    setBusy(s.id)
                    await openSimulationPdf(l.records, l.result).catch((e) => toast.error((e as Error).message))
                    setBusy(null)
                  }}
                  className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-zinc-300 bg-white px-3 text-sm font-bold text-ink hover:border-ink disabled:opacity-40"
                >
                  {busy === s.id ? <Loader2 className="size-3.5 animate-spin" /> : <FileText className="size-3.5" />} PDF report
                </button>
              </div>
            </article>
          )
        })}
      </div>
    </section>
  )
}
