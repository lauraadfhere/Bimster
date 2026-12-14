import Image from "next/image"
import Link from "next/link"
import { Globe } from "lucide-react"
const COLUMNS = [
  {
    title: "Products",
    links: [
      { href: "/devices", label: "All devices" },
      { href: "/devices#hub", label: "Bimster Hub B-H1" },
      { href: "/downloads", label: "Software & files" },
    ],
  },
  {
    title: "Solutions",
    links: [
      { href: "/solutions#home", label: "For the home" },
      { href: "/solutions#clinics", label: "For clinics" },
      { href: "/dashboard", label: "Dashboard demo" },
    ],
  },
  {
    title: "Support",
    links: [
      { href: "/support", label: "Guide" },
      { href: "/support#troubleshooting", label: "Troubleshooting" },
      { href: "/support#measuring", label: "How to measure" },
    ],
  },
  {
    title: "Bimster",
    links: [
      { href: "/privacy", label: "Privacy" },
      { href: "/account", label: "My account" },
      { href: "/dashboard/settings", label: "Data & backend" },
    ],
  },
]

export function SiteFooter() {
  return (
    <footer className="bg-[#0d0f14] text-white">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6">
        <div className="flex flex-col gap-10 lg:flex-row lg:justify-between">
          <div className="max-w-sm">
            <div className="flex items-center gap-2">
              <Image src="/brand/bimster.png" alt="bimster" width={899} height={197} className="h-9 w-auto" />
            </div>
            <p className="mt-4 text-sm leading-6 text-white/60">
              Home blood-pressure monitoring that turns readings into findings. Devices in, analysis and an Excel
              workbook out — nothing uploaded unless you connect the backend.
            </p>
            <p className="mt-6 inline-flex items-center gap-2 text-sm text-white/70">
              <Globe className="size-4" /> Global | English
            </p>
          </div>
          <div className="grid grid-cols-2 gap-8 sm:grid-cols-4">
            {COLUMNS.map((col) => (
              <div key={col.title}>
                <h3 className="text-sm font-bold text-white/90">{col.title}</h3>
                <ul className="mt-4 space-y-2.5">
                  {col.links.map((l) => (
                    <li key={l.label}>
                      <Link href={l.href} className="text-sm text-white/55 hover:text-white">
                        {l.label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>
        <div className="mt-12 border-t border-white/10 pt-6">
          <p className="text-xs leading-5 text-white/45">
            Copyright © 2026 Bimster Ltd, its licensors and contributors. Bimster is a demonstration platform, not a
            medical device; it does not diagnose. Category thresholds follow the 2025 AHA/ACC guideline.
          </p>
          <div className="mt-3 flex flex-wrap gap-x-6 gap-y-2 text-xs">
            <Link href="/privacy" className="text-white/60 hover:text-white">
              Privacy policy
            </Link>
            <Link href="/support" className="text-white/60 hover:text-white">
              Terms of use
            </Link>
            <Link href="/dashboard/settings" className="text-white/60 hover:text-white">
              Cookie & data settings
            </Link>
          </div>
        </div>
      </div>
    </footer>
  )
}
