/* Simulation vitals: parser, alert rules and validation for the 15-minute patient files in public/simulations.
 * No framework imports: the same code runs in the API route, in the browser and under plain Node. */

export type AlertLevel = "NONE" | "WARNING" | "CRITICAL"

export const ALERT_CODES = [
  "BP_CRISIS",
  "BP_LOW",
  "BP_RAPID_RISE",
  "BP_RAPID_DROP",
  "HR_HIGH",
  "HR_LOW",
  "SPO2_LOW",
  "FEVER",
  "MED_MISSED",
  "NO_DATA",
] as const
export type AlertCode = (typeof ALERT_CODES)[number]

export interface VitalRecord {
  at: string
  recordId: number
  patientId: string
  patientName: string
  age: number | null
  sex: string
  heightCm: number | null
  weightKg: number | null
  diagnosis: string
  date: string
  time: string
  day: number
  dayName: string
  sys: number | null
  dia: number | null
  map: number | null
  pp: number | null
  hr: number | null
  spo2: number | null
  rr: number | null
  temp: number | null
  activity: string
  posture: string
  sleep: string
  stress: number | null
  steps: number | null
  salt: number | null
  medication: string
  symptoms: string
  bpCategory: string
  alertLevel: AlertLevel
  notes: string
  period: string
  scenario: string
  expected: AlertCode[]
}

export interface PatientProfile {
  patientId: string
  name: string
  age: number | null
  sex: string
  heightCm: number | null
  weightKg: number | null
  bmi: number | null
  diagnosis: string
}

export interface AlertEvent {
  recordId: number
  at: string
  date: string
  time: string
  codes: AlertCode[]
  level: AlertLevel
  sys: number | null
  dia: number | null
  hr: number | null
  spo2: number | null
  temp: number | null
  scenario: string
  symptoms: string
  message: string
}

export interface CodeCheck {
  code: AlertCode
  expected: number
  detected: number
  matched: number
}

export interface Validation {
  valid: boolean
  expectedEvents: number
  detectedEvents: number
  truePositive: number
  falsePositive: number
  falseNegative: number
  precision: number
  recall: number
  levelAgreement: number
  byCode: CodeCheck[]
}

export interface VitalSummary {
  records: number
  measured: number
  days: number
  from: string
  to: string
  avgSys: number | null
  avgDia: number | null
  avgHr: number | null
  avgSpo2: number | null
  maxSys: number | null
  minSys: number | null
  daySys: number | null
  nightSys: number | null
  dipPercent: number | null
  categoryShare: { name: string; share: number }[]
}

export interface SimulationResult {
  profile: PatientProfile
  summary: VitalSummary
  events: AlertEvent[]
  validation: Validation
}

export const ALERT_INFO: Record<AlertCode, { label: string; level: Exclude<AlertLevel, "NONE">; rule: string }> = {
  BP_CRISIS: { label: "Blood-pressure crisis", level: "CRITICAL", rule: "Systolic above 180 or diastolic above 120" },
  BP_LOW: { label: "Low blood pressure", level: "CRITICAL", rule: "Systolic below 90 or diastolic below 60" },
  BP_RAPID_RISE: { label: "Rapid rise", level: "WARNING", rule: "Systolic up 30 or more since the previous reading" },
  BP_RAPID_DROP: { label: "Rapid drop", level: "WARNING", rule: "Systolic down 30 or more since the previous reading" },
  HR_HIGH: { label: "Fast heart rate", level: "WARNING", rule: "Heart rate above 120 bpm" },
  HR_LOW: { label: "Slow heart rate", level: "CRITICAL", rule: "Heart rate below 50 bpm" },
  SPO2_LOW: { label: "Low oxygen", level: "CRITICAL", rule: "SpO₂ below 90 %" },
  FEVER: { label: "Fever", level: "WARNING", rule: "Temperature 38.0 °C or more" },
  MED_MISSED: { label: "Missed medication", level: "WARNING", rule: "Scheduled dose marked as missed" },
  NO_DATA: { label: "No data", level: "WARNING", rule: "Sensor sent no blood-pressure value" },
}

/* quote-aware CSV split; the simulation files use ";" inside fields, never quoted commas, but stay safe */
export function splitCSV(text: string): string[][] {
  const rows: string[][] = []
  let row: string[] = []
  let cell = ""
  let quoted = false
  const t = text.replace(/^\uFEFF/, "")
  for (let i = 0; i < t.length; i++) {
    const c = t[i]
    if (quoted) {
      if (c === '"' && t[i + 1] === '"') {
        cell += '"'
        i++
      } else if (c === '"') quoted = false
      else cell += c
    } else if (c === '"' && cell === "") quoted = true
    else if (c === ",") {
      row.push(cell)
      cell = ""
    } else if (c === "\n") {
      row.push(cell)
      rows.push(row)
      row = []
      cell = ""
    } else if (c !== "\r") cell += c
  }
  if (cell !== "" || row.length) {
    row.push(cell)
    rows.push(row)
  }
  return rows.filter((r) => r.some((c) => c.trim() !== ""))
}

