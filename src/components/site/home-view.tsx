"use client"

import { useEffect, useState } from "react"
import Image from "next/image"
import Link from "@/components/locale-link"
import { ArrowRight, ArrowUpRight, Info } from "lucide-react"
import { useI18n } from "@/lib/i18n"
import { cn } from "@/lib/utils"
import { readFile } from "@/lib/bp/parse"
import { averageCategory, daily, pair } from "@/lib/bp/analytics"
import { CATEGORY_STYLE, type Reading } from "@/lib/bp/types"
import { Topbar } from "./topbar"
import { SiteFooter } from "./site-footer"

const PILLAR_STYLE = [
  {
    hrefs: ["/dashboard/measure", "/dashboard/measure", "/dashboard/measure", "/dashboard/readings"],
    cta: "/dashboard/measure",
    card: "bg-[#0aa396] text-white",
    title: "text-white",
    blob: "fill-white/10",
    button: "text-[#0a8a7f] border-[#0a8a7f]",
  },
  {
    hrefs: ["/dashboard", "/dashboard", "/dashboard", "/dashboard"],
    cta: "/dashboard",
    card: "bg-[#ffcc00] text-[#1b1b3a]",
    title: "text-brand",
    blob: "fill-[#ffb800]/60",
    button: "text-[#d39a00] border-[#ffcc00]",
  },
  {
    hrefs: ["/dashboard/readings", "/dashboard/readings", "/dashboard/patients", "/dashboard/settings"],
    cta: "/dashboard/readings",
    card: "bg-brand text-white",
    title: "text-white",
    blob: "fill-white/[0.07]",
    button: "text-brand border-brand",
  },
]

const DATA_LINK = "font-bold text-crimson underline decoration-crimson/35 decoration-2 underline-offset-4 transition-colors hover:decoration-crimson"

function Blob({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 200 200" aria-hidden className={cn("pointer-events-none absolute -end-10 -bottom-12 size-64", className)}>
      <path
        d="M44.6,-62.3C57.3,-52.2,66.9,-38.6,72.4,-23.1C77.9,-7.6,79.3,9.8,73.3,24.4C67.3,39,53.9,50.8,39,59.7C24.1,68.6,7.7,74.6,-9.1,74.9C-25.9,75.2,-43.1,69.8,-55.7,58.6C-68.3,47.4,-76.3,30.4,-78.2,12.9C-80.1,-4.6,-75.9,-22.6,-66.2,-36.5C-56.5,-50.4,-41.3,-60.2,-26.2,-69.4C-11.1,-78.6,3.9,-87.2,17.5,-84.4C31.1,-81.6,31.9,-72.4,44.6,-62.3Z"
        transform="translate(100 100)"
      />
    </svg>
  )
}

/* computed from the bundled file with the same importer and analytics the dashboard uses */
function useSample() {
  const [rows, setRows] = useState<Reading[] | null>(null)
  useEffect(() => {
    fetch("/downloads/sample_readings.csv")
      .then((r) => r.blob())
      .then((b) => readFile(new File([b], "sample_readings.csv", { type: "text/csv" })))
      .then(({ good }) => setRows(good))
      .catch(() => setRows([]))
  }, [])
  return rows
}

