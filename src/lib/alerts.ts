"use client"

import { backend } from "@/lib/backend"
import { isTest, type Reading } from "@/lib/bp/types"

export type Threshold = "stage2" | "severe" | "custom"

export interface AlertTopics {
  bp: boolean
  triggers: boolean
  device: boolean
}

export type AlertKind = "bp" | "trigger" | "device" | "test" | "simulation"

export interface AlertSettings {
  enabled: boolean
  topics: AlertTopics
  recipients: string[]
  threshold: Threshold
  sys: number
  dia: number
  includeTest: boolean
  cooldownMin: number
}

export interface AlertLogEntry {
  at: string
  reading: string
  to: string[]
  status: "sent" | "preview" | "failed" | "skipped"
  detail: string
}

export const DEFAULT_ALERTS: AlertSettings = {
  enabled: false,
  topics: { bp: true, triggers: true, device: true },
  recipients: [],
  threshold: "stage2",
  sys: 160,
  dia: 100,
  includeTest: false,
  cooldownMin: 60,
}

const SETTINGS_KEY = "bimster-alerts"
const LOG_KEY = "bimster-alert-log"
export const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/
export const MAX_RECIPIENTS = 3

const read = <T,>(k: string, fallback: T): T => {
  try {
    const raw = localStorage.getItem(k)
    if (!raw) return fallback
    const v = JSON.parse(raw)
    return Array.isArray(fallback) ? v : { ...fallback, ...v, ...("topics" in (fallback as object) ? { topics: { ...(fallback as AlertSettings).topics, ...v.topics } } : {}) }
  } catch {
    return fallback
  }
}

export const loadAlerts = () => read(SETTINGS_KEY, DEFAULT_ALERTS)
export const saveAlerts = (s: AlertSettings) => localStorage.setItem(SETTINGS_KEY, JSON.stringify(s))
export const loadLog = (): AlertLogEntry[] => {
  try {
    return JSON.parse(localStorage.getItem(LOG_KEY) || "[]")
  } catch {
    return []
  }
}
const pushLog = (e: AlertLogEntry) => localStorage.setItem(LOG_KEY, JSON.stringify([e, ...loadLog()].slice(0, 50)))

export function thresholdLabel(s: AlertSettings) {
  return s.threshold === "severe" ? "above 180 / 120 (Severe)" : s.threshold === "stage2" ? "140 / 90 or more (Stage 2)" : `${s.sys} / ${s.dia} or more`
}

export function isHigh(r: Pick<Reading, "sys" | "dia">, s: AlertSettings) {
  if (s.threshold === "severe") return r.sys > 180 || r.dia > 120
  if (s.threshold === "stage2") return r.sys >= 140 || r.dia >= 90
  return r.sys >= s.sys || r.dia >= s.dia
}

const active = (s: AlertSettings) => s.enabled && s.recipients.length > 0

export function shouldAlert(r: Reading, s: AlertSettings) {
  return active(s) && s.topics.bp && (s.includeTest || !isTest(r)) && isHigh(r, s)
}

/* everything worth emailing about one new device reading: high pressure and/or fired trigger rules */
export function alertFor(r: Reading, s: AlertSettings, fired: { name: string; action: string }[]): { kind: AlertKind; details: string[] } | null {
  if (!active(s) || (!s.includeTest && isTest(r))) return null
  const high = s.topics.bp && isHigh(r, s)
  const rules = s.topics.triggers ? fired : []
  if (!high && !rules.length) return null
  return { kind: high ? "bp" : "trigger", details: rules.map((f) => `Trigger · ${f.name}: ${f.action}`) }
}

export const wantsDeviceAlerts = (s: AlertSettings) => active(s) && s.topics.device

const describe = (r: Pick<Reading, "date" | "time" | "sys" | "dia">) => `${r.sys}/${r.dia} · ${r.date} ${r.time}`

export interface SendResult {
  status: "sent" | "preview" | "failed"
  subject?: string
  text?: string
  error?: string
}

export async function sendAlert(
  r: Reading | null,
  s: AlertSettings,
  opts: { test?: boolean; kind?: AlertKind; details?: string[]; message?: string; patient?: string } = {},
): Promise<SendResult> {
  const kind: AlertKind = opts.test ? "test" : (opts.kind ?? "bp")
  const label = r ? describe(r) : opts.message || "Device message"
  const last = loadLog().find((e) => e.status === "sent")
  if (!opts.test && kind !== "simulation" && last && Date.now() - Date.parse(last.at) < s.cooldownMin * 6e4) {
    pushLog({ at: new Date().toISOString(), reading: label, to: s.recipients, status: "skipped", detail: `Within the ${s.cooldownMin}-minute cooldown.` })
    return { status: "failed", error: "cooldown" }
  }
  let res: SendResult
  try {
    const token = await backend.auth.sessionToken().catch(() => null)
    const response = await fetch("/api/alerts", {
      method: "POST",
      headers: { "Content-Type": "application/json", ...(token ? { "X-Parse-Session-Token": token } : {}) },
      body: JSON.stringify({
        to: s.recipients,
        test: !!opts.test,
        kind,
        details: opts.details ?? [],
        message: opts.message,
        patient: opts.patient,
        threshold: kind === "simulation" ? "" : thresholdLabel(s),
        reading: r && { date: r.date, time: r.time, person: r.person, sys: r.sys, dia: r.dia, pulse: r.pulse, cat: r.cat, note: r.note },
      }),
    })
    const json = await response.json().catch(() => ({}))
    res = response.ok ? json : { status: "failed", error: json.error || `HTTP ${response.status}` }
  } catch (e) {
    res = { status: "failed", error: (e as Error).message }
  }
  pushLog({
    at: new Date().toISOString(),
    reading: `${kind === "device" ? "Device · " : kind === "trigger" ? "Trigger · " : kind === "simulation" ? `Simulation · ${opts.patient ?? ""} · ` : ""}${label}${opts.test ? " (test)" : ""}`,
    to: s.recipients,
    status: res.status,
    detail: res.status === "sent" ? res.subject || "Sent" : res.status === "preview" ? "No email provider configured — preview only." : res.error || "Failed",
  })
  return res
}