const REQUIRED = ["timestamp", "patient_id", "patient_name", "systolic_mmHg", "diastolic_mmHg"]

const num = (v: string | undefined) => {
  const s = (v ?? "").trim()
  if (s === "") return null
  const n = Number(s)
  return Number.isFinite(n) ? n : null
}
/* a 0 from a sensor means "nothing measured", never a real vital */
const vital = (v: string | undefined) => {
  const n = num(v)
  return n == null || n === 0 ? null : n
}
const level = (v: string | undefined): AlertLevel => {
  const s = (v ?? "").trim().toUpperCase()
  return s === "CRITICAL" || s === "WARNING" ? s : "NONE"
}
const codes = (v: string | undefined): AlertCode[] =>
  (v ?? "")
    .split("|")
    .map((c) => c.trim().toUpperCase())
    .filter((c): c is AlertCode => (ALERT_CODES as readonly string[]).includes(c))

export function parseVitals(text: string): VitalRecord[] {
  const rows = splitCSV(text)
  if (!rows.length) throw new Error("The simulation file is empty.")
  const head = rows[0].map((h) => h.trim())
  const missing = REQUIRED.filter((k) => !head.includes(k))
  if (missing.length) throw new Error(`The simulation file is missing column(s): ${missing.join(", ")}.`)
  const col = Object.fromEntries(head.map((h, i) => [h, i]))
  return rows.slice(1).map((r, i) => {
    const g = (k: string) => (col[k] === undefined ? "" : (r[col[k]] ?? "").trim())
    const at = g("timestamp")
    return {
      at,
      recordId: num(g("record_id")) ?? i + 1,
      patientId: g("patient_id"),
      patientName: g("patient_name"),
      age: num(g("age")),
      sex: g("sex"),
      heightCm: num(g("height_cm")),
      weightKg: num(g("weight_kg")),
      diagnosis: g("diagnosis"),
      date: g("date") || at.slice(0, 10),
      time: g("time") || at.slice(11, 16),
      day: num(g("day_number")) ?? 0,
      dayName: g("day_name"),
      sys: vital(g("systolic_mmHg")),
      dia: vital(g("diastolic_mmHg")),
      map: vital(g("mean_arterial_pressure_mmHg")),
      pp: vital(g("pulse_pressure_mmHg")),
      hr: vital(g("heart_rate_bpm")),
      spo2: vital(g("spo2_percent")),
      rr: vital(g("respiratory_rate_bpm")),
      temp: vital(g("temperature_C")),
      activity: g("activity"),
      posture: g("posture"),
      sleep: g("sleep_status"),
      stress: num(g("stress_score_0_10")),
      steps: num(g("steps_cumulative")),
      salt: num(g("salt_intake_g")),
      medication: g("medication_event") || "None",
      symptoms: g("symptoms") || "None",
      bpCategory: g("bp_category"),
      alertLevel: level(g("alert_level")),
      notes: g("notes"),
      period: g("period"),
      scenario: g("test_scenario"),
      expected: codes(g("expected_alerts")),
    }
  })
}

export function profileOf(records: VitalRecord[]): PatientProfile {
  const r = records[0]
  if (!r) throw new Error("The simulation file has no readings.")
  const bmi = r.heightCm && r.weightKg ? Math.round((r.weightKg / (r.heightCm / 100) ** 2) * 10) / 10 : null
  return { patientId: r.patientId, name: r.patientName, age: r.age, sex: r.sex, heightCm: r.heightCm, weightKg: r.weightKg, bmi, diagnosis: r.diagnosis }
}

const hasBP = (r: VitalRecord | undefined): r is VitalRecord & { sys: number; dia: number } => !!r && r.sys != null && r.dia != null

/* the rules an alert engine would apply to each new 15-minute record, given the one before it */
export function detect(cur: VitalRecord, prev?: VitalRecord): AlertCode[] {
  const out: AlertCode[] = []
  if (/^missed/i.test(cur.medication)) out.push("MED_MISSED")
  if (!hasBP(cur)) return [...out, "NO_DATA"]
  const crisis = cur.sys > 180 || cur.dia > 120
  const low = cur.sys < 90 || cur.dia < 60
  if (crisis) out.push("BP_CRISIS")
  if (low) out.push("BP_LOW")
  if (hasBP(prev)) {
    const delta = cur.sys - prev.sys
    if (delta >= 30 && !crisis) out.push("BP_RAPID_RISE")
    if (delta <= -30 && !low) out.push("BP_RAPID_DROP")
  }
  if (cur.hr != null && cur.hr > 120) out.push("HR_HIGH")
  if (cur.hr != null && cur.hr < 50) out.push("HR_LOW")
  if (cur.spo2 != null && cur.spo2 < 90) out.push("SPO2_LOW")
  if (cur.temp != null && cur.temp >= 38) out.push("FEVER")
  return out
}

export const levelOf = (list: AlertCode[]): AlertLevel =>
  list.some((c) => ALERT_INFO[c].level === "CRITICAL") ? "CRITICAL" : list.length ? "WARNING" : "NONE"

