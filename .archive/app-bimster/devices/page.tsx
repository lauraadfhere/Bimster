import type { Metadata } from "next"
import Link from "next/link"
import { ArrowRight } from "lucide-react"
import { CuffDevice, HubDevice, MonitorDevice } from "@/components/brand/devices"

export const metadata: Metadata = {
  title: "Devices",
  description: "Bimster monitors, hubs and accessories for home and clinic blood-pressure monitoring.",
}

const DEVICES = [
  {
    id: "b120",
    name: "B-120 Home monitor",
    tag: "For the home",
    desc: "Automatic, validated upper-arm monitor for one household. Pair it once and every reading lands on the dashboard over the standard Bluetooth Blood Pressure service.",
    specs: [
      ["Connection", "Bluetooth (BLP, service 0x1810)"],
      ["Memory", "2 people, 60 readings each"],
      ["Cuff", "22–42 cm, included"],
      ["Power", "4× AA, ~300 measurements"],
    ],
    art: <MonitorDevice className="h-56" reading="128/82" />,
    tint: "from-violet-100 to-purple-200",
  },
  {
    id: "b240",
    name: "B-240 Pro monitor",
    tag: "For clinics",
    desc: "A clinic-grade cuff with three-person memory and irregular-pulse flagging. Works over Bluetooth and the USB serial link for ward carts.",
    specs: [
      ["Connection", "Bluetooth + USB serial 115200"],
      ["Memory", "3 people, 100 readings each"],
      ["Flags", "Body movement, irregular pulse"],
      ["Cuff", "22–42 cm, wipeable"],
    ],
    art: <CuffDevice className="h-56" />,
    tint: "from-rose-100 to-red-200",
  },
  {
    id: "hub",
    name: "Bimster Hub B-H1",
    tag: "Remote monitoring",
    desc: "A bedside gateway for households whose patients should never touch an app. It listens for the monitor's packets and forwards them to the clinic dashboard.",
    specs: [
      ["Connection", "Bluetooth in, HTTPS out"],
      ["Coverage", "One household per hub"],
      ["Power", "Mains, USB-C"],
      ["Setup", "Pairs like a monitor"],
    ],
    art: <HubDevice className="w-64" />,
    tint: "from-emerald-100 to-teal-200",
  },
  {
    id: "usb",
    name: "USB link kit",
    tag: "Development",
    desc: "An Arduino / ESP32 test board and the sketch from Downloads. It sends invented BP lines so you can exercise the platform end to end with no patient data.",
    specs: [
      ["Connection", "USB serial 115200"],
      ["Format", "BP,sys,dia,pulse lines"],
      ["Request", "Send M + newline for a reading"],
      ["Firmware", "tension_device_test.ino"],
    ],
    art: <MonitorDevice className="h-56" reading="—/—" />,
    tint: "from-amber-100 to-orange-200",
  },
]

export default function DevicesPage() {
  return (
    <main className="bg-background">
      <div className="border-b bg-white">
        <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6">
          <h1 className="text-3xl font-black tracking-[-0.02em] text-foreground md:text-4xl">Devices</h1>
          <p className="mt-3 max-w-2xl text-muted-foreground">
            Every Bimster device speaks the same standard protocol, so the platform treats a home cuff and a clinic cart
            identically. Choose the validated, automatic, upper-arm monitor that fits the setting.
          </p>
        </div>
      </div>

      <div className="mx-auto max-w-7xl space-y-8 px-4 py-12 sm:px-6">
        {DEVICES.map((d, i) => (
          <article key={d.id} id={d.id} className="grid scroll-mt-28 gap-0 overflow-hidden rounded-2xl border bg-white lg:grid-cols-2">
            <div className={`flex min-h-72 items-center justify-center bg-gradient-to-br ${d.tint} ${i % 2 ? "lg:order-2" : ""}`}>
              {d.art}
            </div>
            <div className="p-8 lg:p-10">
              <span className="inline-flex rounded-full bg-brand/10 px-3 py-1 text-xs font-bold text-brand">{d.tag}</span>
              <h2 className="mt-4 text-2xl font-black tracking-[-0.02em]">{d.name}</h2>
              <p className="mt-3 leading-7 text-muted-foreground">{d.desc}</p>
              <dl className="mt-6 space-y-2.5">
                {d.specs.map(([k, v]) => (
                  <div key={k} className="flex justify-between gap-4 border-b border-dashed pb-2.5 text-sm">
                    <dt className="text-muted-foreground">{k}</dt>
                    <dd className="text-right font-semibold">{v}</dd>
                  </div>
                ))}
              </dl>
              <Link href="/dashboard/measure" className="mt-6 inline-flex items-center gap-1 text-sm font-bold text-brand hover:underline">
                Connect it in the dashboard <ArrowRight className="size-4" />
              </Link>
            </div>
          </article>
        ))}

        <section id="accessories" className="scroll-mt-28 rounded-2xl border bg-white p-8 lg:p-10">
          <h2 className="text-2xl font-black tracking-[-0.02em]">Accessories</h2>
          <div className="mt-6 grid gap-4 sm:grid-cols-3">
            {[
              ["Standard cuff", "22–42 cm, fits most adults. Replacement for B-120 and B-240."],
              ["Large cuff", "32–52 cm. A loose cuff reads high — size it to the arm."],
              ["Hub wall mount", "Fixes the B-H1 beside the bed for reliable overnight forwarding."],
            ].map(([name, desc]) => (
              <div key={name} className="rounded-xl border bg-background p-5">
                <h3 className="font-bold">{name}</h3>
                <p className="mt-1.5 text-sm leading-6 text-muted-foreground">{desc}</p>
              </div>
            ))}
          </div>
          <p className="mt-6 text-sm text-muted-foreground">
            For health use, choose a <strong>validated, automatic, upper-arm cuff</strong>. Wrist and finger monitors are
            not recommended by the American Heart Association.
          </p>
        </section>
      </div>
    </main>
  )
}
