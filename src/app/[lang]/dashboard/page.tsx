"use client"

import { useState } from "react"
import Link from "@/components/locale-link"
import { Play } from "lucide-react"
import { ExportMenu } from "@/components/dashboard/export-menu"
import { AlertSignup } from "@/components/dashboard/alert-signup"
import { useReadings } from "@/components/providers/readings-provider"
import { avg, daily, evening, fmt, morning, pair } from "@/lib/bp/analytics"
import { CATEGORY_STYLE, isTest, type Reading } from "@/lib/bp/types"
import { cn } from "@/lib/utils"
import { OverviewChart, Sparkline } from "@/components/dashboard/overview-chart"
import { ReadingsTable } from "@/components/dashboard/readings-table"
import { CategoryBars } from "@/components/dashboard/category-bars"
import { InsightsCard, SevereBanner } from "@/components/dashboard/insights"

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"]
const shortDate = (d: string) => `${MONTHS[Number(d.slice(5, 7)) - 1] ?? "?"} ${d.slice(8, 10)}`
const TABS = ["Trend", "Readings", "Categories", "Insights"] as const

function StatBox({ title, rows, cols = 1 }: { title: string; rows: [string, React.ReactNode][]; cols?: 1 | 2 }) {
  return (
    <section className="rounded-lg border-t-[3px] border-crimson bg-white px-4 py-3.5 shadow-depth-2 transition hover:-translate-y-0.5 hover:shadow-depth-3">
      <h2 className="font-sans text-[11px] font-bold tracking-[0.12em] text-muted-foreground uppercase">{title}</h2>
      <dl className={cn("mt-2.5 grid gap-x-5 gap-y-1.5 text-[13px]", cols === 2 ? "grid-cols-2" : "grid-cols-1")}>
        {rows.map(([k, v]) => (
          <div key={k} className="flex items-baseline justify-between gap-3">
            <dt className="text-muted-foreground">{k}</dt>
            <dd className="bm-figure text-base font-extrabold text-ink">{v}</dd>
          </div>
        ))}
      </dl>
    </section>
  )
}

const bp = (r?: Reading) => (r ? `${r.sys}/${r.dia}` : "–")