function SampleStats() {
  const { t } = useI18n()
  const rows = useSample()
  const cat = rows ? averageCategory(rows) : null
  const stats = [
    { value: rows ? String(rows.length) : "–", label: t.stats.readings },
    { value: rows ? String(daily(rows).length) : "–", label: t.stats.days },
    { value: rows ? pair(rows) : "–", label: t.stats.average },
    { value: cat ?? "–", label: t.stats.category, dot: cat ? CATEGORY_STYLE[cat].hex : undefined },
  ]
  return (
    <section className="bg-white px-6 pt-20 pb-14 sm:px-10">
      <div className="mx-auto max-w-5xl">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 className="text-xl font-extrabold text-brand">{t.stats.title}</h2>
            <p className="mt-2 max-w-xl text-sm leading-6 text-zinc-600">{t.stats.intro}</p>
          </div>
          <Link href="/dashboard" className="inline-flex items-center gap-1.5 text-sm font-bold text-brand hover:underline">
            {t.hero.open} <ArrowRight className="size-4 rtl:rotate-180" />
          </Link>
        </div>
        <dl className="mt-8 grid grid-cols-2 gap-px overflow-hidden rounded-lg bg-zinc-200 shadow-depth-2 md:grid-cols-4">
          {stats.map((s) => (
            <div key={s.label} className="bg-white px-5 py-6">
              <dt className="text-xs font-bold tracking-wide text-zinc-500 uppercase">{s.label}</dt>
              <dd className="tabular mt-2 flex items-center gap-2 text-3xl font-black text-zinc-900">
                {s.dot && <span className="size-3 rounded-full" style={{ background: s.dot }} />}
                {s.value}
              </dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  )
}

export function HomeView() {
  const { t } = useI18n()
  return (
    <main className="flex min-h-screen flex-col bg-white">
      {/* Hero */}
      <section className="bg-crimson">
        <Topbar variant="hero" />
        <div className="flex flex-col items-center px-6 pt-10 pb-20">
          <Image src="/brand/bimster2.png" alt="Bimster" width={934} height={315} priority className="w-24 sm:w-28" />
          <p className="mt-3 text-[10px] font-semibold tracking-[0.35em] text-white/60 uppercase">{t.hero.tagline}</p>
        </div>
      </section>

      {/* Raised card overlapping the hero: care team + how data is handled */}
      <section className="relative z-10 -mt-8 px-6 sm:px-10">
        <div className="mx-auto grid max-w-5xl items-center gap-8 rounded-[4px] bg-[#e6e6e9] p-6 shadow-depth-3 ring-1 ring-black/5 sm:p-9 md:grid-cols-[0.9fr_1.1fr] md:gap-10">
          <Image
            src="/images/care-team.png"
            alt="A team of nurses and doctors smiling in a hospital ward"
            width={547}
            height={365}
            sizes="(min-width: 768px) 440px, 100vw"
            className="w-full rounded-[2px] object-cover shadow-depth-2"
          />
          <div>
            <h2 className="text-[1.6rem] leading-[1.15] font-black text-ink sm:text-[1.85rem]">{t.data.title}</h2>
            <p className="mt-4 text-[15.5px] leading-7 font-medium text-zinc-700">{t.data.body}</p>
            <ul className="mt-6 space-y-2.5 border-t border-black/10 pt-5 text-[15px] font-medium text-zinc-800">
              <li>
                {t.data.tryPre}{" "}
                <Link href="/dashboard" className={DATA_LINK}>
                  {t.data.tryLink}
                </Link>
              </li>
              <li>
                {t.data.dlPre}{" "}
                <a href="/downloads/sample_readings.csv" className={DATA_LINK}>
                  {t.data.dlCsv}
                </a>{" "}
                {t.data.dlAnd}{" "}
                <a href="/downloads/tension_device_test.ino" className={DATA_LINK}>
                  {t.data.dlIno}
                </a>
              </li>
              <li>
                {t.data.morePre}{" "}
                <Link href="/privacy" className={cn(DATA_LINK, "inline-flex items-center gap-1")}>
                  {t.data.moreLink} <ArrowUpRight className="size-4 rtl:-scale-x-100" aria-hidden />
                </Link>
              </li>
            </ul>
          </div>
        </div>
      </section>

      <SampleStats />

      {/* Pipeline */}
      <section className="px-6 py-16 sm:px-10">
        <div className="mx-auto max-w-5xl">
          <h2 className="text-xl font-extrabold text-brand">{t.pipeline.title}</h2>
          <p className="mt-2 text-sm text-zinc-600">{t.pipeline.intro}</p>
          <ol className="mt-8 grid gap-4 sm:grid-cols-3 lg:grid-cols-6">
            {t.pipeline.steps.map((s, i) => (
              <li key={s.name} className="relative rounded-lg bg-white p-4 shadow-depth-1 transition duration-200 hover:-translate-y-1 hover:shadow-depth-2">
                <span className="tabular flex size-7 items-center justify-center rounded-full bg-gradient-to-br from-brand-bright to-brand text-xs font-black text-white shadow-depth-1">{i + 1}</span>
                <p className="mt-3 font-extrabold text-zinc-900">{s.name}</p>
                <p className="mt-1 text-xs leading-5 text-zinc-500">{s.text}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* Pillars */}
      <section className="bg-[#f4f4f5] px-6 py-20 sm:px-10">
        <div className="mx-auto max-w-5xl">
          <h2 className="mx-auto max-w-2xl text-center text-2xl font-extrabold text-brand sm:text-[1.7rem]">{t.pillars.heading}</h2>
          <div className="mt-14 grid gap-12 md:grid-cols-3 md:gap-7">
            {t.pillars.items.map((p, i) => {
              const s = PILLAR_STYLE[i]
              return (
                <article key={p.title} className={cn("relative flex flex-col rounded-sm px-7 pt-7 pb-16 shadow-depth-3 transition duration-300 hover:-translate-y-1.5", s.card)}>
                  <div className="absolute inset-0 overflow-hidden rounded-sm">
                    <Blob className={s.blob} />
                  </div>
                  <h3 className={cn("relative text-center text-xl font-extrabold", s.title)}>{p.title}</h3>
                  <p className="relative mt-5 text-[15px] leading-6 font-semibold">{p.body}</p>
                  <p className="relative mt-6 text-[15px] font-extrabold">{t.pillars.discover}</p>
                  <ul className="relative mt-2 list-disc space-y-1 ps- text-[15px] font-semibold">
                    {p.links.map((label, j) => (
                      <li key={label}>
                        <Link href={s.hrefs[j]} className="underline decoration-1 underline-offset-[5px] hover:decoration-2">
                          {label}
                        </Link>
                      </li>
                    ))}
                  </ul>
                  <Link
                    href={s.cta}
                    className={cn("absolute end-5 -bottom-4 border bg-white px-5 py-2 text-[15px] font-extrabold shadow-sm transition-transform hover:-translate-y-0.5", s.button)}
                  >
                    {p.cta}
                  </Link>
                </article>
              )
            })}
          </div>
        </div>
      </section>

      {/* Medical notice */}
      <section className="px-6 py-10 sm:px-10">
        <p className="mx-auto flex max-w-3xl items-start gap-3 text-sm leading-6 text-zinc-600">
          <Info className="mt-0.5 size-4 shrink-0 text-brand" />
          {t.notice}
        </p>
      </section>

      <SiteFooter />
    </main>
  )
}
