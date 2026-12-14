/* Simulation runs.
 *
 * POST { scenario, force? }  parses the scenario file on the server, runs the alert engine, validates it against the
 *                            file's expected alerts and stores patient, vital signs, run and alerts on Parse.
 * PATCH { runId, delivery }  records how the alert digest went out (sent / preview / failed).
 * GET                        lists the scenarios and the latest stored runs.
 *
 * Only the bundled scenario files can be run, so callers cannot write arbitrary data with the master key.
 * Without Parse credentials the run is still evaluated and returned with stored.mode = "local". */

import { readFile } from "node:fs/promises"
import { join } from "node:path"
import { SCENARIOS, scenarioById } from "@/lib/sim/scenarios"
import { parseVitals, simulate, type VitalRecord } from "@/lib/sim/vitals"
import { batch, parseDate, parseServerReady, pointer, query, rest, verifySession, type Acl, type Json } from "@/lib/server/parse-rest"

const WINDOW_MS = 10 * 60 * 1000
const MAX_RUNS = 12
const runs = new Map<string, number[]>()

const fail = (status: number, error: string) => Response.json({ error }, { status })

const aclFor = (ownerId?: string): Acl => ({ "role:clinician": { read: true }, ...(ownerId ? { [ownerId]: { read: true } } : {}) })

const vitalBody = (r: VitalRecord, scenario: string, acl: Acl): Json => ({
  patientId: r.patientId,
  patientName: r.patientName,
  recordId: r.recordId,
  takenAt: parseDate(r.at),
  sys: r.sys,
  dia: r.dia,
  map: r.map,
  pulsePressure: r.pp,
  hr: r.hr,
  spo2: r.spo2,
  rr: r.rr,
  temp: r.temp,
  activity: r.activity,
  posture: r.posture,
  sleep: r.sleep,
  stress: r.stress,
  steps: r.steps,
  salt: r.salt,
  medication: r.medication,
  symptoms: r.symptoms,
  bpCategory: r.bpCategory,
  alertLevel: r.alertLevel,
  expectedAlerts: r.expected,
  period: r.period,
  testScenario: r.scenario,
  notes: r.notes,
  scenario,
  source: "simulation",
  ACL: acl,
})

async function storeVitals(records: VitalRecord[], scenario: string, acl: Acl, force: boolean) {
  const patientId = records[0].patientId
  const { count = 0 } = await query("VitalSign", { where: { patientId }, limit: 0, count: true })
  if (count === records.length && !force) return { uploaded: 0, reused: count }
  for (;;) {
    const { results } = await query("VitalSign", { where: { patientId }, limit: 1000, keys: "objectId" })
    if (!results.length) break
    await batch(results.map((o) => ({ method: "DELETE" as const, className: "VitalSign", objectId: String(o.objectId) })))
  }
  await batch(records.map((r) => ({ method: "POST" as const, className: "VitalSign", body: vitalBody(r, scenario, acl) })))
  return { uploaded: records.length, reused: 0 }
}

async function upsertPatient(body: Json) {
  const { results } = await query("SimPatient", { where: { patientId: body.patientId }, limit: 1 })
  if (results[0]) {
    await rest("PUT", `/classes/SimPatient/${results[0].objectId}`, body)
    return String(results[0].objectId)
  }
  return String((await rest<{ objectId: string }>("POST", "/classes/SimPatient", body)).objectId)
}

export async function GET() {
  if (!parseServerReady) return Response.json({ scenarios: SCENARIOS, runs: [], mode: "local" })
  try {
    const { results } = await query("SimulationRun", {
      order: "-createdAt",
      limit: 12,
      keys: "scenario,patientName,records,alerts,critical,warnings,valid,precision,recall,delivery,createdAt",
    })
    return Response.json({ scenarios: SCENARIOS, runs: results, mode: "parse" })
  } catch (e) {
    return Response.json({ scenarios: SCENARIOS, runs: [], mode: "parse", error: (e as Error).message })
  }
}

