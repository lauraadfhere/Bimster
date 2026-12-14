"use client"

import Link from "@/components/locale-link"
import { ArrowRight } from "lucide-react"
import { Line, LineChart, ResponsiveContainer, YAxis } from "recharts"
import { useReadings } from "@/components/providers/readings-provider"
import { averageCategory, daily, pair } from "@/lib/bp/analytics"
import { CATEGORY_STYLE, type Reading } from "@/lib/bp/types"
import { Card, CardContent } from "@/components/ui/card"
import { cn } from "@/lib/utils"

function initials(name: string) {
  return name
    .split(/\s+/)
    .map((w) => w[0])
    .slice(0, 2)
    .join("")
    .toUpperCase()
}

export function PatientsGrid() {
  const { data, persons, setPerson, hydrated } = useReadings()
  if (!hydrated)
    return (
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {Array.from({ length: 6 }).map((_, i) => (
          <div key={i} className="h-52 animate-pulse rounded-xl border bg-white" />
        ))}
      </div>
    )

  const byPerson = new Map<string, Reading[]>()
  persons.forEach((p) => byPerson.set(p, data.filter((r) => r.person === p)))

  return (
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
      {persons.map((name) => {
        const list = byPerson.get(name) || []
        const days = daily(list)
        const cat = averageCategory(list)
        const severe = list.filter((r) => r.cat === "Severe").length
        return (
          <button
            key={name || "(none)"}
            onClick={() => setPerson(name)}
            className="group rounded-xl bg-white text-start shadow-depth-2 transition hover:-translate-y-0.5 hover:shadow-depth-3"
          >
            <Card className="border-0 ring-0">
              <CardContent className="pt-5">
                <div className="flex items-center gap-3">
                  <span className="grid size-10 shrink-0 place-items-center rounded-full bg-brand/10 text-sm font-black text-brand">
                    {initials(name || "?")}
                  </span>
                  <div className="min-w-0">
                    <p className="truncate font-bold">{name || "(no name)"}</p>
                    <p className="text-xs text-muted-foreground">
                      {list.length} readings · {days.length} day(s)
                    </p>
                  </div>
                  {cat && (
                    <span className={cn("ms-auto inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-bold", CATEGORY_STYLE[cat].text, "bg-muted")}>
                      <span className={cn("size-2 rounded-full", CATEGORY_STYLE[cat].dot)} />
                      {cat}
                    </span>
                  )}
                </div>
                <div className="mt-4 h-16">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={days} margin={{ top: 4, bottom: 0, left: 0, right: 0 }}>
                      <YAxis domain={["dataMin - 8", "dataMax + 8"]} hide />
                      <Line type="monotone" dataKey="sys" stroke="var(--sys)" strokeWidth={2} dot={false} isAnimationActive={false} />
                      <Line type="monotone" dataKey="dia" stroke="var(--dia)" strokeWidth={2} dot={false} isAnimationActive={false} />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
                <div className="mt-4 flex items-center justify-between">
                  <div>
                    <p className="tabular text-2xl font-extrabold">{pair(list)}</p>
                    <p className="text-xs text-muted-foreground">
                      average mm Hg{severe ? ` · ${severe} severe` : ""}
                    </p>
                  </div>
                  <span className="inline-flex items-center gap-1 text-xs font-bold text-brand group-hover:underline">
                    View <ArrowRight className="size-3.5" />
                  </span>
                </div>
              </CardContent>
            </Card>
          </button>
        )
      })}
      {!persons.length && (
        <Card className="sm:col-span-2 xl:col-span-3">
          <CardContent className="py-16 text-center">
            <p className="text-muted-foreground">No patients in this view yet.</p>
            <Link href="/dashboard/measure" className="mt-2 inline-block text-sm font-bold text-brand hover:underline">
              Connect a device or run the simulation
            </Link>
          </CardContent>
        </Card>
      )}
    </div>
  )
}
