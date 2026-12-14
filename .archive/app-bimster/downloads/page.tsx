import type { Metadata } from "next"
import Link from "next/link"
import { ArrowUpRight, Download, FileSpreadsheet, FileText, Globe, Usb } from "lucide-react"

export const metadata: Metadata = {
  title: "Downloads — software for monitors and the platform",
  description: "Download the device test sketch, sample data and the example workbook for Bimster monitors.",
}

const ITEMS = [
  {
    icon: FileText,
    name: "Device test sketch (.ino)",
    desc: "Arduino / ESP32 sketch for the USB link. It sends invented values in the BP format at 115200 baud — the protocol a real board uses. It does not measure anything.",
    href: "/downloads/tension_device_test.ino",
    file: "tension_device_test.ino",
  },
  {
    icon: FileText,
    name: "Sample readings (.csv)",
    desc: "Twelve example rows in the import format — date, time, systolic, diastolic, pulse, person, note. Import it on the Readings page to see the analysis fill in.",
    href: "/downloads/sample_readings.csv",
    file: "sample_readings.csv",
  },
  {
    icon: FileSpreadsheet,
    name: "Example workbook (.xlsx)",
    desc: "What the Excel export produces: a Readings sheet with formulas, a Summary sheet and a Daily sheet.",
    href: "/downloads/sample_workbook.xlsx",
    file: "sample_workbook.xlsx",
  },
]

export default function DownloadsPage() {
  return (
    <main className="bg-white">
      <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6">
        <div className="flex justify-end">
          <select className="rounded border border-border bg-white px-2 py-1 text-xs" defaultValue="en" aria-label="Change language">
            <option value="en">Change Language</option>
            <option value="en">English</option>
            <option value="fr">Français</option>
            <option value="ar">العربية</option>
          </select>
        </div>
        <h1 className="mt-6 text-3xl font-black tracking-[-0.02em] text-brand-deep md:text-4xl">
          Download software for monitors and all-in-one solutions
        </h1>
        <p className="mt-3 text-muted-foreground">
          Download the drivers and utilities for Bimster monitors and the all-in-one platform.
        </p>

        <h2 className="mt-12 border-b-2 border-brand pb-2 text-xl font-bold text-brand-deep">Software installation</h2>

        <div className="mt-8 space-y-6">
          {ITEMS.map((item) => (
            <div key={item.name} className="flex items-start gap-5 rounded-xl border bg-white p-6 shadow-sm">
              <div className="grid size-12 shrink-0 place-items-center rounded-full bg-accent text-brand">
                <item.icon className="size-6" />
              </div>
              <div className="min-w-0 flex-1">
                <h3 className="font-bold">{item.name}</h3>
                <p className="mt-1.5 text-sm leading-6 text-muted-foreground">{item.desc}</p>
                <p className="mt-1 font-mono text-xs text-muted-foreground/70">{item.file}</p>
              </div>
              <a
                href={item.href}
                download
                className="inline-flex h-10 shrink-0 items-center gap-2 rounded-lg bg-brand px-5 text-sm font-bold text-white transition-colors hover:bg-brand/90"
              >
                <Download className="size-4" /> Download
              </a>
            </div>
          ))}
        </div>

        <h2 className="mt-12 border-b-2 border-brand pb-2 text-xl font-bold text-brand-deep">Firmware & device link</h2>
        <div className="mt-8 flex items-start gap-5 rounded-xl border bg-white p-6 shadow-sm">
          <div className="grid size-12 shrink-0 place-items-center rounded-full bg-accent text-brand">
            <Usb className="size-6" />
          </div>
          <div className="min-w-0 flex-1">
            <h3 className="font-bold">USB link protocol</h3>
            <p className="mt-1.5 text-sm leading-6 text-muted-foreground">
              115200 baud, one line per reading: <code className="rounded bg-muted px-1.5 py-0.5 font-mono text-xs">BP,128,82,74</code> —
              systolic, diastolic, optional pulse. Send <code className="rounded bg-muted px-1.5 py-0.5 font-mono text-xs">M</code> and a
              new line to request a reading when an interval is set on the Measure page.
            </p>
          </div>
          <Link
            href="/dashboard/measure"
            className="inline-flex h-10 shrink-0 items-center gap-2 rounded-lg bg-brand px-5 text-sm font-bold text-white hover:bg-brand/90"
          >
            Open Measure <ArrowUpRight className="size-4" />
          </Link>
        </div>

        <p className="mt-8 text-sm text-brand">
          * Click{" "}
          <Link href="/support#protocol" className="font-bold underline">
            here
          </Link>{" "}
          to download software for Linux and other operating systems, or to run your own board.
        </p>

        <h2 className="mt-12 border-b-2 border-brand pb-2 text-xl font-bold text-brand-deep">Web service</h2>
        <div className="mt-8 flex items-start gap-5 rounded-xl border bg-white p-6 shadow-sm">
          <div className="grid size-12 shrink-0 place-items-center rounded-full bg-accent text-brand">
            <Globe className="size-6" />
          </div>
          <div className="min-w-0 flex-1">
            <h3 className="font-bold">Bimster backend API</h3>
            <p className="mt-1.5 text-sm leading-6 text-muted-foreground">
              The platform talks to a Parse Server backend. Point the dashboard at your server by setting the
              NEXT_PUBLIC_PARSE_* variables — the schema and cloud code ship in the repository under{" "}
              <code className="rounded bg-muted px-1.5 py-0.5 font-mono text-xs">backend/</code>.
            </p>
          </div>
          <Link
            href="/dashboard/settings"
            className="inline-flex h-10 shrink-0 items-center gap-2 rounded-lg bg-brand px-5 text-sm font-bold text-white hover:bg-brand/90"
          >
            Configure <ArrowUpRight className="size-4" />
          </Link>
        </div>
      </div>
    </main>
  )
}
