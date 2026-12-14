"use client"

import { useEffect, useMemo, useState } from "react"
import { CartesianGrid, Line, LineChart, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts"
import { ArrowDownRight, ArrowUpRight, Minus, Pill, Plus, Trash2 } from "lucide-react"
import { toast } from "sonner"
import { useReadings } from "@/components/providers/readings-provider"
import { daily } from "@/lib/bp/analytics"
import { CHANGE_KINDS, beforeAfter, loadMeds, saveMeds, type ChangeKind, type Medication } from "@/lib/care"
import { cn } from "@/lib/utils"

const field = "h-10 w-full border border-zinc-300 bg-white px-3 text-sm outline-none focus:border-zinc-900"

function Delta({ value }: { value: number }) {
  const Icon = value < 0 ? ArrowDownRight : value > 0 ? ArrowUpRight : Minus
  return (
    <span className={cn("inline-flex items-center gap-0.5 font-black", value < 0 ? "text-emerald-700" : value > 0 ? "text-red-700" : "text-zinc-500")}>
      <Icon className="size-4" />
      {value > 0 ? "+" : ""}
      {value}
    </span>
  )
}

export default function MedicationPage() {
  const { data, persons } = useReadings()
  const [meds, setMeds] = useState<Medication[]>([])
  const [days, setDays] = useState(7)
  const lastDate = data.at(-1)?.date ?? ""
  const [form, setForm] = useState({ person: "", date: "", name: "", dose: "", change: "Started" as ChangeKind, note: "" })

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- medication log lives in localStorage
    setMeds(loadMeds())
  }, [])

  const store = (next: Medication[]) => {
    const sorted = [...next].sort((a, b) => a.date.localeCompare(b.date))
    saveMeds(sorted)
    setMeds(sorted)
  }

  const add = (e: React.FormEvent) => {
    e.preventDefault()
    store([...meds, { ...form, id: crypto.randomUUID(), person: form.person, name: form.name.trim(), dose: form.dose.trim(), note: form.note.trim(), date: form.date || lastDate }])
    setForm((f) => ({ ...f, name: "", dose: "", note: "" }))
    toast.success("Treatment change recorded")
  }

  const addDemo = () => {
    const dates = [...new Set(data.map((r) => r.date))]
    const mid = dates[Math.floor(dates.length / 2)] ?? lastDate
    store([...meds, { id: crypto.randomUUID(), person: data[0]?.person ?? "", date: mid, name: "Amlodipine", dose: "5 mg once daily", change: "Started", note: "Example change for the demo" }])
  }

  const chart = useMemo(() => daily(data).map((d) => ({ date: d.date, systolic: Math.round(d.sys), diastolic: Math.round(d.dia) })), [data])

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-black tracking-[-0.02em]">Medication</h1>
          <p className="mt-1 max-w-2xl text-sm text-zinc-500">Record each treatment change and see blood pressure in the days before against the days after.</p>
        </div>
        <label className="flex items-center gap-2 text-sm font-semibold">
          Compare
          <select value={days} onChange={(e) => setDays(Number(e.target.value))} className="h-10 border border-zinc-300 bg-white px-2.5 text-sm">
            <option value={3}>3 days</option>
            <option value={7}>7 days</option>
            <option value={14}>14 days</option>
          </select>
          before / after
        </label>
      </div>

      <section className="bg-white p-5 shadow-depth-3">
        <h2 className="text-[11px] font-bold tracking-[0.12em] text-zinc-500 uppercase">Daily average with treatment changes</h2>
        <div className="mt-3 h-72">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={chart} margin={{ top: 22, right: 12, bottom: 0, left: -12 }}>
              <CartesianGrid vertical={false} stroke="#e5e7eb" />
              <XAxis dataKey="date" tickFormatter={(d: string) => d.slice(5)} tick={{ fontSize: 11, fill: "#6b7280" }} tickLine={false} axisLine={{ stroke: "#d1d5db" }} />
              <YAxis domain={["dataMin - 10", "dataMax + 10"]} tick={{ fontSize: 11, fill: "#6b7280" }} tickLine={false} axisLine={false} width={44} />
              <Tooltip contentStyle={{ borderRadius: 0, border: "1px solid #e5e7eb", fontSize: 12 }} formatter={(v) => [`${v} mm Hg`]} />
              {meds.map((m) => (
                <ReferenceLine key={m.id} x={m.date} stroke="#18181b" strokeDasharray="4 3" label={{ value: `${m.name} · ${m.change.toLowerCase()}`, position: "top", fontSize: 10, fill: "#18181b" }} />
              ))}
              <Line name="Systolic" type="monotone" dataKey="systolic" stroke="var(--sys)" strokeWidth={2} dot={{ r: 2.5 }} isAnimationActive={false} />
              <Line name="Diastolic" type="monotone" dataKey="diastolic" stroke="#7ea6e8" strokeWidth={2} dot={{ r: 2.5 }} isAnimationActive={false} />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </section>

      <div className="grid gap-6 xl:grid-cols-[1.4fr_1fr]">
        <section className="space-y-3">
          {meds.map((m) => {
            const { before, after, delta } = beforeAfter(data, m, days)
            return (
              <article key={m.id} className="grid gap-4 bg-white p-5 shadow-depth-2 sm:grid-cols-[1fr_auto]">
                <div className="min-w-0">
                  <p className="flex items-center gap-2 font-extrabold">
                    <Pill className="size-4 shrink-0" /> {m.name}
                    <span className="bg-zinc-900 px-1.5 py-0.5 text-[10px] font-bold text-white uppercase">{m.change}</span>
                  </p>
                  <p className="mt-1 text-sm text-zinc-600">
                    {m.dose || "—"} · {m.date}
                    {m.person ? ` · ${m.person}` : ""}
                  </p>
                  {m.note && <p className="mt-1 text-xs text-zinc-500">{m.note}</p>}
                </div>
                <div className="flex items-center gap-5">
                  <div className="text-center">
                    <p className="text-[10px] font-bold tracking-wide text-zinc-500 uppercase">Before</p>
                    <p className="tabular text-lg font-black">{before ? `${before.sys}/${before.dia}` : "–"}</p>
                    <p className="text-[10px] text-zinc-500">{before?.n ?? 0} readings</p>
                  </div>
                  <div className="text-center">
                    <p className="text-[10px] font-bold tracking-wide text-zinc-500 uppercase">After</p>
                    <p className="tabular text-lg font-black">{after ? `${after.sys}/${after.dia}` : "–"}</p>
                    <p className="text-[10px] text-zinc-500">{after?.n ?? 0} readings</p>
                  </div>
                  <div className="min-w-16 text-center">
                    <p className="text-[10px] font-bold tracking-wide text-zinc-500 uppercase">Change</p>
                    {delta ? (
                      <p className="tabular text-lg">
                        <Delta value={delta.sys} />
                        <span className="text-zinc-400">/</span>
                        <span className="text-sm font-bold text-zinc-600">{delta.dia > 0 ? "+" : ""}{delta.dia}</span>
                      </p>
                    ) : (
                      <p className="text-xs text-zinc-500">Need readings on both sides</p>
                    )}
                  </div>
                  <button type="button" onClick={() => store(meds.filter((x) => x.id !== m.id))} className="p-1.5 text-zinc-500 hover:bg-red-50 hover:text-red-700" aria-label={`Delete ${m.name}`}>
                    <Trash2 className="size-4" />
                  </button>
                </div>
              </article>
            )
          })}
          {!meds.length && (
            <div className="bg-white p-8 text-center shadow-depth-2">
              <Pill className="mx-auto size-7" />
              <p className="mt-3 font-bold">No treatment changes yet</p>
              <p className="mt-1 text-sm text-zinc-500">Record when a medication starts, stops or changes dose to see its effect.</p>
              <button type="button" onClick={addDemo} disabled={!data.length} className="mt-4 h-10 border border-zinc-900 px-4 text-sm font-bold hover:bg-zinc-900 hover:text-white disabled:opacity-40">
                Add an example change
              </button>
            </div>
          )}
        </section>

        <form onSubmit={add} className="h-fit space-y-3 bg-white p-5 shadow-depth-2">
          <h2 className="flex items-center gap-2 font-bold">
            <Plus className="size-4" /> Record a change
          </h2>
          <div className="grid grid-cols-2 gap-3">
            <label className="text-xs font-semibold text-zinc-600">
              Date
              <input type="date" required value={form.date || lastDate} onChange={(e) => setForm({ ...form, date: e.target.value })} className={cn(field, "mt-1")} />
            </label>
            <label className="text-xs font-semibold text-zinc-600">
              Change
              <select value={form.change} onChange={(e) => setForm({ ...form, change: e.target.value as ChangeKind })} className={cn(field, "mt-1")}>
                {CHANGE_KINDS.map((k) => (
                  <option key={k}>{k}</option>
                ))}
              </select>
            </label>
          </div>
          <label className="block text-xs font-semibold text-zinc-600">
            Medication
            <input required placeholder="e.g. Amlodipine" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className={cn(field, "mt-1")} />
          </label>
          <label className="block text-xs font-semibold text-zinc-600">
            Dose
            <input placeholder="e.g. 5 mg once daily" value={form.dose} onChange={(e) => setForm({ ...form, dose: e.target.value })} className={cn(field, "mt-1")} />
          </label>
          {persons.length > 1 && (
            <label className="block text-xs font-semibold text-zinc-600">
              Person
              <select value={form.person} onChange={(e) => setForm({ ...form, person: e.target.value })} className={cn(field, "mt-1")}>
                <option value="">Everyone</option>
                {persons.map((p) => (
                  <option key={p} value={p}>
                    {p || "(no name)"}
                  </option>
                ))}
              </select>
            </label>
          )}
          <label className="block text-xs font-semibold text-zinc-600">
            Note
            <input placeholder="Prescribed by…, side effects…" value={form.note} onChange={(e) => setForm({ ...form, note: e.target.value })} className={cn(field, "mt-1")} />
          </label>
          <button type="submit" disabled={!form.name.trim()} className="h-10 w-full bg-zinc-900 text-sm font-bold text-white hover:bg-black disabled:opacity-40">
            Save change
          </button>
          <p className="text-[11px] text-zinc-500">Never change medication without your doctor. This log is for your appointments.</p>
        </form>
      </div>
    </div>
  )
}
