"use client"

import { useEffect, useMemo, useState } from "react"
import Image from "next/image"
import { Printer, TriangleAlert } from "lucide-react"
import { useReadings } from "@/components/providers/readings-provider"
import { doctorReport, type Avg } from "@/lib/bp/report"
import { CATEGORIES, CATEGORY_STYLE, category, isTest, type Reading } from "@/lib/bp/types"
import { shortId } from "@/components/brand/barcode"
import { cn } from "@/lib/utils"
import { SimulationPdfButtons } from "@/components/simulation/simulation-patients"

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"]
const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"]
const day = (d: string) => `${MONTHS[Number(d.slice(5, 7)) - 1]} ${Number(d.slice(8, 10))}`
const weekday = (d: string) => WEEKDAYS[new Date(d + "T00:00:00Z").getUTCDay()]
const bp = (a: Avg | null) => (a ? `${a.sys}/${a.dia}` : "–")
const cell = (list: Reading[]) =>
  list.length ? `${Math.round(list.reduce((s, r) => s + r.sys, 0) / list.length)}/${Math.round(list.reduce((s, r) => s + r.dia, 0) / list.length)}` : "—"

function Figure({ label, value, sub, tone }: { label: string; value: string; sub?: string; tone?: string }) {
  return (
    <div className="border-t-2 border-zinc-900 pt-2">
      <p className="text-[10px] font-bold tracking-[0.12em] text-zinc-500 uppercase">{label}</p>
      <p className="tabular mt-1 text-2xl leading-none font-black text-zinc-900" style={tone ? { color: tone } : undefined}>
        {value}
      </p>
      {sub && <p className="mt-1 text-[11px] text-zinc-500">{sub}</p>}
    </div>
  )
}

