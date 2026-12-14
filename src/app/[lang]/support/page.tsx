import type { Metadata } from "next"
import { DEFAULT_LOCALE, isLocale } from "@/lib/i18n/config"
import { localeMetadata } from "@/lib/i18n/seo"
import Link from "@/components/locale-link"
import { Topbar } from "@/components/site/topbar"
import { SiteFooter } from "@/components/site/site-footer"
import { TriangleAlert } from "lucide-react"

const META = {
  title: "Support guide",
  description: "Measuring correctly, connecting a monitor, importing files and troubleshooting on the Bimster platform.",
}

export async function generateMetadata({ params }: PageProps<"/[lang]/support">): Promise<Metadata> {
  const { lang } = await params
  return localeMetadata(isLocale(lang) ? lang : DEFAULT_LOCALE, "/support", META)
}

function H2({ id, children }: { id?: string; children: React.ReactNode }) {
  return (
    <h2 id={id} className="scroll-mt-24 text-xl font-black tracking-[-0.02em] text-brand-deep">
      {children}
    </h2>
  )
}

function Table({ head, rows }: { head: string[]; rows: string[][] }) {
  return (
    <div className="overflow-x-auto rounded-xl border">
      <table className="w-full border-collapse text-sm">
        <thead>
          <tr className="bg-muted">
            {head.map((h) => (
              <th key={h} className="px-4 py-2.5 text-start font-bold whitespace-nowrap">
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={i} className="border-t">
              {r.map((c, j) => (
                <td key={j} className="px-4 py-2.5 align-top text-muted-foreground first:font-medium first:text-foreground">
                  {c}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

export default function SupportPage() {
  return (
    <div className="flex min-h-dvh flex-col bg-white">
    <Topbar />
    <main className="bg-white">
      <div className="border-b bg-background">
        <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6">
          <h1 className="text-3xl font-black tracking-[-0.02em] text-brand-deep md:text-4xl">Support guide</h1>
          <p className="mt-3 max-w-2xl text-muted-foreground">
            How Bimster collects readings and what it does with them. For anything unresolved, the files this guide mentions
            are at the bottom of this page.
          </p>
        </div>
      </div>

      <div className="mx-auto max-w-4xl space-y-14 px-4 py-12 sm:px-6">
        <section id="connection" className="scroll-mt-24 space-y-4">
          <H2>Which connection to use</H2>
          <Table
            head={["Your device", "Use", "Works in"]}
            rows={[
              ["Bluetooth upper-arm monitor with the standard Blood Pressure service", "Connect Bluetooth monitor (recommended)", "Chrome or Edge on a computer or Android"],
              ["Arduino, ESP32 or other board on a cable", "Connect USB device", "Chrome or Edge on a computer; recent desktop Firefox also supports USB serial"],
              ["No device yet", "Start simulation", "Any current browser"],
              ["Monitor with only its own app", "Export a CSV from that app, then Import", "Any current browser"],
            ]}
          />
          <p className="text-sm leading-6 text-muted-foreground">
            Safari, iPhone and iPad cannot connect to Bluetooth devices from a web page. Some monitors use a private
            protocol; check the manual for “Blood Pressure Profile” or “BLS” (service 0x1810). For health use, choose a{" "}
            <strong>validated, automatic, upper-arm cuff</strong> — wrist and finger monitors are not recommended.
          </p>
        </section>

        <section id="measuring" className="scroll-mt-24 space-y-4">
          <H2>Measuring</H2>
          <ol className="list-decimal space-y-2 ps- text-sm leading-6 text-muted-foreground marker:font-bold marker:text-brand">
            <li>Do not smoke, drink caffeine or exercise for 30 minutes before. Empty your bladder.</li>
            <li>Rest quietly for at least 5 minutes.</li>
            <li>Sit with the cuff on the bare upper arm, arm supported at heart level. Do not talk.</li>
            <li>Take two readings one minute apart.</li>
            <li>Repeat at the same times each day — for example morning and evening.</li>
          </ol>
          <p className="text-sm text-muted-foreground">
            Source:{" "}
            <a className="font-semibold text-brand underline" href="https://www.heart.org/en/health-topics/high-blood-pressure/understanding-blood-pressure-readings/monitoring-your-blood-pressure-at-home" rel="noreferrer">
              American Heart Association, home monitoring
            </a>
            .
          </p>
        </section>

        <section id="bluetooth" className="scroll-mt-24 space-y-4">
          <H2>Connect a Bluetooth monitor</H2>
          <ol className="list-decimal space-y-2 ps- text-sm leading-6 text-muted-foreground marker:font-bold marker:text-brand">
            <li>Turn on the computer’s Bluetooth and put the monitor in pairing mode (see its manual).</li>
            <li>Type a name or ID in the Person field.</li>
            <li>Press Connect Bluetooth monitor and pick it from the list.</li>
            <li>Start the measurement on the monitor. The page receives the result; it cannot start the cuff.</li>
          </ol>
          <p className="text-sm leading-6 text-muted-foreground">
            The monitor’s own date and time are used. If its clock is clearly wrong, the time of receipt is used and
            noted — set the clock first. Stored readings sent again are not added twice if their values and time match.
          </p>
        </section>

        <section id="protocol" className="scroll-mt-24 space-y-4">
          <H2>Connect a USB board</H2>
          <ol className="list-decimal space-y-2 ps- text-sm leading-6 text-muted-foreground marker:font-bold marker:text-brand">
            <li>
              Open <code className="rounded bg-muted px-1 font-mono text-xs">tension_device_test.ino</code> in the Arduino
              IDE, upload it, then close the Serial Monitor.
            </li>
            <li>Choose how often the page should ask for a reading.</li>
            <li>Press Connect USB device and pick the port.</li>
          </ol>
          <div className="rounded-xl border bg-muted/50 p-4 font-mono text-sm">
            BP,systolic,diastolic,pulse&nbsp;&nbsp;&nbsp;&nbsp;e.g.&nbsp;&nbsp;BP,128,82,74
          </div>
          <p className="text-sm leading-6 text-muted-foreground">
            115200 baud, one line per reading; pulse is optional. When an interval is chosen the page sends{" "}
            <code className="rounded bg-muted px-1 font-mono text-xs">M</code> and a new line to request a reading. The
            sketch sends <strong>invented test values</strong> — a home-built sensor is not a validated monitor and must
            not be used to judge anyone’s health.
          </p>
        </section>

        <section id="simulation" className="scroll-mt-24 space-y-4">
          <H2>Simulation</H2>
          <p className="text-sm leading-6 text-muted-foreground">
            Start simulation plays 14 days of morning and evening readings in about 17 seconds. Each one is built as a
            real Bluetooth data packet and decoded by the same code a monitor uses, so it exercises the whole chain apart
            from the radio link. The values are invented, marked simulated, not saved, and never mixed with real
            readings.
          </p>
        </section>

        <section id="import" className="scroll-mt-24 space-y-4">
          <H2>Import a file</H2>
          <p className="text-sm text-muted-foreground">
            Accepted: <code className="rounded bg-muted px-1 font-mono text-xs">.csv</code>,{" "}
            <code className="rounded bg-muted px-1 font-mono text-xs">.xlsx</code>,{" "}
            <code className="rounded bg-muted px-1 font-mono text-xs">.md</code>. Imported readings are added to the ones
            already there.
          </p>
          <Table
            head={["Column", "Required", "Accepted values"]}
            rows={[
              ["date", "yes", "2026-12-13 or 13/12/2026 (day first), or an Excel date"],
              ["systolic", "yes", "50 to 300 mm Hg"],
              ["diastolic", "yes", "30 to 200 mm Hg, below systolic"],
              ["time", "no", "07:30 or 7:30 pm"],
              ["pulse", "no", "25 to 250 beats per minute"],
              ["person", "no", "name or ID"],
              ["note", "no", "free text"],
              ["source", "no", "example or simulated mark test data"],
            ]}
          />
          <p className="text-sm leading-6 text-muted-foreground">
            A single tension column written as 120/80 can replace systolic and diastolic. For Excel files the first
            sheet is read; old .xls files are not supported.
          </p>
        </section>

        <section id="export" className="scroll-mt-24 space-y-4">
          <H2>Excel export</H2>
          <Table
            head={["Sheet", "Content"]}
            rows={[
              ["Readings", "Every reading with pulse pressure, mean arterial pressure, category and source"],
              ["Summary", "Average, lowest, highest, count per category and findings"],
              ["Daily", "Average pressure per day"],
            ]}
          />
          <p className="text-sm leading-6 text-muted-foreground">
            Averages and counts are Excel formulas. Categories and findings are text and do not change if you edit
            numbers. If there are several people, pick one before exporting.
          </p>
        </section>

        <section id="categories" className="scroll-mt-24 space-y-4">
          <H2>Categories (adults, mm Hg)</H2>
          <Table
            head={["Category", "Rule"]}
            rows={[
              ["Low", "below 90 top or below 60 bottom"],
              ["Normal", "below 120 and below 80"],
              ["Elevated", "120 to 129 and below 80"],
              ["Stage 1", "130 to 139, or 80 to 89"],
              ["Stage 2", "140 or more, or 90 or more"],
              ["Severe", "above 180, or above 120"],
            ]}
          />
          <p className="text-sm leading-6 text-muted-foreground">
            The higher category wins. Normal to Stage 2 follow the{" "}
            <a className="font-semibold text-brand underline" href="https://professional.heart.org/en/science-news/2025-high-blood-pressure-guideline%5Ctop-things-to-know" rel="noreferrer">
              2025 AHA/ACC guideline
            </a>
            ; Severe uses its severe-hypertension threshold, and Low is a common cut-off added here.
          </p>
        </section>

        <section className="rounded-2xl border border-red-200 bg-red-50 p-6">
          <div className="flex items-start gap-4">
            <TriangleAlert className="mt-0.5 size-6 shrink-0 text-red-700" />
            <div>
              <H2>This is not a medical device</H2>
              <p className="mt-2 text-sm leading-6 text-red-900/80">
                Bimster does not diagnose. If a reading is above 180 or 120, rest and measure again. If it stays high,
                contact a doctor. With chest pain, breathlessness, weakness, confusion or vision changes, call
                emergency services.
              </p>
            </div>
          </div>
        </section>

        <section id="troubleshooting" className="scroll-mt-24 space-y-4">
          <H2>Troubleshooting</H2>
          <Table
            head={["Problem", "Try"]}
            rows={[
              ["Monitor not in the list", "Pairing mode, fresh batteries, close its phone app. It may not use the standard service."],
              ["Connects, then no reading", "Pair it in the computer’s Bluetooth settings, then measure again."],
              ["USB port will not open", "Close the Arduino Serial Monitor and other programs using the port."],
              ["Buttons are greyed out", "Use Chrome or Edge; Safari and iPhone cannot reach Bluetooth devices."],
            ]}
          />
        </section>


        <section id="example" className="scroll-mt-24 space-y-4">
          <H2>Example measurements</H2>
          <p className="text-sm text-muted-foreground">
            Invented values for testing — the same rows as <code className="rounded bg-muted px-1 font-mono text-xs">sample_readings.csv</code>,
            which the dashboard opens with.
          </p>
          <Table
            head={["date", "time", "systolic", "diastolic", "pulse", "person", "note", "source"]}
            rows={[
              ["2026-12-01", "07:30", "128", "82", "74", "Example", "", "example"],
              ["2026-12-01", "20:15", "134", "86", "78", "Example", "after work", "example"],
              ["2026-12-02", "07:25", "124", "79", "72", "Example", "", "example"],
              ["2026-12-02", "20:00", "131", "83", "76", "Example", "", "example"],
              ["2026-12-03", "07:40", "142", "91", "80", "Example", "poor sleep", "example"],
              ["2026-12-03", "20:30", "138", "88", "79", "Example", "", "example"],
              ["2026-12-04", "07:20", "126", "78", "70", "Example", "", "example"],
              ["2026-12-04", "20:10", "129", "81", "73", "Example", "", "example"],
              ["2026-12-05", "08:00", "118", "76", "68", "Example", "weekend", "example"],
              ["2026-12-05", "19:45", "122", "78", "71", "Example", "", "example"],
              ["2026-12-06", "08:10", "116", "74", "67", "Example", "", "example"],
              ["2026-12-06", "20:00", "125", "79", "72", "Example", "", "example"],
            ]}
          />
        </section>

        <section id="files" className="scroll-mt-24 space-y-4">
          <H2>Files</H2>
          <div className="divide-y rounded-xl border">
            {[
              ["sample_readings.csv", "Example import file — 12 readings over 6 days", "/downloads/sample_readings.csv"],
              ["sample_workbook.xlsx", "Example of the exported workbook (Readings, Summary, Daily)", "/downloads/sample_workbook.xlsx"],
              ["tension_device_test.ino", "Arduino or ESP32 test sketch for the USB link (invented values)", "/downloads/tension_device_test.ino"],
            ].map(([name, desc, href]) => (
              <div key={name} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3">
                <div>
                  <p className="font-mono text-sm font-semibold">{name}</p>
                  <p className="text-sm text-muted-foreground">{desc}</p>
                </div>
                <a href={href} download className="rounded-md bg-brand px-4 py-2 text-sm font-bold text-white hover:bg-brand-deep">
                  Download
                </a>
              </div>
            ))}
          </div>
        </section>

        <p className="text-sm text-muted-foreground">
          Next: <Link href="/dashboard/measure" className="font-semibold text-brand underline">open the Measure page</Link>{" "}
          and try the simulation, or <a href="#files" className="font-semibold text-brand underline">grab the files</a>.
        </p>
      </div>
    </main>
    <SiteFooter />
    </div>
  )
}
