"use client"

import { backend } from "@/lib/backend"
import { sendAlert, type AlertSettings, type SendResult } from "@/lib/alerts"
import { category, type Reading } from "@/lib/bp/types"
import { scenarioById, type Scenario, type ScenarioId } from "./scenarios"
import { parseVitals, simulate, type AlertEvent, type SimulationResult, type VitalRecord } from "./vitals"

export interface StoredInfo {
  mode: "parse" | "local"
  runId?: string
  patientObjectId?: string
  vitalsUploaded?: number
  vitalsReused?: number
  alertsStored?: number
  error?: string
}

export interface RunResponse {
  scenario: ScenarioId
  result: SimulationResult
  stored: StoredInfo
}

export interface RunHistoryEntry {
  at: string
  scenario: ScenarioId
  patient: string
  alerts: number
  critical: number
  valid: boolean
  mode: StoredInfo["mode"]
  runId?: string
  delivery?: SendResult["status"] | "skipped"
}

const HISTORY_KEY = "bimster-sim-runs"

export async function loadRecords(s: Scenario): Promise<VitalRecord[]> {
  const res = await fetch(`/simulations/${s.file}`)
  if (!res.ok) throw new Error(`${s.file}: HTTP ${res.status}`)
  return parseVitals(await res.text())
}

/* the server parses, evaluates and stores on Parse; if the API is unreachable the same engine runs here */
export async function runSimulation(id: ScenarioId, force = false): Promise<RunResponse> {
  const token = await backend.auth.sessionToken().catch(() => null)
  try {
    const res = await fetch("/api/simulations", {
      method: "POST",
      headers: { "Content-Type": "application/json", ...(token ? { "X-Parse-Session-Token": token } : {}) },
      body: JSON.stringify({ scenario: id, force }),
    })
    const json = await res.json().catch(() => ({}))
    if (!res.ok) throw new Error(json.error || `HTTP ${res.status}`)
    return json as RunResponse
  } catch (e) {
    const s = scenarioById(id)!
    const result = simulate(await loadRecords(s))
    return { scenario: id, result, stored: { mode: "local", error: (e as Error).message } }
  }
}

export async function recordDelivery(runId: string | undefined, delivery: string) {
  if (!runId) return
  await fetch("/api/simulations", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ runId, delivery }) }).catch(() => {})
}

export function loadHistory(): RunHistoryEntry[] {
  try {
    return JSON.parse(localStorage.getItem(HISTORY_KEY) || "[]")
  } catch {
    return []
  }
}

export function pushHistory(e: RunHistoryEntry) {
  const next = [e, ...loadHistory()].slice(0, 20)
  localStorage.setItem(HISTORY_KEY, JSON.stringify(next))
  return next
}

export function patchHistory(at: string, patch: Partial<RunHistoryEntry>) {
  const next = loadHistory().map((h) => (h.at === at ? { ...h, ...patch } : h))
  localStorage.setItem(HISTORY_KEY, JSON.stringify(next))
  return next
}

/* simulation records become ordinary test readings, so every dashboard chart and export can show them */
export function toReadings(records: VitalRecord[]): Reading[] {
  return records.flatMap((r) => {
    if (r.sys == null || r.dia == null || r.sys <= r.dia) return []
    const note = [r.scenario && r.scenario !== "Baseline" && r.scenario !== "Healthy control" ? r.scenario : "", r.symptoms !== "None" ? r.symptoms : "", r.notes]
      .filter(Boolean)
      .join("; ")
    return [{ date: r.date, time: r.time, person: r.patientName, sys: r.sys, dia: r.dia, pulse: r.hr, note, source: "simulated", cat: category(r.sys, r.dia) }]
  })
}

const rank = (e: AlertEvent) => (e.level === "CRITICAL" ? 0 : 1)

export function digest(result: SimulationResult) {
  const { events, profile } = result
  const critical = events.filter((e) => e.level === "CRITICAL").length
  const ordered = [...events].sort((a, b) => rank(a) - rank(b) || a.at.localeCompare(b.at))
  const worst = ordered.find((e) => e.sys != null && e.dia != null && e.sys > e.dia)
  const details = ordered.slice(0, 8).map((e) => `${e.level === "CRITICAL" ? "Critical" : "Warning"} · ${e.date} ${e.time} · ${e.message}`)
  if (events.length > 8) details.push(`…and ${events.length - 8} more in the Bimster simulation view.`)
  return {
    patient: profile.name,
    message: `${events.length} alert(s), ${critical} critical`,
    details,
    worst,
  }
}

export async function sendDigest(result: SimulationResult, settings: AlertSettings): Promise<SendResult | null> {
  if (!result.events.length || !settings.recipients.length) return null
  const d = digest(result)
  const w = d.worst
  const reading: Reading | null = w
    ? { date: w.date, time: w.time, person: d.patient, sys: w.sys!, dia: w.dia!, pulse: w.hr, note: w.scenario, source: "simulated", cat: category(w.sys!, w.dia!) }
    : null
  return sendAlert(reading, settings, { kind: "simulation", patient: d.patient, message: d.message, details: d.details })
}
