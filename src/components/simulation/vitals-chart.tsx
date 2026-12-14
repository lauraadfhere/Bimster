"use client"

import { useId } from "react"
import { Area, CartesianGrid, ComposedChart, Line, ReferenceArea, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts"
import type { AlertEvent, VitalRecord } from "@/lib/sim/vitals"
import { ALERT_INFO } from "@/lib/sim/vitals"
import { AXIS_TEXT, CRIMSON, GRID, INK, STEEL } from "@/lib/palette"

export interface Point {
  t: number
  rec: VitalRecord
  sys: number | null
  dia: number | null
  hr: number | null
  spo2: number | null
  temp: number | null
  crit: number | null
  warn: number | null
  codes: string
}

const DAY_MS = 864e5
const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"]

export function toPoints(records: VitalRecord[], events: AlertEvent[]): Point[] {
  const byId = new Map(events.map((e) => [e.recordId, e]))
  return records.map((r) => {
    const e = byId.get(r.recordId)
    const y = r.sys ?? 60
    return {
      t: Date.parse(r.at),
      rec: r,
      sys: r.sys,
      dia: r.dia,
      hr: r.hr,
      spo2: r.spo2,
      temp: r.temp,
      crit: e?.level === "CRITICAL" ? y : null,
      warn: e?.level === "WARNING" ? y : null,
      codes: e ? e.codes.map((c) => ALERT_INFO[c].label).join(", ") : "",
    }
  })
}

const clock = (t: number) => new Date(t).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" })
const dayLabel = (t: number) => `${DAYS[new Date(t).getDay()]} ${new Date(t).getDate()}`

function ticksFor([a, b]: [number, number]) {
  const span = b - a
  const step = span > 2 * DAY_MS ? DAY_MS : span > DAY_MS / 2 ? 3 * 36e5 : 36e5
  const out: number[] = []
  const first = Math.ceil(a / step) * step
  for (let t = first; t <= b; t += step) out.push(t)
  return { ticks: out, fmt: span > 2 * DAY_MS ? dayLabel : clock }
}

function Tip({ active, payload }: { active?: boolean; payload?: { payload: Point }[] }) {
  const p = active && payload?.[0]?.payload
  if (!p) return null
  const r = p.rec
  return (
    <div className="max-w-64 rounded-md bg-ink px-3 py-2 text-xs text-white shadow-[0_12px_28px_-10px_rgb(0_0_0/0.5)]">
      <p className="font-bold">
        {r.dayName} {r.date.slice(8)} · {r.time}
      </p>
      <p className="bm-figure mt-1 text-lg leading-none font-extrabold">{r.sys != null ? `${r.sys}/${r.dia}` : "No data"}</p>
      <p className="mt-1 text-white/75">
        {r.hr ?? "–"} bpm · SpO₂ {r.spo2 ?? "–"} % · {r.temp ?? "–"} °C
      </p>
      <p className="text-white/75">
        {r.activity} · {r.posture}
      </p>
      {p.codes && <p className="mt-1.5 rounded-sm bg-crimson px-1.5 py-0.5 font-bold">{p.codes}</p>}
    </div>
  )
}

const marker = (fill: string, r: number) =>
  function Marker(props: { cx?: number; cy?: number; value?: number | null; index?: number }) {
    if (props.value == null || props.cx == null || props.cy == null) return <g key={props.index} />
    return <circle key={props.index} cx={props.cx} cy={props.cy} r={r} fill={fill} stroke="#fff" strokeWidth={2} />
  }

export function BloodPressureChart({ points, domain, nights }: { points: Point[]; domain: [number, number]; nights: [number, number][] }) {
  const id = useId().replace(/:/g, "")
  const { ticks, fmt } = ticksFor(domain)
  return (
    <div className="h-[22rem]">
      <ResponsiveContainer width="100%" height="100%">
        <ComposedChart data={points} margin={{ top: 12, right: 8, bottom: 0, left: 0 }}>
          <defs>
            <linearGradient id={`${id}-s`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={CRIMSON} stopOpacity={0.38} />
              <stop offset="100%" stopColor={CRIMSON} stopOpacity={0.02} />
            </linearGradient>
            <linearGradient id={`${id}-d`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={STEEL} stopOpacity={0.32} />
              <stop offset="100%" stopColor={STEEL} stopOpacity={0.03} />
            </linearGradient>
            <filter id={`${id}-depth`} x="-5%" y="-20%" width="110%" height="160%">
              <feDropShadow dx="0" dy="3" stdDeviation="2.5" floodColor={CRIMSON} floodOpacity="0.4" />
            </filter>
          </defs>
          {nights.map(([a, b]) => (
            <ReferenceArea key={a} x1={Math.max(a, domain[0])} x2={Math.min(b, domain[1])} fill={INK} fillOpacity={0.045} stroke="none" ifOverflow="hidden" />
          ))}
          <CartesianGrid vertical={false} stroke={GRID} />
          <XAxis dataKey="t" type="number" domain={domain} ticks={ticks} tickFormatter={fmt} allowDataOverflow tick={{ fontSize: 11, fill: AXIS_TEXT }} tickLine={false} axisLine={{ stroke: "#d4d4d4" }} />
          <YAxis domain={[40, 200]} ticks={[40, 60, 80, 100, 120, 140, 160, 180, 200]} tick={{ fontSize: 11, fill: AXIS_TEXT }} tickLine={false} axisLine={false} width={36} />
          <ReferenceLine y={180} stroke={CRIMSON} strokeDasharray="5 4" label={{ value: "Crisis 180", position: "insideTopRight", fontSize: 10, fontWeight: 700, fill: CRIMSON }} />
          <ReferenceLine y={140} stroke={CRIMSON} strokeOpacity={0.35} strokeDasharray="2 4" />
          <ReferenceLine y={90} stroke={STEEL} strokeDasharray="5 4" label={{ value: "Low 90", position: "insideBottomRight", fontSize: 10, fontWeight: 700, fill: AXIS_TEXT }} />
          <Tooltip content={<Tip />} cursor={{ stroke: CRIMSON, strokeOpacity: 0.4 }} />
          <Area type="monotone" dataKey="dia" name="Diastolic" stroke={STEEL} strokeWidth={2} fill={`url(#${id}-d)`} dot={false} isAnimationActive={false} />
          <Area type="monotone" dataKey="sys" name="Systolic" stroke={CRIMSON} strokeWidth={2.5} fill={`url(#${id}-s)`} style={{ filter: `url(#${id}-depth)` }} dot={false} activeDot={{ r: 5, fill: CRIMSON, stroke: "#fff", strokeWidth: 2 }} isAnimationActive={false} />
          <Line dataKey="warn" stroke="none" dot={marker(INK, 4.5)} activeDot={false} isAnimationActive={false} legendType="none" />
          <Line dataKey="crit" stroke="none" dot={marker(CRIMSON, 5.5)} activeDot={false} isAnimationActive={false} legendType="none" />
        </ComposedChart>
      </ResponsiveContainer>
    </div>
  )
}

export function MiniVital({
  points,
  domain,
  dataKey,
  label,
  unit,
  color,
  y,
  limits,
}: {
  points: Point[]
  domain: [number, number]
  dataKey: "hr" | "spo2" | "temp"
  label: string
  unit: string
  color: string
  y: [number, number]
  limits: { v: number; tone: string }[]
}) {
  const id = useId().replace(/:/g, "")
  const last = [...points].reverse().find((p) => p[dataKey] != null)?.[dataKey]
  return (
    <div className="rounded-xl bg-white p-4 shadow-depth-2">
      <div className="flex items-baseline justify-between">
        <p className="text-xs font-bold text-muted-foreground">{label}</p>
        <p className="bm-figure text-xl font-extrabold" style={{ color }}>
          {last ?? "–"} <span className="font-sans text-xs font-medium text-muted-foreground">{unit}</span>
        </p>
      </div>
      <div className="mt-2 h-24">
        <ResponsiveContainer width="100%" height="100%">
          <ComposedChart data={points} margin={{ top: 4, right: 2, bottom: 0, left: 2 }}>
            <defs>
              <linearGradient id={`${id}-g`} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={color} stopOpacity={0.28} />
                <stop offset="100%" stopColor={color} stopOpacity={0.02} />
              </linearGradient>
            </defs>
            <XAxis dataKey="t" type="number" domain={domain} hide allowDataOverflow />
            <YAxis domain={y} hide allowDataOverflow />
            {limits.map((l) => (
              <ReferenceLine key={l.v} y={l.v} stroke={l.tone} strokeDasharray="4 3" strokeOpacity={0.8} />
            ))}
            <Tooltip content={<Tip />} cursor={{ stroke: color, strokeOpacity: 0.4 }} />
            <Area type="monotone" dataKey={dataKey} stroke={color} strokeWidth={1.75} fill={`url(#${id}-g)`} dot={false} isAnimationActive={false} connectNulls={false} />
          </ComposedChart>
        </ResponsiveContainer>
      </div>
    </div>
  )
}
