"use client"

import Link from "@/components/locale-link"
import { Activity, ArrowRight, BarChart3, BookOpen, ChevronRight, FileText, Link2, Users, type LucideIcon } from "lucide-react"
import { useReadings } from "@/components/providers/readings-provider"
import { VitalsRecord } from "@/components/dashboard/vitals-record"

interface Tile {
  href: string
  icon: LucideIcon
  title: string
  text: string
}

const PRIMARY: Tile[] = [
  { href: "/dashboard/measure", icon: Link2, title: "Link device", text: "Pair a Bluetooth monitor or open a USB board." },
  { href: "/dashboard", icon: BarChart3, title: "Analytics", text: "Averages, trends and categories for every reading." },
  { href: "/dashboard/patients", icon: Users, title: "Users", text: "Patients and the two simulation files." },
  { href: "/support", icon: BookOpen, title: "Guidelines", text: "Measuring correctly, categories and troubleshooting." },
]

const TOOLS: Tile[] = [
  { href: "/dashboard/simulation", icon: Activity, title: "Simulation", text: "Replay Peterson or Jackobe through the alert engine." },
  { href: "/dashboard/report", icon: FileText, title: "Doctor report", text: "One page for the appointment, ready as PDF." },
]

export default function StartPage() {
  const { user, data, backendInfo } = useReadings()
  const first = user?.name.split(" ")[0]
  const synced = backendInfo.live && user
  return (
    <div className="mx-auto max-w-5xl space-y-10">
      <header className="flex flex-col gap-4 border-b border-zinc-200 pb-6 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-[1.75rem] leading-tight font-black text-ink sm:text-[2rem]">{first ? `Welcome, ${first}` : "Welcome to Bimster"}</h1>
          <p className="mt-1.5 max-w-xl text-[15px] leading-6 text-muted-foreground">Choose where to start.</p>
        </div>
        <dl className="flex gap-6 text-sm">
          <div>
            <dt className="text-muted-foreground">Readings</dt>
            <dd className="bm-figure text-lg font-extrabold text-ink">{data.length}</dd>
          </div>
          <div>
            <dt className="text-muted-foreground">Storage</dt>
            <dd className="flex items-center gap-1.5 text-[15px] leading-7 font-bold text-ink">
              <span className={`size-2 rounded-full ${synced ? "bg-emerald-600" : "bg-steel"}`} />
              {synced ? "Parse account" : "This browser"}
            </dd>
          </div>
        </dl>
      </header>

      <section aria-labelledby="start-main">
        <h2 id="start-main" className="mb-4 text-lg font-extrabold text-ink">Start here</h2>
        <ul className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
          {PRIMARY.map((t) => (
            <li key={t.href}>
              <Link
                href={t.href}
                className="group flex h-full flex-col rounded-xl bg-white p-4 shadow-depth-1 sm:p-5 ring-1 ring-zinc-200 transition-[box-shadow,ring-color] duration-200 hover:shadow-depth-2 hover:ring-ink focus-visible:outline-2 focus-visible:outline-offset-2"
              >
                <span className="grid size-11 place-items-center rounded-lg bg-ink text-white transition-colors group-hover:bg-crimson">
                  <t.icon className="size-5" strokeWidth={2} />
                </span>
                <span className="mt-5 text-base font-extrabold text-ink">{t.title}</span>
                <span className="mt-1 flex-1 text-sm leading-5 text-muted-foreground">{t.text}</span>
                <span className="mt-5 inline-flex items-center gap-1.5 text-sm font-bold text-ink group-hover:text-crimson">
                  Open
                  <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5 rtl:rotate-180" />
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <VitalsRecord />

      <section aria-labelledby="start-tools">
        <h2 id="start-tools" className="mb-4 text-lg font-extrabold text-ink">Tools</h2>
        <ul className="divide-y divide-zinc-200 overflow-hidden rounded-xl bg-white shadow-depth-1 ring-1 ring-zinc-200">
          {TOOLS.map((t) => (
            <li key={t.href}>
              <Link href={t.href} className="group flex items-center gap-4 px-5 py-4 transition-colors hover:bg-zinc-50 focus-visible:outline-2 focus-visible:-outline-offset-2">
                <span className="grid size-10 shrink-0 place-items-center rounded-lg bg-ink text-white transition-colors group-hover:bg-crimson">
                  <t.icon className="size-[18px]" strokeWidth={2} />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-[15px] font-extrabold text-ink">{t.title}</span>
                  <span className="block text-sm leading-5 text-muted-foreground">{t.text}</span>
                </span>
                <ChevronRight className="size-5 shrink-0 text-zinc-400 transition group-hover:translate-x-0.5 group-hover:text-crimson rtl:rotate-180" />
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </div>
  )
}
