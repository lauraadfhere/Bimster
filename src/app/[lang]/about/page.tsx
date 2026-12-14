import type { Metadata } from "next"
import { DEFAULT_LOCALE, isLocale } from "@/lib/i18n/config"
import { localeMetadata } from "@/lib/i18n/seo"
import Link from "@/components/locale-link"
import { Topbar } from "@/components/site/topbar"
import { SiteFooter } from "@/components/site/site-footer"

const META = {
  title: "About",
  description: "Bimster collects blood-pressure readings from a device or a file, turns them into findings and exports an Excel workbook.",
}

export async function generateMetadata({ params }: PageProps<"/[lang]/about">): Promise<Metadata> {
  const { lang } = await params
  return localeMetadata(isLocale(lang) ? lang : DEFAULT_LOCALE, "/about", META)
}

const FACTS = [
  ["4", "ways in: Bluetooth, USB, simulation, file"],
  ["6", "AHA/ACC categories, Low to Severe"],
  ["3", "workbook sheets: Readings, Summary, Daily"],
  ["0", "readings uploaded in demo mode"],
]

export default function AboutPage() {
  return (
    <div className="flex min-h-dvh flex-col bg-white">
      <Topbar />
      <main>
        <div className="border-b bg-background">
          <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6">
            <h1 className="text-3xl font-black tracking-[-0.02em] text-brand-deep md:text-4xl">About Bimster</h1>
            <p className="mt-3 max-w-2xl text-muted-foreground">
              A small platform that collects blood-pressure readings from a device or a file, records when each was
              taken, turns them into findings and exports an Excel workbook.
            </p>
          </div>
        </div>
        <div className="mx-auto max-w-4xl space-y-12 px-4 py-12 sm:px-6">
          <dl className="grid grid-cols-2 gap-px overflow-hidden rounded-xl border bg-border md:grid-cols-4">
            {FACTS.map(([n, label]) => (
              <div key={label} className="bg-white p-5">
                <dt className="tabular text-3xl font-black text-brand">{n}</dt>
                <dd className="mt-1 text-sm text-muted-foreground">{label}</dd>
              </div>
            ))}
          </dl>
          <section className="space-y-3">
            <h2 className="text-xl font-black text-brand-deep">Who it is for</h2>
            <p className="text-sm leading-7 text-muted-foreground">
              Households tracking one or two people at home, morning and evening, and clinicians following a cohort of
              patients between visits. Both see the same analysis: averages, morning against evening, a daily trend,
              categories, the highest reading, and the last 7 days against the 7 before.
            </p>
          </section>
          <section className="space-y-3">
            <h2 className="text-xl font-black text-brand-deep">What it is not</h2>
            <p className="text-sm leading-7 text-muted-foreground">
              Bimster is not a medical device and does not diagnose. For health use, choose a validated, automatic,
              upper-arm cuff. The USB test sketch sends invented values; a home-built sensor must never be used to judge
              anyone’s health.
            </p>
          </section>
          <p className="text-sm text-muted-foreground">
            Start with the{" "}
            <Link href="/dashboard" className="font-semibold text-brand underline">dashboard</Link> or read the{" "}
            <Link href="/support" className="font-semibold text-brand underline">guide</Link>.
          </p>
        </div>
      </main>
      <SiteFooter />
    </div>
  )
}
