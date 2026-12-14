"use client"

import { useEffect, useMemo, useState } from "react"
import { CalendarX, HeartHandshake, ShieldCheck, ShieldOff, Siren, Trash2, UserPlus } from "lucide-react"
import { toast } from "sonner"
import { useReadings } from "@/components/providers/readings-provider"
import { EMAIL_RE } from "@/lib/alerts"
import { loadCaregivers, missedSlots, notifyCaregiversMissed, saveCaregivers, VERY_HIGH, type Caregiver } from "@/lib/care"
import { cn } from "@/lib/utils"
import { Switch } from "@/components/ui/switch"

const field = "h-10 w-full border border-zinc-300 bg-white px-3 text-sm outline-none focus:border-zinc-900"
const RELATIONS = ["Daughter", "Son", "Partner", "Parent", "Sibling", "Carer", "Friend", "Other"]

export default function CaregiversPage() {
  const { data, user } = useReadings()
  const [list, setList] = useState<Caregiver[]>([])
  const [form, setForm] = useState({ name: "", email: "", relation: RELATIONS[0] })
  const [now, setNow] = useState<Date | null>(null)

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- caregiver list lives in localStorage; the clock is browser-only
    setList(loadCaregivers())
    setNow(new Date())
  }, [])

  const store = (next: Caregiver[]) => {
    saveCaregivers(next)
    setList(next)
  }
  const patch = (id: string, p: Partial<Caregiver>) => store(list.map((c) => (c.id === id ? { ...c, ...p } : c)))

  const add = (e: React.FormEvent) => {
    e.preventDefault()
    const email = form.email.trim().toLowerCase()
    if (!EMAIL_RE.test(email)) return toast.error("Enter a valid email address.")
    if (list.some((c) => c.email === email)) return toast.error("Already added.")
    if (list.length >= 3) return toast.error("Up to 3 family members or caregivers.")
    store([...list, { id: crypto.randomUUID(), name: form.name.trim(), email, relation: form.relation, consentAt: null, notifyHigh: true, notifyMissed: true }])
    setForm({ name: "", email: "", relation: RELATIONS[0] })
  }

  const missed = useMemo(() => (now ? missedSlots(data, now) : []), [data, now])
  const veryHigh = useMemo(() => data.filter(VERY_HIGH).slice(-3), [data])
  const patient = user?.name || data.at(-1)?.person || "Your family member"

  const remind = async () => {
    const res = await notifyCaregiversMissed(missed, patient)
    if (!res) return toast.info("Nothing new to send — no consenting caregiver, or these slots were already reported.")
    toast[res.status === "failed" ? "error" : "success"](res.status === "sent" ? "Reminder emailed" : res.status === "preview" ? "Reminder composed (preview — email provider not configured)" : res.error || "Failed")
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-black tracking-[-0.02em]">Family &amp; caregivers</h1>
        <p className="mt-1 max-w-2xl text-sm text-zinc-500">
          Let up to 3 people you trust know about missed or very high readings. Nothing is sent to anyone until you give permission, and you can withdraw it at any time.
        </p>
      </div>

      <div className="grid gap-6 xl:grid-cols-[1.4fr_1fr]">
        <section className="space-y-3">
          {list.map((c) => (
            <article key={c.id} className="bg-white shadow-depth-2">
              <div className="flex flex-wrap items-center gap-4 p-5">
                <span className="flex size-11 items-center justify-center bg-zinc-900 text-sm font-black text-white">
                  {(c.name || c.email)[0].toUpperCase()}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="font-extrabold">
                    {c.name || c.email} <span className="text-xs font-semibold text-zinc-500">· {c.relation}</span>
                  </p>
                  <p className="truncate text-sm text-zinc-500">{c.email}</p>
                </div>
                <button type="button" onClick={() => store(list.filter((x) => x.id !== c.id))} className="p-1.5 text-zinc-500 hover:bg-red-50 hover:text-red-700" aria-label={`Remove ${c.email}`}>
                  <Trash2 className="size-4" />
                </button>
              </div>
              <div className={cn("flex flex-wrap items-center gap-3 border-t px-5 py-3", c.consentAt ? "bg-emerald-50" : "bg-amber-50")}>
                {c.consentAt ? <ShieldCheck className="size-4 text-emerald-700" /> : <ShieldOff className="size-4 text-amber-700" />}
                <p className="flex-1 text-xs font-semibold">
                  {c.consentAt ? `You allowed sharing on ${c.consentAt.slice(0, 10)}.` : "Not allowed yet — no alert will be sent to this person."}
                </p>
                <button
                  type="button"
                  onClick={() => patch(c.id, { consentAt: c.consentAt ? null : new Date().toISOString() })}
                  className={cn("h-8 px-3 text-xs font-bold", c.consentAt ? "border border-zinc-300 bg-white hover:border-zinc-900" : "bg-zinc-900 text-white hover:bg-black")}
                >
                  {c.consentAt ? "Withdraw permission" : "I give permission"}
                </button>
              </div>
              <div className={cn("grid gap-px bg-zinc-200 sm:grid-cols-2", !c.consentAt && "opacity-50")}>
                <label className="flex items-center justify-between gap-3 bg-white px-5 py-3 text-sm">
                  <span className="flex items-center gap-2 font-semibold">
                    <Siren className="size-4" /> Very high readings
                  </span>
                  <Switch checked={c.notifyHigh} onCheckedChange={(v) => patch(c.id, { notifyHigh: v })} disabled={!c.consentAt} />
                </label>
                <label className="flex items-center justify-between gap-3 bg-white px-5 py-3 text-sm">
                  <span className="flex items-center gap-2 font-semibold">
                    <CalendarX className="size-4" /> Missed readings
                  </span>
                  <Switch checked={c.notifyMissed} onCheckedChange={(v) => patch(c.id, { notifyMissed: v })} disabled={!c.consentAt} />
                </label>
              </div>
            </article>
          ))}
          {!list.length && (
            <div className="bg-white p-8 text-center shadow-depth-2">
              <HeartHandshake className="mx-auto size-7" />
              <p className="mt-3 font-bold">No one added yet</p>
              <p className="mt-1 text-sm text-zinc-500">Add a family member or caregiver on the right.</p>
            </div>
          )}
        </section>

        <div className="space-y-6">
          <form onSubmit={add} className="space-y-3 bg-white p-5 shadow-depth-2">
            <h2 className="flex items-center gap-2 font-bold">
              <UserPlus className="size-4" /> Add someone
            </h2>
            <input placeholder="Name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className={field} />
            <input type="email" required placeholder="Email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className={field} />
            <select value={form.relation} onChange={(e) => setForm({ ...form, relation: e.target.value })} className={field}>
              {RELATIONS.map((r) => (
                <option key={r}>{r}</option>
              ))}
            </select>
            <button type="submit" className="h-10 w-full bg-zinc-900 text-sm font-bold text-white hover:bg-black">
              Add
            </button>
          </form>

          <section className="bg-white p-5 shadow-depth-2">
            <h2 className="font-bold">What they would hear about</h2>
            <ul className="mt-3 space-y-2 text-sm">
              <li className="flex gap-2">
                <Siren className="mt-0.5 size-4 shrink-0" />
                <span>
                  <span className="font-semibold">Very high:</span> above 180/120, sent the moment a device reading arrives.
                  {veryHigh.length ? ` ${veryHigh.length} recent reading(s) qualify.` : ""}
                </span>
              </li>
              <li className="flex gap-2">
                <CalendarX className="mt-0.5 size-4 shrink-0" />
                <span>
                  <span className="font-semibold">Missed:</span> no morning reading by 12:00 or evening reading by 23:00.
                  {missed.length ? ` Now missing: ${missed.map((m) => `${m.date} ${m.slot}`).join(", ")}.` : " Nothing missed right now."}
                </span>
              </li>
            </ul>
            <button type="button" onClick={remind} disabled={!missed.length} className="mt-4 h-10 w-full border border-zinc-900 text-sm font-bold hover:bg-zinc-900 hover:text-white disabled:opacity-40">
              Send missed-reading reminder now
            </button>
          </section>
        </div>
      </div>
    </div>
  )
}
