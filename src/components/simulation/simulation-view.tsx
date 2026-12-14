"use client"

import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import Link from "@/components/locale-link"
import { useRouter } from "next/navigation"
import { CheckCircle2, CircleAlert, Database, FileText, LayoutDashboard, Loader2, Mail, Pause, Play, RotateCcw, SkipForward } from "lucide-react"
import { toast } from "sonner"
import { useReadings } from "@/components/providers/readings-provider"
import { useI18n } from "@/lib/i18n"
import { loadAlerts } from "@/lib/alerts"
import { SCENARIOS, scenarioById, type ScenarioId } from "@/lib/sim/scenarios"
import { ALERT_INFO, simulate, type AlertEvent, type SimulationResult, type VitalRecord } from "@/lib/sim/vitals"
import { loadHistory, loadRecords, patchHistory, pushHistory, recordDelivery, runSimulation, sendDigest, toReadings, type RunHistoryEntry, type StoredInfo } from "@/lib/sim/client"
import { openSimulationPdf } from "@/lib/sim/pdf"
import { CATEGORY_STYLE, type Category } from "@/lib/bp/types"
import { CRIMSON, INK, STEEL } from "@/lib/palette"
import { cn } from "@/lib/utils"
import { BloodPressureChart, MiniVital, toPoints } from "./vitals-chart"

const SPEEDS = [
  { label: "1×", step: 1 },
  { label: "4×", step: 4 },
  { label: "12×", step: 12 },
]
const TICK_MS = 80

interface ServerRun {
  objectId: string
  scenario: string
  patientName: string
  alerts: number
  critical: number
  valid: boolean
  delivery?: string
  createdAt: string
}

const btn = "inline-flex h-10 items-center gap-2 rounded-lg px-3.5 text-sm font-bold transition disabled:pointer-events-none disabled:opacity-40"
const ghost = cn(btn, "border border-zinc-300 bg-white text-ink hover:border-ink")

function nightsOf(records: VitalRecord[]): [number, number][] {
  const days = [...new Set(records.map((r) => r.at.slice(0, 10)))]
  const tz = records[0]?.at.slice(19) || "Z"
  return days.map((d) => {
    const start = Date.parse(`${d}T00:00:00${tz}`)
    return [start - 2 * 36e5, start + 6 * 36e5]
  })
}

