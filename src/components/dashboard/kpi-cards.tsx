"use client"

import { useReadings } from "@/components/providers/readings-provider"
import { averageCategory, avg, daily, evening, fmt, morning, pair, systolicChange } from "@/lib/bp/analytics"
import { CATEGORY_STYLE } from "@/lib/bp/types"
import { cn } from "@/lib/utils"

export function KpiCards() {
  const { shown, hydrated } = useReadings()
  if (!hydrated) return <KpiSkeleton />
  const list = shown
  const n = list.length
  const pulses = list.map((r) => r.pulse).filter((p): p is number => p != null)
  const change = systolicChange(list)
  const names = new Set(list.map((r) => r.person)).size
  const avgCat = averageCategory(list)

  const cards: { label: string; value: string; sub: string; accent?: string }[] = [
    {
      label: "Average, mm Hg",
      value: pair(list),
      sub: names > 1 ? "Mixes several people — pick one" : avgCat ? `Category of the average: ${avgCat}` : "",
      accent: avgCat && names === 1 ? CATEGORY_STYLE[avgCat].hex : undefined,
    },
    { label: "Readings", value: String(n), sub: `${daily(list).length} day(s)` },
    { label: "Average pulse", value: fmt(avg(pulses)), sub: "beats per minute" },
    { label: "Morning / evening", value: `${pair(morning(list))} · ${pair(evening(list))}`, sub: "Before 12:00 · from 17:00" },
    {
      label: "Systolic change",
      value: change == null ? "–" : (change > 0 ? "+" : "") + change,
      sub: "Later half minus earlier half",
    },
  ]

  return (
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
      {cards.map((c) => (
        <div key={c.label} className="rounded-xl bg-white p-4 shadow-depth-2 transition hover:-translate-y-0.5 hover:shadow-depth-3">
          <p className="text-xs font-semibold text-muted-foreground">{c.label}</p>
          <p className="tabular mt-1.5 text-3xl font-extrabold tracking-tight" style={c.accent ? { color: c.accent } : undefined}>
            {c.value}
          </p>
          <p className={cn("mt-1 text-xs leading-5 text-muted-foreground")}>{c.sub}</p>
        </div>
      ))}
    </div>
  )
}

function KpiSkeleton() {
  return (
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
      {Array.from({ length: 5 }).map((_, i) => (
        <div key={i} className="h-28 animate-pulse rounded-xl border bg-white" />
      ))}
    </div>
  )
}