export async function POST(request: Request) {
  let body: { scenario?: unknown; force?: unknown }
  try {
    body = await request.json()
  } catch {
    return fail(400, "Invalid JSON")
  }
  const scenario = scenarioById(body.scenario)
  if (!scenario) return fail(400, `Unknown scenario. Use one of: ${SCENARIOS.map((s) => s.id).join(", ")}.`)

  const user = await verifySession(request.headers.get("x-parse-session-token"))
  const key = user?.id ?? request.headers.get("x-forwarded-for")?.split(",")[0].trim() ?? "anonymous"
  const now = Date.now()
  const recent = (runs.get(key) ?? []).filter((t) => now - t < WINDOW_MS)
  if (recent.length >= MAX_RUNS) return fail(429, "Too many simulation runs. Wait a few minutes and try again.")
  runs.set(key, [...recent, now])

  let records: VitalRecord[]
  try {
    records = parseVitals(await readFile(join(process.cwd(), "public", "simulations", scenario.file), "utf8"))
  } catch (e) {
    return fail(500, `Could not read ${scenario.file}: ${(e as Error).message}`)
  }
  const result = simulate(records)
  const startedAt = new Date().toISOString()

  if (!parseServerReady) return Response.json({ scenario: scenario.id, result, stored: { mode: "local" } })

  try {
    const acl = aclFor(user?.id)
    const { profile, summary, events, validation } = result
    const patientObjectId = await upsertPatient({ ...profile, scenario: scenario.id, kind: scenario.kind, ACL: acl })
    const vitals = await storeVitals(records, scenario.id, acl, body.force === true)
    const critical = events.filter((e) => e.level === "CRITICAL").length
    const run = await rest<{ objectId: string }>("POST", "/classes/SimulationRun", {
      scenario: scenario.id,
      patient: pointer("SimPatient", patientObjectId),
      patientId: profile.patientId,
      patientName: profile.name,
      records: summary.records,
      measured: summary.measured,
      alerts: events.length,
      critical,
      warnings: events.length - critical,
      valid: validation.valid,
      precision: validation.precision,
      recall: validation.recall,
      levelAgreement: validation.levelAgreement,
      summary,
      validation,
      startedAt: parseDate(startedAt),
      durationMs: Date.now() - now,
      delivery: "pending",
      ...(user ? { owner: pointer("_User", user.id) } : {}),
      ACL: acl,
    })
    await batch(
      events.map((e) => ({
        method: "POST" as const,
        className: "PatientAlert",
        body: {
          run: pointer("SimulationRun", run.objectId),
          patientId: profile.patientId,
          patientName: profile.name,
          recordId: e.recordId,
          takenAt: parseDate(e.at),
          codes: e.codes,
          level: e.level,
          message: e.message,
          sys: e.sys,
          dia: e.dia,
          hr: e.hr,
          spo2: e.spo2,
          temp: e.temp,
          testScenario: e.scenario,
          symptoms: e.symptoms,
          status: "open",
          ACL: acl,
        },
      })),
    )
    return Response.json({
      scenario: scenario.id,
      result,
      stored: { mode: "parse", runId: run.objectId, patientObjectId, vitalsUploaded: vitals.uploaded, vitalsReused: vitals.reused, alertsStored: events.length },
    })
  } catch (e) {
    return Response.json({ scenario: scenario.id, result, stored: { mode: "local", error: (e as Error).message } })
  }
}

export async function PATCH(request: Request) {
  let body: { runId?: unknown; delivery?: unknown }
  try {
    body = await request.json()
  } catch {
    return fail(400, "Invalid JSON")
  }
  const runId = String(body.runId ?? "")
  const delivery = String(body.delivery ?? "")
  if (!/^[A-Za-z0-9]{6,20}$/.test(runId) || !["sent", "preview", "failed", "skipped"].includes(delivery)) return fail(400, "Give a runId and a delivery status.")
  if (!parseServerReady) return Response.json({ ok: false, mode: "local" })
  try {
    await rest("PUT", `/classes/SimulationRun/${runId}`, { delivery, deliveredAt: parseDate(new Date().toISOString()) })
    return Response.json({ ok: true })
  } catch (e) {
    return fail(502, (e as Error).message)
  }
}