const describe = (r: VitalRecord, list: AlertCode[]) => {
  const parts = list.map((c) => ALERT_INFO[c].label)
  const values = [
    hasBP(r) ? `${r.sys}/${r.dia} mm Hg` : "",
    list.some((c) => c.startsWith("HR")) && r.hr != null ? `${r.hr} bpm` : "",
    list.includes("SPO2_LOW") && r.spo2 != null ? `SpO₂ ${r.spo2} %` : "",
    list.includes("FEVER") && r.temp != null ? `${r.temp} °C` : "",
  ].filter(Boolean)
  return `${parts.join(" + ")}${values.length ? ` · ${values.join(", ")}` : ""}`
}

export function evaluate(records: VitalRecord[]): AlertEvent[] {
  const events: AlertEvent[] = []
  records.forEach((r, i) => {
    const found = detect(r, records[i - 1])
    if (!found.length) return
    events.push({
      recordId: r.recordId,
      at: r.at,
      date: r.date,
      time: r.time,
      codes: found,
      level: levelOf(found),
      sys: r.sys,
      dia: r.dia,
      hr: r.hr,
      spo2: r.spo2,
      temp: r.temp,
      scenario: r.scenario,
      symptoms: r.symptoms,
      message: describe(r, found),
    })
  })
  return events
}

export function validate(records: VitalRecord[], events: AlertEvent[]): Validation {
  const detected = new Map(events.map((e) => [e.recordId, e]))
  let tp = 0
  let fp = 0
  let fn = 0
  let levelHits = 0
  let levelTotal = 0
  const byCode = new Map<AlertCode, CodeCheck>(ALERT_CODES.map((code) => [code, { code, expected: 0, detected: 0, matched: 0 }]))
  for (const r of records) {
    const got = detected.get(r.recordId)?.codes ?? []
    for (const c of r.expected) byCode.get(c)!.expected++
    for (const c of got) byCode.get(c)!.detected++
    for (const c of got) if (r.expected.includes(c)) byCode.get(c)!.matched++
    const exp = new Set(r.expected)
    const hit = got.filter((c) => exp.has(c)).length
    tp += hit
    fp += got.length - hit
    fn += r.expected.length - hit
    if (r.expected.length || got.length) {
      levelTotal++
      if (levelOf(got) === r.alertLevel) levelHits++
    }
  }
  const ratio = (a: number, b: number) => (b ? a / b : 1)
  return {
    valid: fp === 0 && fn === 0,
    expectedEvents: records.filter((r) => r.expected.length).length,
    detectedEvents: events.length,
    truePositive: tp,
    falsePositive: fp,
    falseNegative: fn,
    precision: ratio(tp, tp + fp),
    recall: ratio(tp, tp + fn),
    levelAgreement: ratio(levelHits, levelTotal),
    byCode: [...byCode.values()].filter((c) => c.expected || c.detected),
  }
}

const mean = (xs: number[]) => (xs.length ? Math.round((xs.reduce((a, b) => a + b, 0) / xs.length) * 10) / 10 : null)

export const bpBand = (s: number, d: number) =>
  s > 180 || d > 120 ? "Severe" : s >= 140 || d >= 90 ? "Stage 2" : s >= 130 || d >= 80 ? "Stage 1" : s < 90 || d < 60 ? "Low" : s >= 120 ? "Elevated" : "Normal"

export function summarize(records: VitalRecord[]): VitalSummary {
  const bp = records.filter(hasBP)
  const sys = bp.map((r) => r.sys)
  const day = bp.filter((r) => r.period.toLowerCase() === "day").map((r) => r.sys)
  const night = bp.filter((r) => r.period.toLowerCase() === "night").map((r) => r.sys)
  const daySys = mean(day)
  const nightSys = mean(night)
  const bands = ["Low", "Normal", "Elevated", "Stage 1", "Stage 2", "Severe"]
  const counts = new Map(bands.map((b) => [b, 0]))
  bp.forEach((r) => counts.set(bpBand(r.sys, r.dia), counts.get(bpBand(r.sys, r.dia))! + 1))
  return {
    records: records.length,
    measured: bp.length,
    days: new Set(records.map((r) => r.date)).size,
    from: records[0]?.at ?? "",
    to: records.at(-1)?.at ?? "",
    avgSys: mean(sys),
    avgDia: mean(bp.map((r) => r.dia)),
    avgHr: mean(records.flatMap((r) => (r.hr == null ? [] : [r.hr]))),
    avgSpo2: mean(records.flatMap((r) => (r.spo2 == null ? [] : [r.spo2]))),
    maxSys: sys.length ? Math.max(...sys) : null,
    minSys: sys.length ? Math.min(...sys) : null,
    daySys,
    nightSys,
    dipPercent: daySys && nightSys ? Math.round(((daySys - nightSys) / daySys) * 1000) / 10 : null,
    categoryShare: bands.map((name) => ({ name, share: bp.length ? counts.get(name)! / bp.length : 0 })),
  }
}

export function simulate(records: VitalRecord[]): SimulationResult {
  const events = evaluate(records)
  return { profile: profileOf(records), summary: summarize(records), events, validation: validate(records, events) }
}
