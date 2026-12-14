import { byTime, category, type Reading } from "./types"

/* PressureEngine: declarative rules evaluated over a reading history.
 * The same rule set can run in the browser (live) or in a Parse Cloud afterSave trigger. */

export type Level = "urgent" | "warning" | "info"

export interface Rule {
  id: string
  name: string
  when: string
  action: string
  level: Level
  /* true when the rule fires for this reading, given everything recorded before it */
  test(r: Reading, history: Reading[]): boolean
}

export interface Firing {
  rule: Rule
  reading: Reading
}

const sameDay = (a: Reading, b: Reading) => a.date === b.date && a.person === b.person
const dayGap = (a: string, b: string) => Math.round((Date.parse(b) - Date.parse(a)) / 864e5)

export const RULES: Rule[] = [
  {
    id: "severe",
    name: "Severe reading",
    when: "Systolic above 180 or diastolic above 120",
    action: "Ask the person to rest 5 minutes and measure again; alert the clinician if it stays high.",
    level: "urgent",
    test: (r) => r.sys > 180 || r.dia > 120,
  },
  {
    id: "stage2-streak",
    name: "Stage 2 streak",
    when: "Three readings in a row at 140/90 or more",
    action: "Notify the clinician to review the treatment plan.",
    level: "warning",
    test: (r, h) => {
      const mine = [...h.filter((x) => x.person === r.person), r].slice(-3)
      return mine.length === 3 && mine.every((x) => x.sys >= 140 || x.dia >= 90)
    },
  },
  {
    id: "low",
    name: "Low pressure",
    when: "Systolic below 90 or diastolic below 60",
    action: "Check for dizziness or fainting; re-measure seated.",
    level: "warning",
    test: (r) => r.sys < 90 || r.dia < 60,
  },
  {
    id: "evening-rise",
    name: "Evening rise",
    when: "Evening systolic 8 mm Hg or more above the same day’s morning",
    action: "Flag for the clinician; suggest a calm 5-minute rest before evening readings.",
    level: "info",
    test: (r, h) => {
      if (!(r.time >= "17:00")) return false
      const am = h.find((x) => sameDay(x, r) && x.time && x.time < "12:00")
      return !!am && r.sys - am.sys >= 8
    },
  },
  {
    id: "gap",
    name: "Missed days",
    when: "More than 1 day without a reading",
    action: "Send a reminder to measure morning and evening.",
    level: "info",
    test: (r, h) => {
      const prev = h.filter((x) => x.person === r.person).at(-1)
      return !!prev && dayGap(prev.date, r.date) > 1
    },
  },
  {
    id: "pulse",
    name: "Pulse out of range",
    when: "Pulse below 50 or above 100 beats per minute",
    action: "Note it with the reading; mention it at the next visit.",
    level: "info",
    test: (r) => r.pulse != null && (r.pulse < 50 || r.pulse > 100),
  },
]

export function run(list: Reading[], enabled: Set<string> = new Set(RULES.map((r) => r.id))): Firing[] {
  const sorted = [...list].sort(byTime)
  const out: Firing[] = []
  sorted.forEach((r, i) => {
    const history = sorted.slice(0, i)
    for (const rule of RULES) if (enabled.has(rule.id) && rule.test(r, history)) out.push({ rule, reading: r })
  })
  return out
}

/* evaluate a single hypothetical reading appended to a history */
export function probe(history: Reading[], sys: number, dia: number, pulse: number | null, date: string, time: string): Firing[] {
  const r: Reading = { date, time, person: history.at(-1)?.person ?? "", sys, dia, pulse, note: "", source: "probe", cat: category(sys, dia) }
  const sorted = [...history].sort(byTime)
  return RULES.filter((rule) => rule.test(r, sorted)).map((rule) => ({ rule, reading: r }))
}
