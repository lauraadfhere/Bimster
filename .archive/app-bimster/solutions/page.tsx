import type { Metadata } from "next"
import Link from "next/link"
import { ArrowRight, FileSpreadsheet, HeartPulse, House, Stethoscope, Upload } from "lucide-react"

export const metadata: Metadata = {
  title: "Solutions",
  description: "Bimster for households tracking their own readings and for clinics watching a whole cohort.",
}

export default function SolutionsPage() {
  return (
    <main className="bg-background">
      <div className="border-b bg-white">
        <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6">
          <h1 className="text-3xl font-black tracking-[-0.02em] md:text-4xl">Solutions</h1>
          <p className="mt-3 max-w-2xl text-muted-foreground">
            The same readings platform, seen from the kitchen table and from the practice.
          </p>
        </div>
      </div>

      <section id="home" className="scroll-mt-28 border-b">
        <div className="mx-auto grid max-w-7xl items-center gap-10 px-4 py-16 sm:px-6 lg:grid-cols-2">
          <div>
            <div className="grid size-12 place-items-center rounded-xl bg-brand/10 text-brand">
              <House className="size-6" />
            </div>
            <h2 className="mt-5 text-2xl font-black tracking-[-0.02em] md:text-3xl">For the home</h2>
            <p className="mt-3 leading-7 text-muted-foreground">
              You measure at the same times each day; Bimster keeps the record. Nothing is uploaded in demo mode — real
              readings stay in the browser until you connect the backend or export them.
            </p>
            <ul className="mt-6 space-y-3">
              {(
                [
                  [HeartPulse, "Connect a Bluetooth monitor or USB board, or import a file"],
                  [FileSpreadsheet, "Averages, categories and morning/evening comparisons"],
                  [Upload, "Export an Excel workbook for your next appointment"],
                ] as [typeof HeartPulse, string][]
              ).map(([Icon, text]) => (
                <li key={text} className="flex items-center gap-3 text-sm font-medium">
                  <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-accent text-brand">
                    <Icon className="size-4" />
                  </span>
                  {text}
                </li>
              ))}
            </ul>
            <Link
              href="/dashboard"
              className="mt-8 inline-flex h-11 items-center gap-2 rounded-lg bg-brand px-6 text-sm font-bold text-white hover:bg-brand/90"
            >
              Open the dashboard <ArrowRight className="size-4" />
            </Link>
          </div>
          <div className="rounded-2xl border bg-white p-6 shadow-sm">
            <p className="text-sm font-semibold text-muted-foreground">A morning routine</p>
            <ol className="mt-4 space-y-4">
              {[
                "Rest quietly for five minutes — no caffeine or exercise for thirty.",
                "Cuff on the bare upper arm, arm supported at heart level.",
                "Take two readings one minute apart, without talking.",
                "Repeat at the same times each day; Buriet keeps the trend.",
              ].map((s, i) => (
                <li key={i} className="flex gap-4">
                  <span className="grid size-7 shrink-0 place-items-center rounded-full bg-brand text-xs font-black text-white">
                    {i + 1}
                  </span>
                  <p className="pt-0.5 text-sm leading-6">{s}</p>
                </li>
              ))}
            </ol>
          </div>
        </div>
      </section>

      <section id="clinics" className="scroll-mt-28">
        <div className="mx-auto grid max-w-7xl items-center gap-10 px-4 py-16 sm:px-6 lg:grid-cols-2">
          <div className="rounded-2xl border bg-white p-6 shadow-sm lg:order-1">
            <p className="text-sm font-semibold text-muted-foreground">The cohort card</p>
            <ul className="mt-4 space-y-3">
              {[
                "Latest average and its category at a glance",
                "Trend vs the previous week, per patient",
                "Severe readings surfaced immediately, never averaged away",
                "Test data marked and kept apart from real readings",
              ].map((t) => (
                <li key={t} className="flex gap-3 text-sm leading-6">
                  <span className="mt-2 size-1.5 shrink-0 rounded-full bg-brand" />
                  {t}
                </li>
              ))}
            </ul>
          </div>
          <div className="lg:order-2">
            <div className="grid size-12 place-items-center rounded-xl bg-brand/10 text-brand">
              <Stethoscope className="size-6" />
            </div>
            <h2 className="mt-5 text-2xl font-black tracking-[-0.02em] md:text-3xl">For professionals</h2>
            <p className="mt-3 leading-7 text-muted-foreground">
              A clinician view of every connected patient: six invented patients ship with the demo so you can judge the
              workflow before anyone’s real data is involved.
            </p>
            <p className="mt-3 leading-7 text-muted-foreground">
              With the Parse backend connected, readings are owned by each patient account and readable by the clinician
              role — the schema ships in <code className="rounded bg-muted px-1.5 py-0.5 font-mono text-xs">backend/schema.json</code>.
            </p>
            <Link
              href="/dashboard/patients"
              className="mt-8 inline-flex h-11 items-center gap-2 rounded-lg bg-brand px-6 text-sm font-bold text-white hover:bg-brand/90"
            >
              View the demo cohort <ArrowRight className="size-4" />
            </Link>
          </div>
        </div>
      </section>
    </main>
  )
}
