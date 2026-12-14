"use client"

import { useEffect, useId, useMemo, useState } from "react"
import { ChevronLeft, ChevronRight } from "lucide-react"
import { useReadings } from "@/components/providers/readings-provider"
import { SCENARIOS, scenarioById } from "@/lib/sim/scenarios"
import { loadRecords } from "@/lib/sim/client"
import { bpBand, type VitalRecord } from "@/lib/sim/vitals"

type Source = "readings" | (typeof SCENARIOS)[number]["id"]

interface Col {
  top: string
  label: string
  sys: number | null
  dia: number | null
  pulse: number | null
  spo2?: number | null
  temp?: number | null
  rr?: number | null
}

const INK = "#111111"
const MINOR = "#e4e4e4"
const MAJOR = "#bdbdbd"
const LO = 40
const HI = 220
const LEFT = 68
const HEAD = 34
const ROW = 18
const PLOT = 270
const FOOT = 20

const BAND_SHORT: Record<string, string> = { Low: "L", Normal: "N", Elevated: "E", "Stage 1": "1", "Stage 2": "2", Severe: "S" }

const fmt = (v: number | null | undefined, digits = 0) => (v == null ? "" : v.toFixed(digits))
const avg = (xs: number[]) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : null)

const RANK = { NONE: 0, WARNING: 1, CRITICAL: 2 } as const

/* one column per hour: the most severe reading of that hour, so 15-minute events stay on the record */
function simColumns(records: VitalRecord[], day: number): Col[] {
  const hours = new Map<string, VitalRecord>()
  for (const r of records) {
    if (r.day !== day) continue
    const h = r.time.slice(0, 2)
    const kept = hours.get(h)
    if (!kept || RANK[r.alertLevel] > RANK[kept.alertLevel]) hours.set(h, r)
  }
  return [...hours.values()].map((r) => ({
    top: r.time.endsWith(":00") ? "" : r.time.slice(2),
    label: r.time.slice(0, 2),
    sys: r.sys,
    dia: r.dia,
    pulse: r.hr,
    spo2: r.spo2,
    temp: r.temp,
    rr: r.rr,
  }))
}

function peakDay(records: VitalRecord[]) {
  let best = records[0]
  for (const r of records) if ((r.sys ?? 0) > (best?.sys ?? 0)) best = r
  return best?.day ?? 1
}