export function SimulationView() {
  const router = useRouter()
  const { href } = useI18n()
  const { add, setPerson, backendInfo } = useReadings()
  const [scenarioId, setScenarioId] = useState<ScenarioId>("peterson")
  const [records, setRecords] = useState<VitalRecord[]>([])
  const [loadError, setLoadError] = useState("")
  const [run, setRun] = useState<{ result: SimulationResult; stored: StoredInfo; at: string } | null>(null)
  const [running, setRunning] = useState(false)
  const [index, setIndex] = useState(0)
  const [playing, setPlaying] = useState(false)
  const [speed, setSpeed] = useState(1)
  const [day, setDay] = useState("all")
  const [history, setHistory] = useState<RunHistoryEntry[]>([])
  const [serverRuns, setServerRuns] = useState<ServerRun[]>([])
  const [sending, setSending] = useState(false)
  const [pdfBusy, setPdfBusy] = useState(false)
  const feedRef = useRef<HTMLOListElement>(null)

  const scenario = scenarioById(scenarioId)!

  useEffect(() => {
    const q = new URLSearchParams(window.location.search).get("patient")
    // eslint-disable-next-line react-hooks/set-state-in-effect -- the query string and storage are browser-only
    if (scenarioById(q)) setScenarioId(q as ScenarioId)
    setHistory(loadHistory())
    fetch("/api/simulations")
      .then((r) => r.json())
      .then((j) => setServerRuns(j.runs ?? []))
      .catch(() => {})
  }, [])

  useEffect(() => {
    let live = true
    loadRecords(scenario)
      .then((list) => {
        if (!live) return
        setRecords(list)
        setIndex(list.length)
        setLoadError("")
      })
      .catch((e) => live && setLoadError((e as Error).message))
    return () => {
      live = false
    }
  }, [scenario])

  /* before a stored run exists, show the same engine's result computed here */
  const preview = useMemo(() => (records.length ? simulate(records) : null), [records])
  const result = run?.result ?? preview

  useEffect(() => {
    if (!playing) return
    const t = setInterval(() => {
      setIndex((i) => {
        const next = Math.min(records.length, i + SPEEDS[speed].step)
        if (next >= records.length) setPlaying(false)
        return next
      })
    }, TICK_MS)
    return () => clearInterval(t)
  }, [playing, speed, records.length])

  const events = useMemo(() => result?.events ?? [], [result])
  const visibleRecords = records.slice(0, index)
  const seenEvents = useMemo(() => {
    const last = records[index - 1]?.recordId ?? 0
    return events.filter((e) => e.recordId <= last)
  }, [events, records, index])
  const points = useMemo(() => toPoints(visibleRecords, events), [visibleRecords, events])
  const days = useMemo(() => [...new Set(records.map((r) => r.date))], [records])
  const tz = records[0]?.at.slice(19) || "Z"
  const domain: [number, number] = useMemo(() => {
    if (!records.length) return [0, 1]
    if (day !== "all") {
      const s = Date.parse(`${day}T00:00:00${tz}`)
      return [s, s + 864e5 - 9e5]
    }
    return [Date.parse(records[0].at), Date.parse(records.at(-1)!.at)]
  }, [records, day, tz])
  const shownPoints = useMemo(() => points.filter((p) => p.t >= domain[0] && p.t <= domain[1]), [points, domain])
  const nights = useMemo(() => nightsOf(records), [records])
  const current = visibleRecords.at(-1)
  const currentEvent = current ? events.find((e) => e.recordId === current.recordId) : undefined

  useEffect(() => {
    feedRef.current?.scrollTo({ top: 0 })
  }, [seenEvents.length])

  const choose = (id: ScenarioId) => {
    setPlaying(false)
    setRun(null)
    setDay("all")
    setRecords([])
    setScenarioId(id)
    window.history.replaceState(null, "", `?patient=${id}`)
  }

  const start = useCallback(async () => {
    setRunning(true)
    setPlaying(false)
    try {
      const res = await runSimulation(scenarioId)
      const at = new Date().toISOString()
      setRun({ result: res.result, stored: res.stored, at })
      const critical = res.result.events.filter((e) => e.level === "CRITICAL").length
      const entry: RunHistoryEntry = {
        at,
        scenario: scenarioId,
        patient: res.result.profile.name,
        alerts: res.result.events.length,
        critical,
        valid: res.result.validation.valid,
        mode: res.stored.mode,
        runId: res.stored.runId,
      }
      setHistory(pushHistory(entry))
      setIndex(0)
      setDay("all")
      setPlaying(true)
      toast.success(
        res.stored.mode === "parse"
          ? `${res.result.profile.name}: run stored on Parse — ${res.result.events.length} alert(s)`
          : `${res.result.profile.name}: evaluated in this browser — ${res.result.events.length} alert(s)`,
      )
      if (res.stored.mode === "parse") fetch("/api/simulations").then((r) => r.json()).then((j) => setServerRuns(j.runs ?? [])).catch(() => {})
      /* automatic digest only when alerts are on and the user accepts test data by email */
      const settings = loadAlerts()
      if (res.result.events.length && settings.enabled && settings.recipients.length && settings.includeTest) {
        const sent = await sendDigest(res.result, settings)
        if (sent) {
          setHistory(patchHistory(at, { delivery: sent.status }))
          recordDelivery(res.stored.runId, sent.status)
        }
      }
    } catch (e) {
      toast.error(`Simulation failed: ${(e as Error).message}`)
    } finally {
      setRunning(false)
    }
  }, [scenarioId])

  const emailDigest = async () => {
    if (!result) return
    const settings = loadAlerts()
    if (!settings.recipients.length) {
      toast.error("Add a recipient in Email alerts first.")
      router.push(href("/dashboard/alerts"))
      return
    }
    setSending(true)
    const res = await sendDigest(result, settings)
    setSending(false)
    if (!res) return toast.message("No alerts to send — this run is clean.")
    if (run) {
      setHistory(patchHistory(run.at, { delivery: res.status }))
      recordDelivery(run.stored.runId, res.status)
    }
    if (res.status === "sent") toast.success(`Alert digest emailed to ${settings.recipients.join(", ")}`)
    else if (res.status === "preview") toast.message("Digest composed — preview only (sign in and configure an email provider to send).")
    else toast.error(`Digest not sent: ${res.error}`)
  }

  const toDashboard = () => {
    const ok = add(toReadings(records))
    if (!ok) return toast.error("You have real readings. Export and clear them before loading simulation data.")
    setPerson(scenario.patient)
    toast.success(`${scenario.patient} loaded into the dashboard as test data`)
    router.push(href("/dashboard"))
  }

  const pdf = async () => {
    if (!result) return
    setPdfBusy(true)
    try {
      await openSimulationPdf(records, result, run?.stored)
    } catch (e) {
      toast.error(`Could not build the PDF: ${(e as Error).message}`)
    } finally {
      setPdfBusy(false)
    }
  }

  const jumpTo = (e: AlertEvent) => {
    setPlaying(false)
    setDay(e.date)
    const i = records.findIndex((r) => r.recordId === e.recordId)
    if (i >= 0) setIndex(Math.max(index, i + 1))
  }

  const v = result?.validation
  const s = result?.summary
  const p = result?.profile
  const critical = events.filter((e) => e.level === "CRITICAL").length

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-[1.75rem] leading-tight font-black text-ink">Simulation</h1>
          <p className="mt-1 max-w-2xl text-sm text-muted-foreground">
            Seven days of 15-minute vitals from a patient file, replayed through the alert engine, checked against the alerts the file expects and stored on{" "}
            {backendInfo.live ? "Parse" : "this browser"}.
          </p>
        </div>
        <label className="text-xs font-bold text-muted-foreground">
          Patient
          <select
            value={scenarioId}
            onChange={(e) => choose(e.target.value as ScenarioId)}
            className="mt-1 block h-11 w-72 border border-zinc-300 bg-white px-3 text-sm font-semibold text-ink"
            aria-label="Choose the simulation patient"
          >
            {SCENARIOS.map((sc) => (
              <option key={sc.id} value={sc.id}>
                {sc.patient} — {sc.label}
              </option>
            ))}
          </select>
        </label>
      </div>

      {/* patient strip */}
      <section className="grid gap-px overflow-hidden rounded-xl bg-zinc-200 shadow-depth-2 md:grid-cols-[1.4fr_repeat(4,1fr)]">
        <div className="bg-white p-4">
          <div className="flex items-center gap-3">
            <span className={cn("grid size-11 shrink-0 place-items-center rounded-full text-sm font-black text-white", scenario.kind === "condition" ? "bg-crimson" : "bg-steel")}>
              {scenario.patient.slice(0, 2).toUpperCase()}
            </span>
            <div className="min-w-0">
              <p className="text-lg leading-tight font-extrabold text-ink">{scenario.patient}</p>
              <p className="text-xs text-muted-foreground">
                {p ? `${p.age} y · ${p.sex} · BMI ${p.bmi ?? "–"} · ${p.patientId}` : "Loading…"}
              </p>
            </div>
            <span
              className={cn(
                "ms-auto shrink-0 rounded-full px-2.5 py-1 text-[11px] font-bold",
                scenario.kind === "condition" ? "bg-crimson/10 text-crimson" : "bg-zinc-100 text-ink",
              )}
            >
              {scenario.label}
            </span>
          </div>
          <p className="mt-3 text-xs leading-5 text-muted-foreground">{scenario.summary}</p>
        </div>
        {[
          ["Average BP", s?.avgSys != null ? `${Math.round(s.avgSys)}/${Math.round(s.avgDia ?? 0)}` : "–", "mm Hg"],
          ["Night dip", s?.dipPercent != null ? `${s.dipPercent} %` : "–", s?.dipPercent != null && s.dipPercent < 10 ? "non-dipper" : "normal"],
          ["Alerts", String(events.length), `${critical} critical`],
          ["Validation", v ? (v.valid ? "Valid" : "Mismatch") : "–", v ? `${Math.round(v.recall * 100)} % recall · ${v.falsePositive} false` : ""],
        ].map(([k, val, sub], i) => (
          <div key={k} className="bg-white p-4">
            <p className="text-xs font-bold text-muted-foreground">{k}</p>
            <p className={cn("bm-figure mt-1 text-2xl font-extrabold", i === 2 && critical ? "text-crimson" : i === 3 && v && !v.valid ? "text-crimson" : "text-ink")}>{val}</p>
            <p className="text-xs text-muted-foreground">{sub}</p>
          </div>
        ))}
      </section>

      {/* controls */}
      <section className="flex flex-wrap items-center gap-2 rounded-xl bg-ink p-2.5 text-white shadow-depth-3">
        <button type="button" onClick={start} disabled={running || !records.length} className={cn(btn, "bg-crimson text-white hover:bg-[#a80000]")}>
          {running ? <Loader2 className="size-4 animate-spin" /> : <Play className="size-4 fill-current" />}
          {running ? "Running…" : run ? "Run again" : "Run simulation"}
        </button>
        <button
          type="button"
          onClick={() => {
            if (index >= records.length) setIndex(0)
            setPlaying((x) => !x)
          }}
          disabled={!records.length}
          className={cn(btn, "bg-white/10 hover:bg-white/20")}
          aria-label={playing ? "Pause replay" : "Play replay"}
        >
          {playing ? <Pause className="size-4" /> : <RotateCcw className="size-4" />}
          {playing ? "Pause" : index >= records.length ? "Replay" : "Resume"}
        </button>
        <div className="flex rounded-lg bg-white/10 p-0.5" role="radiogroup" aria-label="Replay speed">
          {SPEEDS.map((sp, i) => (
            <button
              key={sp.label}
              type="button"
              role="radio"
              aria-checked={speed === i}
              onClick={() => setSpeed(i)}
              className={cn("h-9 rounded-md px-3 text-sm font-bold", speed === i ? "bg-white text-ink" : "text-white/80 hover:text-white")}
            >
              {sp.label}
            </button>
          ))}
        </div>
        <button type="button" onClick={() => (setPlaying(false), setIndex(records.length))} disabled={index >= records.length} className={cn(btn, "bg-white/10 hover:bg-white/20")}>
          <SkipForward className="size-4" /> End
        </button>
        <input
          type="range"
          min={0}
          max={records.length}
          value={index}
          onChange={(e) => (setPlaying(false), setIndex(Number(e.target.value)))}
          className="mx-2 h-2 min-w-40 flex-1"
          aria-label="Replay position"
        />
        <span className="bm-figure w-28 text-end text-sm font-bold text-white/90">
          {current ? `${current.dayName.slice(0, 3)} ${current.time}` : "—"}
        </span>
      </section>

      {loadError && (
        <p className="flex items-center gap-2 rounded-lg bg-crimson/10 px-3 py-2 text-sm font-semibold text-crimson">
          <CircleAlert className="size-4" /> {loadError}
        </p>
      )}

      <div className="grid gap-5 xl:grid-cols-[1fr_320px]">
        <div className="min-w-0 space-y-5">
          <section className="rounded-xl bg-white p-4 shadow-depth-3 sm:p-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-base font-extrabold text-ink">Blood pressure, every 15 minutes</h2>
                <div className="mt-1 flex flex-wrap items-center gap-4 text-xs text-muted-foreground">
                  <span className="inline-flex items-center gap-1.5">
                    <span className="h-[3px] w-4 rounded" style={{ background: CRIMSON }} /> Systolic
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="h-[3px] w-4 rounded" style={{ background: STEEL }} /> Diastolic
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="size-2.5 rounded-full" style={{ background: CRIMSON }} /> Critical
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="size-2 rounded-full" style={{ background: INK }} /> Warning
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="h-3 w-4 rounded-sm bg-zinc-200" /> Night
                  </span>
                </div>
              </div>
              <div className="flex flex-wrap gap-1" role="tablist" aria-label="Day">
                {["all", ...days].map((d) => (
                  <button
                    key={d}
                    type="button"
                    role="tab"
                    aria-selected={day === d}
                    onClick={() => setDay(d)}
                    className={cn(
                      "h-8 rounded-md px-2.5 text-xs font-bold transition",
                      day === d ? "bg-crimson text-white" : "bg-zinc-100 text-ink hover:bg-zinc-200",
                    )}
                  >
                    {d === "all" ? "Week" : records.find((r) => r.date === d)?.dayName.slice(0, 3) ?? d}
                  </button>
                ))}
              </div>
            </div>
            <div className="mt-3">
              {records.length ? (
                <BloodPressureChart points={shownPoints} domain={domain} nights={nights} />
              ) : (
                <div className="grid h-[22rem] place-items-center text-sm text-muted-foreground">
                  <Loader2 className="size-5 animate-spin" />
                </div>
              )}
            </div>
          </section>

          <div className="grid gap-4 md:grid-cols-3">
            <MiniVital points={shownPoints} domain={domain} dataKey="hr" label="Heart rate" unit="bpm" color={INK} y={[35, 145]} limits={[{ v: 120, tone: CRIMSON }, { v: 50, tone: STEEL }]} />
            <MiniVital points={shownPoints} domain={domain} dataKey="spo2" label="Oxygen saturation" unit="%" color={CRIMSON} y={[82, 100]} limits={[{ v: 90, tone: CRIMSON }]} />
            <MiniVital points={shownPoints} domain={domain} dataKey="temp" label="Temperature" unit="°C" color={STEEL} y={[35.8, 39]} limits={[{ v: 38, tone: CRIMSON }]} />
          </div>

          {/* validation */}
          {v && (
            <section className="rounded-xl bg-white p-4 shadow-depth-2 sm:p-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="text-base font-extrabold text-ink">Alert engine validation</h2>
                <span className={cn("inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold", v.valid ? "bg-emerald-50 text-emerald-800" : "bg-crimson/10 text-crimson")}>
                  {v.valid ? <CheckCircle2 className="size-3.5" /> : <CircleAlert className="size-3.5" />}
                  {v.valid ? "Valid simulation" : "Mismatch"}
                </span>
              </div>
              <p className="mt-1 text-sm text-muted-foreground">
                {events.length || v.expectedEvents
                  ? `${v.truePositive} of ${v.truePositive + v.falseNegative} expected alerts detected, ${v.falsePositive} false alarm(s), severity agreement ${Math.round(v.levelAgreement * 100)} %.`
                  : "The file expects no alert and the engine raised none: a clean healthy control."}
              </p>
              {v.byCode.length > 0 && (
                <div className="mt-3 overflow-x-auto">
                  <table className="w-full min-w-[34rem] text-sm">
                    <thead>
                      <tr className="border-b-2 border-ink text-start text-[11px] text-muted-foreground uppercase">
                        <th className="py-2 text-start font-bold">Alert</th>
                        <th className="py-2 text-start font-bold">Rule</th>
                        <th className="py-2 text-end font-bold">Expected</th>
                        <th className="py-2 text-end font-bold">Detected</th>
                        <th className="py-2 text-end font-bold">Matched</th>
                      </tr>
                    </thead>
                    <tbody>
                      {v.byCode.map((c) => {
                        const info = ALERT_INFO[c.code]
                        const ok = c.matched === c.expected && c.matched === c.detected
                        return (
                          <tr key={c.code} className="border-b border-zinc-100">
                            <td className={cn("py-2 font-bold", info.level === "CRITICAL" ? "text-crimson" : "text-ink")}>{info.label}</td>
                            <td className="py-2 text-xs text-muted-foreground">{info.rule}</td>
                            <td className="bm-figure py-2 text-end">{c.expected}</td>
                            <td className="bm-figure py-2 text-end">{c.detected}</td>
                            <td className="py-2 text-end">
                              <span className={cn("bm-figure inline-flex items-center gap-1 font-bold", ok ? "text-emerald-700" : "text-crimson")}>
                                {ok && <CheckCircle2 className="size-3.5" />}
                                {c.matched}
                              </span>
                            </td>
                          </tr>
                        )
                      })}
                    </tbody>
                  </table>
                </div>
              )}
              {s && (
                <div className="mt-4">
                  <p className="text-xs font-bold text-muted-foreground">Time in blood-pressure category</p>
                  <div className="mt-2 flex h-3 overflow-hidden rounded-full bg-zinc-100">
                    {s.categoryShare.map((c) =>
                      c.share ? <span key={c.name} title={`${c.name} ${Math.round(c.share * 100)} %`} style={{ width: `${c.share * 100}%`, background: CATEGORY_STYLE[c.name as Category].hex }} /> : null,
                    )}
                  </div>
                  <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
                    {s.categoryShare.map((c) => (
                      <span key={c.name} className="inline-flex items-center gap-1.5">
                        <span className="size-2 rounded-full" style={{ background: CATEGORY_STYLE[c.name as Category].hex }} />
                        {c.name} <span className="bm-figure font-bold text-ink">{Math.round(c.share * 100)} %</span>
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </section>
          )}
        </div>

        {/* right rail */}
        <aside className="space-y-5">
          <section className="overflow-hidden rounded-xl bg-ink text-white shadow-depth-3">
            <div className="flex items-center justify-between px-4 pt-4 text-sm font-bold">
              <span>{current ? `${current.dayName} ${current.date.slice(8)}` : "—"}</span>
              <span className="bm-figure">{current?.time ?? "—"}</span>
            </div>
            <p className={cn("bm-figure px-4 pt-2 text-4xl font-black", currentEvent?.level === "CRITICAL" ? "text-[#ff8a8a]" : "text-white")}>
              {current?.sys != null ? `${current.sys}/${current.dia}` : current ? "No data" : "—"}
            </p>
            <p className="px-4 text-xs text-white/65">mm Hg · {current?.bpCategory || "–"}</p>
            <dl className="mt-3 grid grid-cols-3 border-t border-white/10 text-center">
              {[
                ["HR", current?.hr ?? "–", "bpm"],
                ["SpO₂", current?.spo2 ?? "–", "%"],
                ["Temp", current?.temp ?? "–", "°C"],
              ].map(([k, val, u]) => (
                <div key={String(k)} className="border-e border-white/10 px-2 py-2.5 last:border-e-0">
                  <dt className="text-[10px] font-bold text-white/60 uppercase">{k}</dt>
                  <dd className="bm-figure text-lg font-extrabold">
                    {val} <span className="font-sans text-[10px] font-medium text-white/60">{u}</span>
                  </dd>
                </div>
              ))}
            </dl>
            <p className="border-t border-white/10 px-4 py-2.5 text-xs text-white/75">
              {current ? `${current.activity} · ${current.posture}${current.symptoms !== "None" ? ` · ${current.symptoms}` : ""}` : "Press Run simulation to start."}
            </p>
            {currentEvent && <p className="bg-crimson px-4 py-2 text-xs font-bold">{currentEvent.message}</p>}
          </section>

          <section className="rounded-xl bg-white shadow-depth-2">
            <div className="flex items-center justify-between border-b px-4 py-3">
              <h2 className="text-sm font-extrabold text-ink">Alerts</h2>
              <span className="bm-figure text-xs font-bold text-muted-foreground">
                {seenEvents.length} / {events.length}
              </span>
            </div>
            <ol ref={feedRef} className="max-h-[26rem] divide-y overflow-y-auto">
              {[...seenEvents].reverse().map((e) => (
                <li key={e.recordId}>
                  <button type="button" onClick={() => jumpTo(e)} className="flex w-full gap-3 px-4 py-2.5 text-start transition hover:bg-zinc-50">
                    <span className={cn("mt-1 size-2.5 shrink-0 rounded-full", e.level === "CRITICAL" ? "bg-crimson" : "bg-ink")} />
                    <span className="min-w-0 flex-1">
                      <span className="flex items-center justify-between gap-2">
                        <span className={cn("text-[10px] font-black tracking-wide uppercase", e.level === "CRITICAL" ? "text-crimson" : "text-ink")}>{e.level.toLowerCase()}</span>
                        <span className="bm-figure text-[11px] text-muted-foreground">
                          {e.date.slice(5)} {e.time}
                        </span>
                      </span>
                      <span className="block text-sm leading-snug font-semibold text-ink">{e.message}</span>
                      <span className="block truncate text-xs text-muted-foreground">{e.scenario}</span>
                    </span>
                  </button>
                </li>
              ))}
              {!seenEvents.length && (
                <li className="px-4 py-10 text-center text-sm text-muted-foreground">
                  {events.length ? "No alert yet at this point of the replay." : "No alerts — every reading stayed inside the limits."}
                </li>
              )}
            </ol>
          </section>

          <section className="space-y-2 rounded-xl bg-white p-4 shadow-depth-2">
            <h2 className="text-sm font-extrabold text-ink">Results</h2>
            <button type="button" onClick={pdf} disabled={!result || pdfBusy} className={cn(btn, "w-full justify-center bg-ink text-white hover:bg-black")}>
              {pdfBusy ? <Loader2 className="size-4 animate-spin" /> : <FileText className="size-4" />} Open PDF report
            </button>
            <button type="button" onClick={emailDigest} disabled={!result || sending || !events.length} className={cn(ghost, "w-full justify-center")}>
              {sending ? <Loader2 className="size-4 animate-spin" /> : <Mail className="size-4" />} Email alert digest
            </button>
            <button type="button" onClick={toDashboard} disabled={!records.length} className={cn(ghost, "w-full justify-center")}>
              <LayoutDashboard className="size-4" /> Show in dashboard
            </button>
            <div className="flex items-start gap-2 rounded-lg bg-zinc-50 p-3 text-xs text-muted-foreground">
              <Database className="mt-0.5 size-3.5 shrink-0 text-ink" />
              {run ? (
                run.stored.mode === "parse" ? (
                  <span>
                    Stored on Parse: run <span className="font-mono text-ink">{run.stored.runId}</span>, {run.stored.vitalsUploaded ? `${run.stored.vitalsUploaded} vital signs uploaded` : `${run.stored.vitalsReused} vital signs already stored`}, {run.stored.alertsStored} alert(s).
                  </span>
                ) : (
                  <span>Evaluated in this browser{run.stored.error ? ` — ${run.stored.error}` : ""}.</span>
                )
              ) : (
                <span>Not stored yet. Run the simulation to save the patient, vital signs, result and alerts{backendInfo.live ? " on Parse" : ""}.</span>
              )}
            </div>
            <p className="text-[11px] leading-4 text-muted-foreground">
              Emails follow your <Link href="/dashboard/alerts" className="font-semibold text-ink underline underline-offset-2">alert settings</Link>; runs send automatically when
              “include test data” is on.
            </p>
          </section>

          {(serverRuns.length > 0 || history.length > 0) && (
            <section className="rounded-xl bg-white shadow-depth-2">
              <h2 className="border-b px-4 py-3 text-sm font-extrabold text-ink">Recent runs</h2>
              <ul className="max-h-64 divide-y overflow-y-auto text-xs">
                {(serverRuns.length
                  ? serverRuns.map((r) => ({ key: r.objectId, who: r.patientName, at: r.createdAt, alerts: r.alerts, critical: r.critical, valid: r.valid, where: "Parse", delivery: r.delivery }))
                  : history.map((h) => ({ key: h.at, who: h.patient, at: h.at, alerts: h.alerts, critical: h.critical, valid: h.valid, where: h.mode === "parse" ? "Parse" : "Local", delivery: h.delivery }))
                ).map((r) => (
                  <li key={r.key} className="flex items-center gap-3 px-4 py-2">
                    <span className={cn("size-2 shrink-0 rounded-full", r.valid ? "bg-emerald-600" : "bg-crimson")} />
                    <span className="min-w-0 flex-1">
                      <span className="block font-bold text-ink">{r.who}</span>
                      <span className="block text-muted-foreground">
                        {r.at.slice(0, 16).replace("T", " ")} · {r.where}
                        {r.delivery && r.delivery !== "pending" ? ` · email ${r.delivery}` : ""}
                      </span>
                    </span>
                    <span className="bm-figure text-end font-bold text-ink">
                      {r.alerts}
                      <span className="block text-[10px] font-medium text-crimson">{r.critical} crit.</span>
                    </span>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </aside>
      </div>
    </div>
  )
}
