import { CATEGORIES, category, type Category, type Reading } from "./types"

export const avg = (a: number[]) => (a.length ? a.reduce((x, y) => x + y, 0) / a.length : null)
export const fmt = (x: number | null) => (x == null ? "–" : String(Math.round(x)))
export const pair = (a: Reading[]) => (a.length ? fmt(avg(a.map((r) => r.sys))) + "/" + fmt(avg(a.map((r) => r.dia))) : "–")
export const morning = (list: Reading[]) => list.filter((r) => r.time && r.time < "12:00")
export const evening = (list: Reading[]) => list.filter((r) => r.time >= "17:00")

export interface Day {
  date: string
  n: number
  sys: number
  dia: number
}

export function daily(list: Reading[]): Day[] {
  const m = new Map<string, Reading[]>()
  list.forEach((r) => {
    if (!m.has(r.date)) m.set(r.date, [])
    m.get(r.date)!.push(r)
  })
  return [...m].map(([date, a]) => ({ date, n: a.length, sys: avg(a.map((r) => r.sys))!, dia: avg(a.map((r) => r.dia))! }))
}

export function categoryCounts(list: Reading[]) {
  return CATEGORIES.map((c) => {
    const k = list.filter((r) => r.cat === c).length
    return { name: c, value: k, share: list.length ? k / list.length : 0 }
  })
}

export function averageCategory(list: Reading[]): Category | null {
  if (!list.length) return null
  return category(Math.round(avg(list.map((r) => r.sys))!), Math.round(avg(list.map((r) => r.dia))!))
}

export function systolicChange(list: Reading[]) {
  const n = list.length
  const half = n >> 1
  return n > 3 ? Math.round(avg(list.slice(-half).map((r) => r.sys))! - avg(list.slice(0, half).map((r) => r.sys))!) : null
}

export function insights(list: Reading[]): string[] {
  if (!list.length) return ["No readings yet."]
  if (new Set(list.map((r) => r.person)).size > 1) return ["These readings belong to several people. Pick one person to see findings."]
  const out: string[] = []
  const n = list.length
  const high = list.filter((r) => r.sys >= 130 || r.dia >= 80).length
  out.push(`${high} of ${n} readings (${Math.round((high / n) * 100)}%) are at or above 130 systolic or 80 diastolic.`)
  const last = Date.parse(list.at(-1)!.date)
  const span = (a: number, b: number) =>
    list.filter((r) => {
      const k = (last - Date.parse(r.date)) / 864e5
      return k >= a && k < b
    })
  const now = span(0, 7)
  const before = span(7, 14)
  out.push(
    now.length && before.length
      ? `Last 7 days average ${pair(now)}; the 7 days before averaged ${pair(before)}.`
      : `Average over the latest 7 days: ${pair(now)}. Two weeks of readings are needed to compare weeks.`,
  )
  const am = morning(list)
  const pm = evening(list)
  if (am.length && pm.length) {
    const d = Math.round(avg(am.map((r) => r.sys))! - avg(pm.map((r) => r.sys))!)
    out.push(d ? `Morning systolic is ${Math.abs(d)} mm Hg ${d > 0 ? "higher" : "lower"} than evening on average.` : "Morning and evening systolic averages are the same.")
  }
  const top = list.reduce((a, r) => (r.sys > a.sys ? r : a))
  out.push(`Highest systolic: ${top.sys}/${top.dia} on ${top.date}${top.time ? " at " + top.time : ""}.`)
  const days = daily(list).length
  if (days < 7) out.push(`Only ${days} day(s) of data, so treat any trend with caution.`)
  return out
}