export default function DoctorReportPage() {
  const { data, person, persons, setPerson, user } = useReadings()
  const [generated, setGenerated] = useState("")
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- the print date is only known in the browser
    setGenerated(new Date().toISOString().slice(0, 10))
  }, [])

  /* a report is about one person; default to the first when several are present */
  const who = person === "*" && persons.length > 1 ? persons[0] : person
  const list = useMemo(() => (who === "*" ? data : data.filter((r) => r.person === who)), [data, who])
  const report = useMemo(() => doctorReport(list), [list])
  const testShare = list.length ? list.filter(isTest).length / list.length : 0
  const name = who === "*" ? user?.name || list[0]?.person || "Patient" : who || "(no name)"

  if (!report) return <p className="py-24 text-center text-sm text-zinc-500">No readings yet — measure or import a file to build a report.</p>

  const diff = report.morning && report.evening ? report.morning.sys - report.evening.sys : null
  const change = report.week && report.previous ? report.week.sys - report.previous.sys : null
  const adherence = report.expected ? Math.round((report.taken / report.expected) * 100) : 0

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3 print:hidden">
        <div>
          <h1 className="text-2xl font-black tracking-[-0.02em]">Doctor report</h1>
          <p className="mt-1 text-sm text-zinc-500">One page for the next appointment: last 7 days, morning against evening, extremes and missed readings.</p>
        </div>
        <div className="flex items-center gap-2">
          {persons.length > 1 && (
            <select value={who} onChange={(e) => setPerson(e.target.value)} className="h-10 border border-zinc-300 bg-white px-2.5 text-sm" aria-label="Person">
              {persons.map((p) => (
                <option key={p || "(none)"} value={p}>
                  {p || "(no name)"}
                </option>
              ))}
            </select>
          )}
          <button type="button" onClick={() => window.print()} className="inline-flex h-10 items-center gap-2 rounded-lg bg-crimson px-4 text-sm font-bold text-white shadow-depth-2 hover:bg-crimson-deep">
            <Printer className="size-4" /> Print / Save as PDF
          </button>
        </div>
      </div>

      <SimulationPdfButtons />

      {/* The sheet */}
      <article className="mx-auto max-w-[210mm] bg-white p-8 text-zinc-900 shadow-depth-3 print:max-w-none print:p-0 print:shadow-none">
        <header className="flex items-start justify-between gap-6 border-b-2 border-zinc-900 pb-4">
          <div>
            <Image src="/brand/bimster2-navy.png" alt="Bimster" width={934} height={315} className="h-7 w-auto" />
            <p className="mt-3 text-lg font-extrabold">Home blood-pressure report</p>
            <p className="text-xs text-zinc-500">
              {weekday(report.from)} {day(report.from)} – {weekday(report.to)} {day(report.to)} {report.to.slice(0, 4)} · 7 days
            </p>
          </div>
          <dl className="grid grid-cols-[auto_auto] gap-x-4 gap-y-0.5 text-end text-xs">
            <dt className="text-zinc-500">Patient</dt>
            <dd className="font-bold">{name}</dd>
            {user && (
              <>
                <dt className="text-zinc-500">Patient ID</dt>
                <dd className="font-mono font-bold">{shortId(user.email, "PT")}</dd>
              </>
            )}
            <dt className="text-zinc-500">Readings</dt>
            <dd className="font-bold">{report.readings.length}</dd>
            <dt className="text-zinc-500">Generated</dt>
            <dd className="font-bold">{generated || "—"}</dd>
          </dl>
        </header>

        {testShare > 0 && (
          <p className="mt-3 flex items-center gap-2 border border-amber-300 bg-amber-50 px-3 py-1.5 text-[11px] font-semibold text-amber-900">
            <TriangleAlert className="size-3.5 shrink-0" /> {Math.round(testShare * 100)}% of these readings are example or simulated test data.
          </p>
        )}

        <section className="mt-5 grid grid-cols-2 gap-5 sm:grid-cols-4">
          <Figure
            label="7-day average"
            value={bp(report.week)}
            sub={`${report.weekCategory ?? "–"} · pulse ${report.week?.pulse ?? "–"}`}
            tone={report.weekCategory ? CATEGORY_STYLE[report.weekCategory].hex : undefined}
          />
          <Figure
            label="Morning · evening"
            value={`${bp(report.morning)} · ${bp(report.evening)}`}
            sub={diff == null ? "Need both to compare" : diff === 0 ? "Same systolic" : `Morning ${Math.abs(diff)} mm Hg ${diff > 0 ? "higher" : "lower"}`}
          />
          <Figure
            label="Highest · lowest"
            value={`${report.highest ? `${report.highest.sys}/${report.highest.dia}` : "–"} · ${report.lowest ? `${report.lowest.sys}/${report.lowest.dia}` : "–"}`}
            sub={report.highest ? `High on ${day(report.highest.date)} ${report.highest.time}` : undefined}
          />
          <Figure
            label="Missed readings"
            value={`${report.missed.length} of ${report.expected}`}
            sub={`${adherence}% of morning and evening slots measured`}
            tone={report.missed.length > 3 ? "#b91c1c" : undefined}
          />
        </section>

        <section className="mt-6">
          <h2 className="text-xs font-bold tracking-[0.12em] text-zinc-500 uppercase">Day by day (systolic/diastolic, mm Hg)</h2>
          <table className="mt-2 w-full border-collapse text-sm">
            <thead>
              <tr className="border-b-2 border-zinc-900 text-start text-[11px] text-zinc-500 uppercase">
                <th className="py-1.5 text-start font-bold">Day</th>
                <th className="py-1.5 text-start font-bold">Morning</th>
                <th className="py-1.5 text-start font-bold">Evening</th>
                <th className="py-1.5 text-start font-bold">Other</th>
                <th className="py-1.5 text-end font-bold">Category</th>
              </tr>
            </thead>
            <tbody>
              {report.days.map((d) => {
                const all = [...d.morning, ...d.evening, ...d.other]
                const cat = all.length ? category(Math.round(all.reduce((s, r) => s + r.sys, 0) / all.length), Math.round(all.reduce((s, r) => s + r.dia, 0) / all.length)) : null
                return (
                  <tr key={d.date} className="border-b border-zinc-200">
                    <td className="py-1.5 font-semibold">
                      {weekday(d.date)} {day(d.date)}
                    </td>
                    <td className={cn("tabular py-1.5", !d.morning.length && "text-red-700")}>{d.morning.length ? cell(d.morning) : "missed"}</td>
                    <td className={cn("tabular py-1.5", !d.evening.length && "text-red-700")}>{d.evening.length ? cell(d.evening) : "missed"}</td>
                    <td className="tabular py-1.5 text-zinc-500">{cell(d.other)}</td>
                    <td className="py-1.5 text-end text-xs font-bold" style={cat ? { color: CATEGORY_STYLE[cat].hex } : undefined}>
                      {cat ?? "—"}
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </section>

        <section className="mt-6 grid gap-6 sm:grid-cols-2">
          <div>
            <h2 className="text-xs font-bold tracking-[0.12em] text-zinc-500 uppercase">Readings by category</h2>
            <ul className="mt-2 space-y-1">
              {CATEGORIES.map((c) => {
                const n = report.categories[c]
                const share = report.readings.length ? n / report.readings.length : 0
                return (
                  <li key={c} className="flex items-center gap-2 text-xs">
                    <span className="w-16 font-semibold">{c}</span>
                    <span className="h-2 flex-1 bg-zinc-100">
                      <span className="block h-full" style={{ width: `${share * 100}%`, background: CATEGORY_STYLE[c].hex }} />
                    </span>
                    <span className="tabular w-14 text-end text-zinc-500">
                      {n} ({Math.round(share * 100)}%)
                    </span>
                  </li>
                )
              })}
            </ul>
          </div>
          <div>
            <h2 className="text-xs font-bold tracking-[0.12em] text-zinc-500 uppercase">Notes for the clinician</h2>
            <ul className="mt-2 list-disc space-y-1 ps-4 text-xs leading-5">
              <li>
                7-day average {bp(report.week)} mm Hg ({report.weekCategory ?? "–"}).
                {change != null && ` ${change === 0 ? "Unchanged" : `${Math.abs(change)} mm Hg ${change > 0 ? "higher" : "lower"}`} than the 7 days before (${bp(report.previous)}).`}
              </li>
              {report.highest && (
                <li>
                  Highest {report.highest.sys}/{report.highest.dia} on {day(report.highest.date)} at {report.highest.time}
                  {report.highest.note ? ` (${report.highest.note})` : ""}.
                </li>
              )}
              <li>
                {report.missed.length
                  ? `Missed: ${report.missed.slice(0, 6).map((m) => `${day(m.date)} ${m.slot}`).join(", ")}${report.missed.length > 6 ? ` and ${report.missed.length - 6} more` : ""}.`
                  : "No morning or evening reading missed."}
              </li>
              {report.readings.some((r) => r.note) && (
                <li>
                  Patient notes:{" "}
                  {report.readings
                    .filter((r) => r.note)
                    .slice(0, 3)
                    .map((r) => `${day(r.date)} “${r.note}”`)
                    .join("; ")}
                  .
                </li>
              )}
            </ul>
          </div>
        </section>

        <footer className="mt-6 border-t pt-3 text-[10px] leading-4 text-zinc-500">
          Categories follow the 2025 AHA/ACC adult thresholds; Low (&lt;90/60) is an added cut-off. Home readings, taken seated after 5 minutes&rsquo; rest, morning and
          evening. Bimster is not a medical device and does not diagnose.
        </footer>
      </article>
    </div>
  )
}
