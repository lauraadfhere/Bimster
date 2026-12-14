import { avg, evening, morning } from "./analytics"
import { byTime, category, type Category, type Reading } from "./types"

/* One-page doctor report over the 7 days ending on the latest reading. */

export interface Avg {
  sys: number
  dia: number
  pulse: number | null
  n: number
}

export interface DayRow {
  date: string
  morning: Reading[]
  evening: Reading[]
  other: Reading[]
}

export interface MissedSlot {
  date: string
  slot: "morning" | "evening"
}

export interface DoctorReport {
  from: string
  to: string
  readings: Reading[]
  week: Avg | null
  weekCategory: Category | null
  previous: Avg | null
  morning: Avg | null
  evening: Avg | null
  highest: Reading | null
  lowest: Reading | null
  days: DayRow[]
  missed: MissedSlot[]
  expected: number
  taken: number
  categories: Record<Category, number>
}

const iso = (d: Date) => d.toISOString().slice(0, 10)
const shift = (date: string, days: number) => iso(new Date(Date.parse(date + "T00:00:00Z") + days * 864e5))

function average(list: Reading[]): Avg | null {
  if (!list.length) return null
  const pulses = list.map((r) => r.pulse).filter((p): p is number => p != null)
  return {
    sys: Math.round(avg(list.map((r) => r.sys))!),
    dia: Math.round(avg(list.map((r) => r.dia))!),
    pulse: pulses.length ? Math.round(avg(pulses)!) : null,
    n: list.length,
  }
}

export function doctorReport(all: Reading[]): DoctorReport | null {
  const sorted = [...all].sort(byTime)
  if (!sorted.length) return null
  const to = sorted.at(-1)!.date
  const from = shift(to, -6)
  const inWeek = sorted.filter((r) => r.date >= from && r.date <= to)
  const before = sorted.filter((r) => r.date >= shift(from, -7) && r.date < from)

  const dates = Array.from({ length: 7 }, (_, i) => shift(from, i))
  const firstDay = sorted[0].date
  const days: DayRow[] = dates.map((date) => {
    const list = inWeek.filter((r) => r.date === date)
    return {
      date,
      morning: morning(list),
      evening: evening(list),
      other: list.filter((r) => !(r.time && r.time < "12:00") && !(r.time >= "17:00")),
    }
  })
  /* only count days on or after monitoring started as missed */
  const missed: MissedSlot[] = days
    .filter((d) => d.date >= firstDay)
    .flatMap((d) => [
      ...(d.morning.length ? [] : [{ date: d.date, slot: "morning" as const }]),
      ...(d.evening.length ? [] : [{ date: d.date, slot: "evening" as const }]),
    ])
  const expected = days.filter((d) => d.date >= firstDay).length * 2

  const bySys = [...inWeek].sort((a, b) => a.sys - b.sys || a.dia - b.dia)
  const week = average(inWeek)
  const categories = { Low: 0, Normal: 0, Elevated: 0, "Stage 1": 0, "Stage 2": 0, Severe: 0 } as Record<Category, number>
  inWeek.forEach((r) => categories[r.cat]++)

  return {
    from,
    to,
    readings: inWeek,
    week,
    weekCategory: week ? category(week.sys, week.dia) : null,
    previous: average(before),
    morning: average(morning(inWeek)),
    evening: average(evening(inWeek)),
    highest: bySys.at(-1) ?? null,
    lowest: bySys[0] ?? null,
    days,
    missed,
    expected,
    taken: expected - missed.length,
    categories,
  }
}
