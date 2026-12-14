"use client"

import type { StoredInfo } from "./client"
import { ALERT_INFO, type SimulationResult, type VitalRecord } from "./vitals"

type RGB = [number, number, number]
const CRIMSON: RGB = [145, 0, 0]
const STEEL: RGB = [130, 130, 130]
const INK: RGB = [28, 28, 30]
const MUTED: RGB = [92, 92, 92]
const RULE: RGB = [222, 222, 222]
const BAND: RGB = [35, 35, 38]
const CAT: Record<string, RGB> = {
  Low: [14, 165, 233],
  Normal: [16, 185, 129],
  Elevated: [234, 179, 8],
  "Stage 1": [249, 115, 22],
  "Stage 2": [220, 38, 38],
  Severe: [127, 29, 29],
}

async function logoData(): Promise<string | null> {
  try {
    const blob = await (await fetch("/brand/bimster2.png")).blob()
    return await new Promise((resolve) => {
      const fr = new FileReader()
      fr.onload = () => resolve(String(fr.result))
      fr.onerror = () => resolve(null)
      fr.readAsDataURL(blob)
    })
  } catch {
    return null
  }
}

const pct = (n: number) => `${Math.round(n * 100)} %`
const val = (n: number | null | undefined, unit = "") => (n == null ? "–" : `${n}${unit}`)

