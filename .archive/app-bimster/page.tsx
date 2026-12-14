import type { Metadata } from "next"
import Link from "next/link"
import { ArrowUpRight, FileUp, HeartPulse, LayoutDashboard, MonitorSmartphone, Stethoscope, Table2 } from "lucide-react"

export const metadata: Metadata = {
  title: "Bimster — blood-pressure monitoring for the clinic and the home",
  description:
    "Blood-pressure readings from a monitor or a file in, analysis and an Excel workbook out. Home tracking for households and a cohort view for clinics.",
}

function SectionTitle({ children }: { children: React.ReactNode }) {
  return <h2 className="mt-12 border-b-2 border-brand pb-2 text-xl font-bold text-brand-deep">{children}</h2>
}

function Row({
  icon: Icon,
  name,
  desc,
  href,
  action = "Open",
}: {
  icon: typeof LayoutDashboard
  name: string
  desc: string
  href: string
  action?: string
}) {
  return (
    <div className="flex items-start gap-5 rounded-xl border bg-white p-6 shadow-sm">
      <div className="grid size-12 shrink-0 place-items-center rounded-full bg-accent text-brand">
        <Icon className="size-6" />
      </div>
      <div className="min-w-0 flex-1">
        <h3 className="font-bold">{name}</h3>
        <p className="mt-1.5 text-sm leading-6 text-muted-foreground">{desc}</p>
      </div>
      <Link
        href={href}
        className="inline-flex h-10 shrink-0 items-center gap-2 rounded-lg bg-brand px-5 text-sm font-bold text-white transition-colors hover:bg-brand/90"
      >
        {action} <ArrowUpRight className="size-4" />
      </Link>
    </div>
  )
}

export default function HomePage() {
  return (
    <main className="bg-white">
      <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6">
        <h1 className="text-3xl font-black tracking-[-0.02em] text-brand-deep md:text-4xl">
          Bimster — monitoring solutions for the clinic and the home
        </h1>
        <p className="mt-3 text-muted-foreground">
          Blood-pressure readings from a monitor or a file in, analysis and an Excel workbook out. The platform collects
          each measurement with its time, turns it into findings, and keeps test data apart from real readings.
        </p>

        <SectionTitle>The platform</SectionTitle>
        <div className="mt-8 space-y-6">
          <Row
            icon={LayoutDashboard}
            name="Dashboard"
            desc="Averages, daily trends, morning vs evening, weekly comparisons and per-category counts — the patient's picture at a glance."
            href="/dashboard"
          />
          <Row
            icon={HeartPulse}
            name="Measure"
            desc="Pair a standard Bluetooth monitor or a USB board, or run the built-in simulation: 14 days of packets decoded by the same code a real monitor uses."
            href="/dashboard/measure"
          />
          <Row
            icon={Table2}
            name="Readings & export"
            desc="Import CSV, Excel or Markdown files, filter by person, and export a workbook with Readings, Summary and Daily sheets — live Excel formulas included."
            href="/dashboard/readings"
          />
          <Row
            icon={Stethoscope}
            name="Patient cohort"
            desc="The clinician view: one card per patient with latest average, category and trend. Ships with six invented patients for evaluation."
            href="/dashboard/patients"
          />
        </div>

        <SectionTitle>Devices & software</SectionTitle>
        <div className="mt-8 space-y-6">
          <Row
            icon={MonitorSmartphone}
            name="Bimster monitors"
            desc="Validated, automatic, upper-arm cuffs for the home and the ward, plus the B-H1 hub for remote monitoring."
            href="/devices"
            action="Browse"
          />
          <Row
            icon={FileUp}
            name="Software & files"
            desc="The device test sketch, sample readings and the example workbook — everything needed to exercise the platform."
            href="/downloads"
            action="Download"
          />
        </div>

        <p className="mt-8 text-sm text-brand">
          * No account is needed —{" "}
          <Link href="/dashboard" className="font-bold underline">
            open the dashboard
          </Link>{" "}
          and the demonstration cohort is already loaded. Real readings are kept in your browser until you connect the
          backend.
        </p>
      </div>
    </main>
  )
}
