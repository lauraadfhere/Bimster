"use client"

import { byTime, isTest, type Reading } from "@/lib/bp/types"
import { avg } from "@/lib/bp/analytics"
import { backend } from "@/lib/backend"

/* ------------------------------ medications ------------------------------ */

export type ChangeKind = "Started" | "Dose changed" | "Switched" | "Stopped"
export const CHANGE_KINDS: ChangeKind[] = ["Started", "Dose changed", "Switched", "Stopped"]

export interface Medication {
  id: string
  person: string
  date: string
  name: string
  dose: string
  change: ChangeKind
  note: string
}

export interface Window {
  sys: number
  dia: number
  n: number
}

const MEDS_KEY = "bimster-medications"
const CARE_KEY = "bimster-caregivers"
const MISSED_SENT_KEY = "bimster-missed-sent"

const readJson = <T,>(k: string, fallback: T): T => {
  try {
    const raw = localStorage.getItem(k)
    return raw ? (JSON.parse(raw) as T) : fallback
  } catch {
    return fallback
  }
}

export const loadMeds = () => readJson<Medication[]>(MEDS_KEY, []).sort((a, b) => a.date.localeCompare(b.date))
export const saveMeds = (list: Medication[]) => localStorage.setItem(MEDS_KEY, JSON.stringify(list))

const shift = (date: string, days: number) => new Date(Date.parse(date + "T00:00:00Z") + days * 864e5).toISOString().slice(0, 10)

function windowAvg(list: Reading[]): Window | null {
  if (!list.length) return null
  return { sys: Math.round(avg(list.map((r) => r.sys))!), dia: Math.round(avg(list.map((r) => r.dia))!), n: list.length }
}

/* average of the `days` before the change day against the `days` from the day after it */
export function beforeAfter(readings: Reading[], med: Medication, days = 7) {
  const mine = readings.filter((r) => !med.person || r.person === med.person)
  const before = windowAvg(mine.filter((r) => r.date >= shift(med.date, -days) && r.date < med.date))
  const after = windowAvg(mine.filter((r) => r.date > med.date && r.date <= shift(med.date, days)))
  return { before, after, delta: before && after ? { sys: after.sys - before.sys, dia: after.dia - before.dia } : null }
}

/* ------------------------------- caregivers ------------------------------ */

export interface Caregiver {
  id: string
  name: string
  email: string
  relation: string
  /* ISO time the patient granted permission; null = not allowed, nothing is sent */
  consentAt: string | null
  notifyHigh: boolean
  notifyMissed: boolean
}

export const loadCaregivers = () => readJson<Caregiver[]>(CARE_KEY, [])
export const saveCaregivers = (list: Caregiver[]) => localStorage.setItem(CARE_KEY, JSON.stringify(list))

export const VERY_HIGH = (r: Pick<Reading, "sys" | "dia">) => r.sys > 180 || r.dia > 120

/* ------------------------------ missed slots ----------------------------- */

export interface Slot {
  date: string
  slot: "morning" | "evening"
}

const localDate = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`

/* closed slots (morning closes at 12:00, evening at 23:00) in the last 2 days with no reading,
 * only while monitoring is active (a real reading in the last 14 days) */
export function missedSlots(readings: Reading[], now: Date): Slot[] {
  const real = readings.filter((r) => !isTest(r)).sort(byTime)
  const today = localDate(now)
  if (!real.length || real.at(-1)!.date < shift(today, -14)) return []
  const first = real[0].date
  const out: Slot[] = []
  for (const date of [shift(today, -1), today]) {
    if (date < first) continue
    const list = real.filter((r) => r.date === date)
    const closed = (slot: Slot["slot"]) => date < today || now.getHours() >= (slot === "morning" ? 12 : 23)
    if (closed("morning") && !list.some((r) => r.time && r.time < "12:00")) out.push({ date, slot: "morning" })
    if (closed("evening") && !list.some((r) => r.time >= "17:00")) out.push({ date, slot: "evening" })
  }
  return out
}

/* ------------------------------ caregiver mail --------------------------- */

async function post(body: object) {
  const token = await backend.auth.sessionToken().catch(() => null)
  const res = await fetch("/api/alerts", {
    method: "POST",
    headers: { "Content-Type": "application/json", ...(token ? { "X-Parse-Session-Token": token } : {}) },
    body: JSON.stringify(body),
  })
  return res.json().catch(() => ({ status: "failed" }))
}

const allowed = (filter: (c: Caregiver) => boolean) =>
  loadCaregivers()
    .filter((c) => c.consentAt && filter(c))
    .map((c) => c.email)
    .slice(0, 3)

export async function notifyCaregiversHigh(r: Reading, patient: string) {
  const to = allowed((c) => c.notifyHigh)
  if (!to.length || isTest(r) || !VERY_HIGH(r)) return null
  return post({ to, kind: "caregiver", patient, reading: { date: r.date, time: r.time, person: r.person, sys: r.sys, dia: r.dia, pulse: r.pulse, cat: r.cat, note: r.note } })
}

/* each missed slot is mailed once */
export async function notifyCaregiversMissed(slots: Slot[], patient: string) {
  const to = allowed((c) => c.notifyMissed)
  const sent = new Set(readJson<string[]>(MISSED_SENT_KEY, []))
  const fresh = slots.filter((s) => !sent.has(`${s.date}:${s.slot}`))
  if (!to.length || !fresh.length) return null
  const res = await post({ to, kind: "missed", patient, message: fresh.map((s) => `${s.slot} reading on ${s.date}`).join(", ") })
  if (res.status === "sent" || res.status === "preview") {
    fresh.forEach((s) => sent.add(`${s.date}:${s.slot}`))
    localStorage.setItem(MISSED_SENT_KEY, JSON.stringify([...sent].slice(-60)))
  }
  return res
}