export async function buildSimulationPdf(records: VitalRecord[], result: SimulationResult, stored?: StoredInfo | null): Promise<Blob> {
  const { jsPDF } = await import("jspdf")
  const doc = new jsPDF({ unit: "mm", format: "a4", compress: true })
  const W = 210
  const M = 14
  const { profile, summary, events, validation } = result
  const generated = new Date()
  const logo = await logoData()
  let y = 0

  const color = (c: RGB, kind: "text" | "fill" | "draw" = "text") =>
    kind === "text" ? doc.setTextColor(...c) : kind === "fill" ? doc.setFillColor(...c) : doc.setDrawColor(...c)
  const text = (s: string, x: number, yy: number, o: { size?: number; bold?: boolean; c?: RGB; align?: "left" | "right" | "center" } = {}) => {
    doc.setFont("helvetica", o.bold ? "bold" : "normal")
    doc.setFontSize(o.size ?? 9)
    color(o.c ?? INK)
    doc.text(s, x, yy, { align: o.align ?? "left" })
  }
  const heading = (s: string) => {
    text(s.toUpperCase(), M, y, { size: 8, bold: true, c: MUTED })
    color(CRIMSON, "draw")
    doc.setLineWidth(0.6)
    doc.line(M, y + 1.6, M + 12, y + 1.6)
    y += 6
  }
  const ensure = (h: number) => {
    if (y + h > 280) {
      doc.addPage()
      y = 18
    }
  }

  /* header band */
  color(BAND, "fill")
  doc.rect(0, 0, W, 24, "F")
  color(CRIMSON, "fill")
  doc.rect(0, 24, W, 1.2, "F")
  if (logo) doc.addImage(logo, "PNG", M, 7, 30, 10, "logo", "FAST")
  else text("Bimster", M, 15, { size: 16, bold: true, c: [255, 255, 255] })
  text("Remote monitoring report", W - M, 11, { size: 12, bold: true, c: [255, 255, 255], align: "right" })
  text("Simulation · synthetic patient data", W - M, 17, { size: 8.5, c: [210, 210, 210], align: "right" })
  y = 34

  /* patient block */
  text(profile.name, M, y, { size: 20, bold: true })
  text(`${profile.diagnosis} · ${profile.patientId}`, M, y + 6, { size: 10, c: MUTED })
  const facts: [string, string][] = [
    ["Age", val(profile.age, " y")],
    ["Sex", profile.sex || "–"],
    ["Height", val(profile.heightCm, " cm")],
    ["Weight", val(profile.weightKg, " kg")],
    ["BMI", val(profile.bmi)],
  ]
  facts.forEach(([k, v], i) => {
    const x = 112 + (i % 3) * 30
    const yy = y - 4 + Math.floor(i / 3) * 10
    text(k, x, yy, { size: 7.5, c: MUTED })
    text(v, x, yy + 4.5, { size: 10, bold: true })
  })
  y += 14
  color(RULE, "draw")
  doc.setLineWidth(0.3)
  doc.line(M, y, W - M, y)
  y += 5
  const period = `${summary.from.slice(0, 10)} to ${summary.to.slice(0, 10)} · ${summary.days} days · ${summary.records} records every 15 minutes (${summary.measured} with blood pressure)`
  text(period, M, y, { size: 8.5, c: MUTED })
  text(`Generated ${generated.toISOString().slice(0, 16).replace("T", " ")}`, W - M, y, { size: 8.5, c: MUTED, align: "right" })
  y += 8

  /* verdict */
  const ok = validation.valid
  color(ok ? [240, 247, 242] : [250, 238, 238], "fill")
  doc.roundedRect(M, y, W - 2 * M, 17, 2, 2, "F")
  color(ok ? [22, 120, 60] : CRIMSON, "fill")
  doc.roundedRect(M, y, 3, 17, 1.5, 1.5, "F")
  text(ok ? "Validated simulation" : "Validation mismatch", M + 7, y + 6.5, { size: 11, bold: true, c: ok ? [22, 100, 52] : CRIMSON })
  text(
    events.length
      ? `${validation.truePositive} of ${validation.truePositive + validation.falseNegative} expected alerts detected · ${validation.falsePositive} false alarm(s) · severity agreement ${pct(validation.levelAgreement)}`
      : "No alert expected and none raised: every reading stayed inside the alert limits.",
    M + 7,
    y + 12.5,
    { size: 8.5, c: INK },
  )
  const crit = events.filter((e) => e.level === "CRITICAL").length
  text(`${crit}`, W - M - 34, y + 10, { size: 16, bold: true, c: CRIMSON, align: "right" })
  text("critical", W - M - 34, y + 14.5, { size: 7, c: MUTED, align: "right" })
  text(`${events.length - crit}`, W - M - 6, y + 10, { size: 16, bold: true, c: INK, align: "right" })
  text("warning", W - M - 6, y + 14.5, { size: 7, c: MUTED, align: "right" })
  y += 25

  /* key figures */
  heading("Key figures")
  const figures: [string, string, string][] = [
    ["Average BP", summary.avgSys != null ? `${Math.round(summary.avgSys)}/${Math.round(summary.avgDia ?? 0)}` : "–", "mm Hg"],
    ["Day · night systolic", `${val(summary.daySys && Math.round(summary.daySys))} · ${val(summary.nightSys && Math.round(summary.nightSys))}`, "mm Hg"],
    ["Night-time dip", val(summary.dipPercent, " %"), summary.dipPercent != null && summary.dipPercent < 10 ? "below 10 % (non-dipper)" : "normal dipping"],
    ["Highest · lowest", `${val(summary.maxSys)} · ${val(summary.minSys)}`, "systolic, mm Hg"],
    ["Heart rate", val(summary.avgHr && Math.round(summary.avgHr)), "bpm average"],
    ["SpO₂".replace("₂", "2"), val(summary.avgSpo2, " %"), "average"],
  ]
  const fw = (W - 2 * M) / 6
  figures.forEach(([k, v, s], i) => {
    const x = M + i * fw
    color(i === 0 ? CRIMSON : INK, "draw")
    doc.setLineWidth(i === 0 ? 0.8 : 0.4)
    doc.line(x, y, x + fw - 4, y)
    text(k, x, y + 4.5, { size: 7, c: MUTED })
    text(v, x, y + 11, { size: 12.5, bold: true, c: i === 0 ? CRIMSON : INK })
    text(s, x, y + 15, { size: 6.5, c: MUTED })
  })
  y += 22

  /* chart */
  heading("Blood pressure, every 15 minutes")
  const cx = M + 9
  const cw = W - 2 * M - 9
  const ch = 52
  const t0 = Date.parse(summary.from)
  const t1 = Date.parse(summary.to)
  const X = (t: number) => cx + ((t - t0) / (t1 - t0 || 1)) * cw
  const Y = (v: number) => y + ch - ((v - 40) / 160) * ch
  for (let d = 0; d <= summary.days; d++) {
    const nightStart = t0 + d * 864e5 - 2 * 36e5
    const a = Math.max(t0, nightStart)
    const b = Math.min(t1, nightStart + 8 * 36e5)
    if (b > a) {
      color([244, 244, 245], "fill")
      doc.rect(X(a), y, X(b) - X(a), ch, "F")
    }
  }
  ;[40, 80, 120, 160, 200].forEach((v) => {
    color(RULE, "draw")
    doc.setLineWidth(0.2)
    doc.line(cx, Y(v), cx + cw, Y(v))
    text(String(v), cx - 2, Y(v) + 1, { size: 6.5, c: MUTED, align: "right" })
  })
  doc.setLineDashPattern([1.2, 1], 0)
  color(CRIMSON, "draw")
  doc.setLineWidth(0.35)
  doc.line(cx, Y(180), cx + cw, Y(180))
  color(STEEL, "draw")
  doc.line(cx, Y(90), cx + cw, Y(90))
  doc.setLineDashPattern([], 0)
  text("180", cx + cw, Y(180) - 1, { size: 6, c: CRIMSON, align: "right" })
  text("90", cx + cw, Y(90) - 1, { size: 6, c: MUTED, align: "right" })
  const series = (key: "sys" | "dia", c: RGB, w: number) => {
    color(c, "draw")
    doc.setLineWidth(w)
    let prev: [number, number] | null = null
    for (const r of records) {
      const v = r[key]
      if (v == null) {
        prev = null
        continue
      }
      const p: [number, number] = [X(Date.parse(r.at)), Y(v)]
      if (prev) doc.line(prev[0], prev[1], p[0], p[1])
      prev = p
    }
  }
  series("dia", STEEL, 0.35)
  series("sys", CRIMSON, 0.45)
  events.forEach((e) => {
    if (e.sys == null) return
    color(e.level === "CRITICAL" ? CRIMSON : INK, "fill")
    color([255, 255, 255], "draw")
    doc.setLineWidth(0.3)
    doc.circle(X(Date.parse(e.at)), Y(e.sys), e.level === "CRITICAL" ? 1 : 0.8, "FD")
  })
  for (let d = 0; d < summary.days; d++) {
    const t = t0 + d * 864e5
    text(new Date(t).toLocaleDateString("en-GB", { weekday: "short", day: "numeric" }), X(t) + 1, y + ch + 4, { size: 6.5, c: MUTED })
  }
  y += ch + 8
  color(CRIMSON, "fill")
  doc.rect(M, y - 2, 5, 1.2, "F")
  text("Systolic", M + 7, y, { size: 7.5 })
  color(STEEL, "fill")
  doc.rect(M + 24, y - 2, 5, 1.2, "F")
  text("Diastolic", M + 31, y, { size: 7.5 })
  color(CRIMSON, "fill")
  doc.circle(M + 52, y - 1.4, 1, "F")
  text("Critical alert", M + 55, y, { size: 7.5 })
  color(INK, "fill")
  doc.circle(M + 78, y - 1.4, 0.8, "F")
  text("Warning", M + 81, y, { size: 7.5 })
  color([244, 244, 245], "fill")
  doc.rect(M + 98, y - 3, 5, 3.5, "F")
  text("Night (22:00–06:00)", M + 105, y, { size: 7.5 })
  y += 8

  /* category mix */
  ensure(30)
  heading("Time in blood-pressure category")
  let bx = M
  const bw = W - 2 * M
  summary.categoryShare.forEach((c) => {
    if (!c.share) return
    color(CAT[c.name] ?? STEEL, "fill")
    doc.rect(bx, y, bw * c.share, 5, "F")
    bx += bw * c.share
  })
  y += 9
  summary.categoryShare.forEach((c, i) => {
    const x = M + i * (bw / 6)
    color(CAT[c.name] ?? STEEL, "fill")
    doc.rect(x, y - 2.4, 2.6, 2.6, "F")
    text(`${c.name} ${pct(c.share)}`, x + 4, y, { size: 7.5 })
  })
  y += 9

  /* validation */
  ensure(20 + validation.byCode.length * 5)
  heading("Alert engine validation")
  const vcols = [M, M + 46, M + 120, M + 140, M + 160]
  ;["Alert", "Rule", "Expected", "Detected", "Matched"].forEach((h, i) => text(h, vcols[i], y, { size: 7, bold: true, c: MUTED }))
  y += 2
  color(INK, "draw")
  doc.setLineWidth(0.4)
  doc.line(M, y, W - M, y)
  y += 4.5
  if (!validation.byCode.length) {
    text("No alert expected, none detected.", M, y, { size: 8.5 })
    y += 5
  }
  validation.byCode.forEach((c) => {
    const info = ALERT_INFO[c.code]
    text(info.label, vcols[0], y, { size: 8, bold: true, c: info.level === "CRITICAL" ? CRIMSON : INK })
    text(info.rule.replace("₂", "2"), vcols[1], y, { size: 7.5, c: MUTED })
    text(String(c.expected), vcols[2], y, { size: 8 })
    text(String(c.detected), vcols[3], y, { size: 8 })
    text(`${c.matched}${c.matched === c.expected && c.matched === c.detected ? "  ok" : ""}`, vcols[4], y, { size: 8, bold: true })
    color(RULE, "draw")
    doc.setLineWidth(0.15)
    doc.line(M, y + 1.8, W - M, y + 1.8)
    y += 5
  })
  y += 6

  /* alert log */
  ensure(24)
  heading(`Alert log (${events.length})`)
  const acols = [M, M + 22, M + 36, M + 56, M + 132]
  const head = () => {
    ;["Date", "Time", "Level", "Alert and values", "Context"].forEach((h, i) => text(h, acols[i], y, { size: 7, bold: true, c: MUTED }))
    y += 2
    color(INK, "draw")
    doc.setLineWidth(0.4)
    doc.line(M, y, W - M, y)
    y += 4.5
  }
  head()
  if (!events.length) text("No alerts were raised during the simulation.", M, y, { size: 8.5 })
  events.forEach((e) => {
    if (y > 278) {
      doc.addPage()
      y = 18
      head()
    }
    const critical = e.level === "CRITICAL"
    text(e.date, acols[0], y, { size: 7.5 })
    text(e.time, acols[1], y, { size: 7.5 })
    color(critical ? CRIMSON : [236, 236, 236], "fill")
    doc.roundedRect(acols[2], y - 3, 17, 4, 0.8, 0.8, "F")
    text(critical ? "CRITICAL" : "WARNING", acols[2] + 8.5, y, { size: 6.2, bold: true, c: critical ? [255, 255, 255] : INK, align: "center" })
    text(doc.splitTextToSize(e.message.replace("₂", "2"), 74)[0], acols[3], y, { size: 7.5 })
    text(doc.splitTextToSize(e.scenario, 50)[0], acols[4], y, { size: 7.5, c: MUTED })
    color(RULE, "draw")
    doc.setLineWidth(0.15)
    doc.line(M, y + 1.8, W - M, y + 1.8)
    y += 5
  })

  /* footer on every page */
  const pages = doc.getNumberOfPages()
  for (let i = 1; i <= pages; i++) {
    doc.setPage(i)
    color(RULE, "draw")
    doc.setLineWidth(0.3)
    doc.line(M, 286, W - M, 286)
    const store = stored?.mode === "parse" && stored.runId ? `Stored on Parse · run ${stored.runId}` : "Evaluated locally"
    text(`Synthetic test data · ${store} · Bimster is not a medical device and does not diagnose.`, M, 290.5, { size: 6.8, c: MUTED })
    text(`Page ${i} of ${pages}`, W - M, 290.5, { size: 6.8, c: MUTED, align: "right" })
  }
  doc.setProperties({ title: `${profile.name} — simulation report`, subject: "Remote monitoring report", author: "Bimster" })
  return doc.output("blob")
}

export async function openSimulationPdf(records: VitalRecord[], result: SimulationResult, stored?: StoredInfo | null) {
  const tab = window.open("", "_blank")
  const blob = await buildSimulationPdf(records, result, stored)
  const url = URL.createObjectURL(blob)
  if (tab) tab.location.href = url
  else {
    const a = document.createElement("a")
    a.href = url
    a.download = `${result.profile.name}_simulation_report.pdf`
    a.click()
  }
  setTimeout(() => URL.revokeObjectURL(url), 60_000)
}
