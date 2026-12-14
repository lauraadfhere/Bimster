"use client"

import { useId } from "react"
import { Area, CartesianGrid, ComposedChart, Legend, Line, LineChart, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts"
import type { Reading } from "@/lib/bp/types"
import { AXIS_TEXT, CRIMSON, GRID, INK, STEEL, TOOLTIP_STYLE } from "@/lib/palette"

export const SYS_COLOR = CRIMSON
export const DIA_COLOR = STEEL
export const PULSE_COLOR = INK

/* per-reading view: pressure on the left axis, pulse on the right, like a load-test timeline */
export function OverviewChart({ list }: { list: Reading[] }) {
  const id = useId().replace(/:/g, "")
  const data = list.map((r) => ({
    at: `${r.date.slice(5)} ${r.time}`,
    systolic: r.sys,
    diastolic: r.dia,
    pulse: r.pulse,
  }))
  if (!data.length) return <p className="py-24 text-center text-sm text-muted-foreground">No readings for this filter.</p>
  const dense = data.length > 120
  return (
    <div className="relative h-[24rem]">
      <span className="absolute -top-1 start-0 text-[10px] font-bold tracking-wide uppercase" style={{ color: AXIS_TEXT }}>mm Hg</span>
      <span className="absolute -top-1 end-0 text-[10px] font-bold tracking-wide uppercase" style={{ color: PULSE_COLOR }}>bpm</span>
      <ResponsiveContainer width="100%" height="100%">
        <ComposedChart data={data} margin={{ top: 24, right: 4, bottom: 0, left: 0 }}>
          <defs>
            <linearGradient id={`${id}-sys`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={CRIMSON} stopOpacity={0.34} />
              <stop offset="100%" stopColor={CRIMSON} stopOpacity={0.02} />
            </linearGradient>
            <linearGradient id={`${id}-dia`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={STEEL} stopOpacity={0.3} />
              <stop offset="100%" stopColor={STEEL} stopOpacity={0.03} />
            </linearGradient>
            <filter id={`${id}-depth`} x="-5%" y="-20%" width="110%" height="160%">
              <feDropShadow dx="0" dy="3" stdDeviation="2.5" floodColor={CRIMSON} floodOpacity="0.35" />
            </filter>
          </defs>
          <CartesianGrid vertical={false} stroke={GRID} />
          <XAxis dataKey="at" tick={{ fontSize: 11, fill: AXIS_TEXT }} tickLine={false} axisLine={{ stroke: "#d4d4d4" }} minTickGap={36} />
          <YAxis yAxisId="bp" domain={[40, "dataMax + 10"]} tick={{ fontSize: 11, fill: AXIS_TEXT }} tickLine={false} axisLine={false} width={40} />
          <YAxis yAxisId="pulse" orientation="right" domain={[40, 140]} tick={{ fontSize: 11, fill: PULSE_COLOR }} tickLine={false} axisLine={false} width={34} />
          <ReferenceLine yAxisId="bp" y={130} stroke={CRIMSON} strokeOpacity={0.45} strokeDasharray="4 4" label={{ value: "130", position: "insideTopLeft", fontSize: 10, fill: CRIMSON }} />
          <ReferenceLine yAxisId="bp" y={80} stroke={STEEL} strokeOpacity={0.7} strokeDasharray="4 4" label={{ value: "80", position: "insideTopLeft", fontSize: 10, fill: AXIS_TEXT }} />
          <Tooltip
            contentStyle={TOOLTIP_STYLE}
            labelStyle={{ color: "#fff", fontWeight: 700, marginBottom: 4 }}
            itemStyle={{ color: "#fff", padding: 0 }}
            cursor={{ stroke: CRIMSON, strokeOpacity: 0.35, strokeWidth: 1 }}
            formatter={(v, name) => [name === "Pulse" ? `${v} bpm` : `${v} mm Hg`, name]}
          />
          <Legend verticalAlign="bottom" iconType="plainline" wrapperStyle={{ fontSize: 12, paddingTop: 8 }} />
          <Line yAxisId="pulse" name="Pulse" type="monotone" dataKey="pulse" stroke={PULSE_COLOR} strokeOpacity={0.7} strokeWidth={1.25} strokeDasharray="3 3" dot={false} connectNulls animationDuration={900} />
          <Area yAxisId="bp" name="Diastolic" type="monotone" dataKey="diastolic" stroke={DIA_COLOR} strokeWidth={2.25} fill={`url(#${id}-dia)`} dot={false} activeDot={{ r: 4, fill: DIA_COLOR, stroke: "#fff", strokeWidth: 2 }} animationDuration={900} />
          <Area
            yAxisId="bp"
            name="Systolic"
            type="monotone"
            dataKey="systolic"
            stroke={SYS_COLOR}
            strokeWidth={2.75}
            fill={`url(#${id}-sys)`}
            style={{ filter: `url(#${id}-depth)` }}
            dot={dense ? false : { r: 3, fill: SYS_COLOR, stroke: "#fff", strokeWidth: 1.5 }}
            activeDot={{ r: 5, fill: SYS_COLOR, stroke: "#fff", strokeWidth: 2 }}
            animationDuration={900}
          />
        </ComposedChart>
      </ResponsiveContainer>
    </div>
  )
}

export function Sparkline({ values }: { values: number[] }) {
  return (
    <div className="h-9">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={values.map((v, i) => ({ i, v }))} margin={{ top: 4, right: 0, bottom: 4, left: 0 }}>
          <YAxis hide domain={["dataMin - 4", "dataMax + 4"]} />
          <Line type="monotone" dataKey="v" stroke={SYS_COLOR} strokeWidth={2} dot={false} isAnimationActive={false} />
        </LineChart>
      </ResponsiveContainer>
    </div>
  )
}