export function VitalsRecord() {
  const { data } = useReadings()
  const uid = useId().replace(/:/g, "")
  const [source, setSource] = useState<Source>("readings")
  const [sims, setSims] = useState<Record<string, VitalRecord[]>>({})
  const [day, setDay] = useState(1)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (source === "readings" || sims[source]) return
    const scenario = scenarioById(source)
    if (!scenario) return
    let live = true
    loadRecords(scenario)
      .then((records) => {
        if (!live) return
        setSims((s) => ({ ...s, [source]: records }))
        setDay(peakDay(records))
        setError(null)
      })
      .catch((e: Error) => live && setError(e.message))
    return () => {
      live = false
    }
  }, [source, sims])

  const simRecords = source === "readings" ? null : sims[source]
  const days = simRecords ? Math.max(...simRecords.map((r) => r.day)) : 0
  const vitalsRows = source !== "readings"

  const cols = useMemo<Col[]>(() => {
    if (simRecords) return simColumns(simRecords, day)
    if (source !== "readings") return []
    const sorted = [...data].sort((a, b) => `${a.date} ${a.time}`.localeCompare(`${b.date} ${b.time}`)).slice(-16)
    return sorted.map((r, i) => ({
      top: i === 0 || sorted[i - 1].date !== r.date ? r.date.slice(5) : "",
      label: r.time.slice(0, 5),
      sys: r.sys,
      dia: r.dia,
      pulse: r.pulse,
    }))
  }, [data, simRecords, source, day])

  const scenario = source === "readings" ? null : scenarioById(source)
  const sample = simRecords?.find((r) => r.day === day)
  const period = scenario
    ? `Day ${day} of ${days}${sample ? ` · ${sample.dayName} ${sample.date}` : ""} · most severe reading each hour`
    : cols.length
      ? `Last ${cols.length} reading(s)`
      : "No readings yet"

  const bp = cols.filter((c): c is Col & { sys: number; dia: number } => c.sys != null && c.dia != null)
  const sysAvg = avg(bp.map((c) => c.sys))
  const diaAvg = avg(bp.map((c) => c.dia))
  const pulseAvg = avg(cols.flatMap((c) => (c.pulse == null ? [] : [c.pulse])))
  const high = bp.filter((c) => c.sys >= 130 || c.dia >= 80).length
  const crisis = bp.filter((c) => c.sys > 180 || c.dia > 120).length
  const peak = bp.reduce<(typeof bp)[number] | null>((m, c) => (!m || c.sys > m.sys ? c : m), null)
  const low = bp.reduce<(typeof bp)[number] | null>((m, c) => (!m || c.sys < m.sys ? c : m), null)
  const overall = sysAvg != null && diaAvg != null ? bpBand(Math.round(sysAvg), Math.round(diaAvg)) : null

  const colW = cols.length > 18 ? 34 : 46
  const rows = vitalsRows ? ["SpO₂ %", "Temp °C", "Resp /min"] : []
  const plotTop = HEAD + rows.length * ROW
  const W = LEFT + Math.max(cols.length, 1) * colW + 8
  const H = plotTop + PLOT + FOOT
  const y = (v: number) => plotTop + ((HI - Math.min(HI, Math.max(LO, v))) / (HI - LO)) * PLOT
  const cx = (i: number) => LEFT + i * colW + colW / 2

  return (
    <section aria-labelledby="record-title" className="rounded-xl bg-white shadow-depth-1 ring-1 ring-zinc-200">
      <div className="flex flex-col gap-3 border-b border-ink px-4 py-4 sm:flex-row sm:items-end sm:justify-between sm:px-5">
        <div className="min-w-0">
          <h2 id="record-title" className="text-lg font-extrabold text-ink">
            Blood pressure record
          </h2>
          <p className="mt-0.5 text-sm text-muted-foreground">
            {scenario ? `${scenario.patient} · ${scenario.label}` : "Your readings"} · {period}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <label className="sr-only" htmlFor={`${uid}-src`}>
            Patient
          </label>
          <select
            id={`${uid}-src`}
            value={source}
            onChange={(e) => setSource(e.target.value as Source)}
            className="h-10 min-w-0 border border-zinc-300 bg-white px-3 text-base font-semibold text-ink sm:h-9 sm:text-sm"
          >
            <option value="readings">Your readings</option>
            {SCENARIOS.map((s) => (
              <option key={s.id} value={s.id}>
                {s.patient} · {s.label}
              </option>
            ))}
          </select>
          {scenario && days > 0 && (
            <div className="flex items-center">
              <button
                type="button"
                aria-label="Previous day"
                disabled={day <= 1}
                onClick={() => setDay((d) => d - 1)}
                className="grid size-10 place-items-center border border-zinc-300 text-ink transition hover:bg-zinc-100 disabled:opacity-35 sm:size-9"
              >
                <ChevronLeft className="size-4 rtl:rotate-180" />
              </button>
              <span className="bm-figure w-14 text-center text-sm font-bold text-ink">
                {day}/{days}
              </span>
              <button
                type="button"
                aria-label="Next day"
                disabled={day >= days}
                onClick={() => setDay((d) => d + 1)}
                className="grid size-10 place-items-center border border-zinc-300 text-ink transition hover:bg-zinc-100 disabled:opacity-35 sm:size-9"
              >
                <ChevronRight className="size-4 rtl:rotate-180" />
              </button>
            </div>
          )}
        </div>
      </div>

      <div className="grid lg:grid-cols-[1fr_15rem]">
        <div className="min-w-0 overflow-x-auto px-2 py-3 sm:px-3" dir="ltr">
          {error ? (
            <p className="p-6 text-sm text-ink">Could not load the file: {error}</p>
          ) : cols.length === 0 ? (
            <p className="p-6 text-sm text-muted-foreground">{source === "readings" ? "Take or import a reading to start the record." : "Loading…"}</p>
          ) : (
            <svg viewBox={`0 0 ${W} ${H}`} width="100%" style={{ minWidth: W }} role="img" aria-label={`Blood pressure record, ${period}`} className="block font-sans text-ink">
              <defs>
                <pattern id={`${uid}-hatch`} width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
                  <line x1="0" y1="0" x2="0" y2="5" stroke={INK} strokeWidth="0.8" strokeOpacity="0.28" />
                </pattern>
              </defs>

              {/* minor grid every 10 mmHg, major every 20 */}
              {Array.from({ length: (HI - LO) / 10 + 1 }, (_, k) => LO + k * 10).map((v) => (
                <line key={v} x1={LEFT} x2={W - 8} y1={y(v)} y2={y(v)} stroke={v % 20 === 0 ? MAJOR : MINOR} strokeWidth={v % 20 === 0 ? 0.9 : 0.6} />
              ))}
              {cols.map((_, i) => (
                <line key={i} x1={LEFT + i * colW} x2={LEFT + i * colW} y1={0} y2={H - FOOT} stroke={MINOR} strokeWidth="0.6" />
              ))}
              {cols.map((_, i) => (
                <line key={`h${i}`} x1={cx(i)} x2={cx(i)} y1={plotTop} y2={plotTop + PLOT} stroke={MINOR} strokeWidth="0.4" strokeDasharray="1 3" />
              ))}

              {/* crisis columns */}
              {cols.map((c, i) =>
                c.sys != null && c.dia != null && (c.sys > 180 || c.dia > 120) ? (
                  <rect key={`c${i}`} x={LEFT + i * colW} y={plotTop} width={colW} height={PLOT} fill={`url(#${uid}-hatch)`} />
                ) : null,
              )}

              {/* frame and row rules */}
              <rect x={0.5} y={0.5} width={W - 9} height={H - 1} fill="none" stroke={INK} strokeWidth="1" />
              <line x1={0} x2={W - 8} y1={HEAD} y2={HEAD} stroke={INK} strokeWidth="1" />
              {rows.map((_, r) => (
                <line key={r} x1={0} x2={W - 8} y1={HEAD + (r + 1) * ROW} y2={HEAD + (r + 1) * ROW} stroke={r === rows.length - 1 ? INK : MAJOR} strokeWidth={r === rows.length - 1 ? 1 : 0.7} />
              ))}
              <line x1={0} x2={W - 8} y1={plotTop + PLOT} y2={plotTop + PLOT} stroke={INK} strokeWidth="1" />
              <line x1={LEFT} x2={LEFT} y1={0} y2={H} stroke={INK} strokeWidth="1" />

              {/* time header */}
              <text x={8} y={HEAD / 2 + 4} fontSize="10" fontWeight="700" letterSpacing="0.06em">
                TIME
              </text>
              {cols.map((c, i) => (
                <g key={`t${i}`} fontSize="10" textAnchor="middle" fill={INK}>
                  {c.top && (
                    <text x={cx(i)} y={13} fontWeight="700">
                      {c.top}
                    </text>
                  )}
                  <text x={cx(i)} y={c.top || vitalsRows ? 27 : 22} className="tabular">
                    {c.label}
                  </text>
                </g>
              ))}

              {/* vitals rows */}
              {rows.map((name, r) => (
                <g key={name}>
                  <text x={8} y={HEAD + r * ROW + 12.5} fontSize="9.5" fontWeight="600">
                    {name}
                  </text>
                  {cols.map((c, i) => {
                    const v = r === 0 ? fmt(c.spo2) : r === 1 ? fmt(c.temp, 1) : fmt(c.rr)
                    const flag = (r === 0 && c.spo2 != null && c.spo2 < 90) || (r === 1 && c.temp != null && c.temp >= 38)
                    return (
                      <text key={i} x={cx(i)} y={HEAD + r * ROW + 12.5} fontSize={colW < 40 ? 8.5 : 9.5} textAnchor="middle" fontWeight={flag ? 800 : 400} textDecoration={flag ? "underline" : undefined} className="tabular">
                        {v}
                      </text>
                    )
                  })}
                </g>
              ))}

              {/* axis */}
              {Array.from({ length: (HI - LO) / 20 + 1 }, (_, k) => LO + k * 20).map((v) => (
                <text key={v} x={LEFT - 6} y={y(v) + 3.5} fontSize="9.5" textAnchor="end" className="tabular">
                  {v}
                </text>
              ))}
              <text x={8} y={plotTop + 14} fontSize="9" fontWeight="700" letterSpacing="0.04em">
                mmHg
              </text>
              <text x={8} y={plotTop + 26} fontSize="9" fill="#555">
                bpm
              </text>

              {/* thresholds */}
              {[
                { v: 180, label: "180 crisis" },
                { v: 140, label: "140" },
                { v: 90, label: "90" },
              ].map((t) => (
                <g key={t.v}>
                  <line x1={LEFT} x2={W - 8} y1={y(t.v)} y2={y(t.v)} stroke={INK} strokeWidth="0.8" strokeDasharray="5 3" strokeOpacity="0.7" />
                  <text x={W - 12} y={y(t.v) - 3} fontSize="8.5" textAnchor="end" fill="#444">
                    {t.label}
                  </text>
                </g>
              ))}

              {/* readings: ∨ systolic, ∧ diastolic, dot pulse */}
              {cols.map((c, i) => {
                const x = cx(i)
                return (
                  <g key={`m${i}`} stroke={INK} fill="none" strokeLinecap="round" strokeLinejoin="round">
                    {c.sys != null && c.dia != null && <line x1={x} x2={x} y1={y(c.sys)} y2={y(c.dia)} strokeWidth="0.7" strokeOpacity="0.45" />}
                    {c.sys != null && <path d={`M${x - 4.5} ${y(c.sys) - 7}L${x} ${y(c.sys)}L${x + 4.5} ${y(c.sys) - 7}`} strokeWidth="1.8" />}
                    {c.dia != null && <path d={`M${x - 4.5} ${y(c.dia) + 7}L${x} ${y(c.dia)}L${x + 4.5} ${y(c.dia) + 7}`} strokeWidth="1.8" />}
                    {c.pulse != null && <circle cx={x} cy={y(c.pulse)} r="2.4" fill={INK} stroke="none" />}
                  </g>
                )
              })}

              {/* category row */}
              <text x={8} y={H - 6} fontSize="9.5" fontWeight="700">
                Class
              </text>
              {cols.map((c, i) =>
                c.sys != null && c.dia != null ? (
                  <text key={`b${i}`} x={cx(i)} y={H - 6} fontSize="9.5" textAnchor="middle" fontWeight={c.sys >= 140 || c.dia >= 90 ? 800 : 400}>
                    {BAND_SHORT[bpBand(c.sys, c.dia)]}
                  </text>
                ) : (
                  <text key={`b${i}`} x={cx(i)} y={H - 6} fontSize="9.5" textAnchor="middle" fill="#777">
                    –
                  </text>
                ),
              )}
            </svg>
          )}
        </div>

        <aside className="border-t border-zinc-200 px-4 py-4 sm:px-5 lg:border-t-0 lg:border-s">
          <dl className="grid grid-cols-2 gap-x-4 gap-y-3 text-sm lg:grid-cols-1">
            <div>
              <dt className="text-muted-foreground">Average</dt>
              <dd className="bm-figure text-xl font-extrabold text-ink">
                {sysAvg != null && diaAvg != null ? `${Math.round(sysAvg)}/${Math.round(diaAvg)}` : "–"}
                <span className="ms-1 text-xs font-semibold text-muted-foreground">mmHg</span>
              </dd>
            </div>
            <div>
              <dt className="text-muted-foreground">Classification</dt>
              <dd className="text-[15px] leading-7 font-extrabold text-ink">{overall ?? "–"}</dd>
            </div>
            <div>
              <dt className="text-muted-foreground">Highest · lowest</dt>
              <dd className="bm-figure font-bold text-ink">
                {peak ? `${peak.sys}/${peak.dia}` : "–"} · {low ? `${low.sys}/${low.dia}` : "–"}
              </dd>
            </div>
            <div>
              <dt className="text-muted-foreground">Pulse average</dt>
              <dd className="bm-figure font-bold text-ink">{pulseAvg != null ? `${Math.round(pulseAvg)} bpm` : "–"}</dd>
            </div>
            <div>
              <dt className="text-muted-foreground">At or above 130/80</dt>
              <dd className="bm-figure font-bold text-ink">
                {high} of {bp.length}
                {bp.length > 0 && <span className="ms-1 font-semibold text-muted-foreground">({Math.round((high / bp.length) * 100)}%)</span>}
              </dd>
            </div>
            <div>
              <dt className="text-muted-foreground">Above 180/120</dt>
              <dd className={`bm-figure text-ink ${crisis ? "font-black underline underline-offset-4" : "font-bold"}`}>{crisis}</dd>
            </div>
          </dl>

          <ul className="mt-5 space-y-1.5 border-t border-zinc-200 pt-4 text-[13px] text-ink">
            <li className="flex items-center gap-2">
              <svg viewBox="0 0 12 10" className="size-3" aria-hidden>
                <path d="M1.5 1.5L6 8.5L10.5 1.5" fill="none" stroke={INK} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
              Systolic
            </li>
            <li className="flex items-center gap-2">
              <svg viewBox="0 0 12 10" className="size-3" aria-hidden>
                <path d="M1.5 8.5L6 1.5L10.5 8.5" fill="none" stroke={INK} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
              Diastolic
            </li>
            <li className="flex items-center gap-2">
              <span className="mx-[3px] size-1.5 rounded-full bg-ink" aria-hidden />
              Pulse, bpm on the same scale
            </li>
            <li className="flex items-center gap-2">
              <span className="size-3 border border-zinc-400 bg-[repeating-linear-gradient(45deg,#11111144_0_1px,transparent_1px_4px)]" aria-hidden />
              Hypertensive crisis
            </li>
            <li className="pt-1 text-muted-foreground">Class: N normal, E elevated, 1 and 2 stages, S severe, L low.</li>
          </ul>
        </aside>
      </div>
    </section>
  )
}