export default function DashboardPage() {
  const { shown, status, person, persons, setPerson } = useReadings()
  const [tab, setTab] = useState<(typeof TABS)[number]>("Trend")
  const [picked, setPicked] = useState<string | null>(null)

  const list = shown
  const latestFirst = [...list].reverse()
  const key = (r: Reading) => `${r.date} ${r.time} ${r.person} ${r.sys}`
  const selected = latestFirst.find((r) => key(r) === picked) ?? latestFirst[0]
  const days = daily(list)
  const bySys = [...list].sort((a, b) => a.sys - b.sys)
  const pulses = list.map((r) => r.pulse).filter((p): p is number => p != null)
  const count = (pred: (r: Reading) => boolean) => list.filter(pred).length
  const tests = count(isTest)

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-[1.75rem] leading-tight font-black text-ink">Overview</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {list.length ? `${list.length} readings · ${shortDate(list[0].date)} – ${shortDate(list.at(-1)!.date)} · ${days.length} day(s)` : "No readings yet"}
          </p>
        </div>
        <Link href="/dashboard/measure" className="inline-flex h-10 items-center gap-2 rounded-lg bg-crimson px-4 text-sm font-bold text-white shadow-depth-2 transition hover:bg-crimson-deep">
          <Play className="size-3.5 fill-current" /> New measurement
        </Link>
      </div>
      <SevereBanner />
      <div className="grid overflow-hidden rounded-xl bg-white shadow-depth-3 lg:grid-cols-[230px_1fr]">
        {/* Trends rail */}
        <aside className="border-b bg-zinc-50/70 lg:border-e lg:border-b-0">
          <div className="px-4 pt-4 pb-2">
            <p className="text-lg font-extrabold text-zinc-900">Trends</p>
            <p className="text-xs text-muted-foreground">Avg. systolic</p>
            <p className="bm-figure text-3xl font-extrabold text-crimson">
              {fmt(avg(list.map((r) => r.sys)))} <span className="font-sans text-sm font-medium text-muted-foreground">mm Hg</span>
            </p>
            <Sparkline values={days.map((d) => d.sys)} />
          </div>

          {selected && (
            <div className="border-y border-zinc-900 bg-zinc-900 px-4 py-3 text-white">
              <div className="flex justify-between text-sm font-bold">
                <span>{shortDate(selected.date)}</span>
                <span className="tabular">{selected.time || "—"}</span>
              </div>
              <div className="mt-2 grid grid-cols-2 gap-2">
                <div>
                  <p className="tabular text-sm font-semibold">{bp(selected)}</p>
                  <p className="text-[11px] text-white/60">mm Hg</p>
                </div>
                <div className="text-end">
                  <p className="text-sm font-semibold" style={{ color: CATEGORY_STYLE[selected.cat].hex }}>
                    {selected.cat}
                  </p>
                  <p className="text-[11px] text-white/60">category</p>
                </div>
              </div>
              <p className="mt-2 text-xs text-white/75">
                {selected.pulse ?? "–"} bpm · {selected.person || "no name"}
                {selected.note ? ` · ${selected.note}` : ""}
              </p>
            </div>
          )}

          <ul className="max-h-[26rem] overflow-y-auto py-1">
            {latestFirst.map((r) => {
              const active = selected && key(r) === key(selected)
              return (
                <li key={key(r)}>
                  <button
                    type="button"
                    onClick={() => setPicked(key(r))}
                    className={cn(
                      "flex w-full justify-between px-4 py-1.5 text-start text-sm text-zinc-700 transition-colors hover:bg-white hover:text-zinc-900",
                      active && "bg-white font-bold text-zinc-900 shadow-depth-1",
                    )}
                  >
                    <span>{shortDate(r.date)}</span>
                    <span className="tabular">{r.time || "—"}</span>
                  </button>
                </li>
              )
            })}
            {!list.length && <li className="px-4 py-3 text-sm text-zinc-500">No readings yet.</li>}
          </ul>
        </aside>

        {/* Main */}
        <div className="min-w-0 p-4 sm:p-5">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <label className="text-sm text-zinc-600">
              Filter
              <select
                value={person}
                onChange={(e) => setPerson(e.target.value)}
                className="mt-1 block w-56 rounded border border-zinc-300 bg-white px-2 py-1 text-sm text-zinc-800 shadow-depth-1 focus:border-brand focus:outline-none"
              >
                <option value="*">- Everyone -</option>
                {persons.map((p) => (
                  <option key={p || "(none)"} value={p}>
                    {p || "(no name)"}
                  </option>
                ))}
              </select>
            </label>
            <ExportMenu />
          </div>

          <div className="mt-5 grid gap-4 sm:grid-cols-2 xl:grid-cols-[1fr_1.35fr_1fr_1fr]">
            <StatBox title="Blood pressure" rows={[["Average", pair(list)], ["Lowest", bp(bySys[0])], ["Highest", bp(bySys.at(-1))]]} />
            <StatBox
              title="Categories"
              cols={2}
              rows={[
                ["Normal", count((r) => r.cat === "Normal")],
                ["Stage 1", count((r) => r.cat === "Stage 1")],
                ["Elevated", count((r) => r.cat === "Elevated")],
                ["Stage 2+", count((r) => r.cat === "Stage 2" || r.cat === "Severe")],
              ]}
            />
            <StatBox
              title="Pulse"
              rows={[["Average", `${fmt(avg(pulses))} bpm`], ["Lowest", pulses.length ? Math.min(...pulses) : "–"], ["Highest", pulses.length ? Math.max(...pulses) : "–"]]}
            />
            <StatBox title="Time of day" rows={[["Morning", pair(morning(list))], ["Evening", pair(evening(list))]]} />
          </div>

          <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-b">
            <nav className="-mb-px flex gap-6 text-sm" role="tablist">
              {TABS.map((t) => (
                <button
                  key={t}
                  role="tab"
                  aria-selected={tab === t}
                  onClick={() => setTab(t)}
                  className={cn(
                    "border-b-2 pb-2 font-medium transition-colors",
                    tab === t ? "border-crimson font-bold text-crimson" : "border-transparent text-muted-foreground hover:text-ink",
                  )}
                >
                  {t}
                </button>
              ))}
            </nav>
            <Link href="/dashboard/simulation" className="inline-flex items-center gap-1.5 pb-2 text-sm font-semibold text-ink hover:text-crimson">
              <Play className="size-3.5 fill-current" /> Run simulation
            </Link>
          </div>

          <div className="pt-4">
            {tab === "Trend" && <OverviewChart list={list} />}
            {tab === "Readings" && <ReadingsTable />}
            {tab === "Categories" && <CategoryBars />}
            {tab === "Insights" && <InsightsCard />}
          </div>

          <p className="mt-4 text-xs text-zinc-500" role="status">
            {status} {tests ? `${tests} of ${list.length} readings are test data.` : ""}
          </p>
        </div>
      </div>
      <AlertSignup />
    </div>
  )
}
