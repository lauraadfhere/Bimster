"use client"

import { useState } from "react"
import Image from "next/image"
import Link from "next/link"
import { Menu, Search, User } from "lucide-react"
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet"
import { Input } from "@/components/ui/input"

const NAV = [
  { label: "Devices", href: "/devices" },
  { label: "Solutions", href: "/solutions" },
  { label: "Downloads", href: "/downloads" },
  { label: "Support", href: "/support" },
  { label: "Patients", href: "/dashboard/patients" },
  { label: "Dashboard", href: "/dashboard" },
]

const NAV_TREE = [
  {
    label: "Devices",
    href: "/devices",
    items: [
      { href: "/devices#b120", label: "B-120 Home monitor" },
      { href: "/devices#b240", label: "B-240 Pro monitor" },
      { href: "/devices#hub", label: "Bimster Hub B-H1" },
      { href: "/devices#usb", label: "USB link kit" },
      { href: "/devices#accessories", label: "Accessories" },
    ],
  },
  {
    label: "Solutions",
    href: "/solutions",
    items: [
      { href: "/solutions#home", label: "For the home" },
      { href: "/solutions#clinics", label: "For professionals" },
      { href: "/dashboard", label: "Open the dashboard" },
    ],
  },
  { label: "Downloads", href: "/downloads" },
  { label: "Support", href: "/support", items: [
    { href: "/support#measuring", label: "How to measure" },
    { href: "/support#protocol", label: "Device protocol" },
    { href: "/support#troubleshooting", label: "Troubleshooting" },
  ] },
  { label: "Privacy", href: "/privacy" },
  { label: "My account", href: "/account" },
]

const SEARCH_INDEX = [
  { href: "/devices", label: "Devices", keys: "monitor cuff hub bluetooth usb" },
  { href: "/downloads", label: "Downloads & software", keys: "driver sketch csv workbook excel firmware" },
  { href: "/support", label: "Support guide", keys: "help measuring connect troubleshoot bluetooth serial" },
  { href: "/dashboard", label: "Dashboard", keys: "analysis chart readings statistics" },
  { href: "/dashboard/measure", label: "Measure", keys: "simulation bluetooth device connect" },
  { href: "/dashboard/readings", label: "Readings & import", keys: "csv xlsx import export table" },
  { href: "/dashboard/patients", label: "Patient cohort", keys: "clinician patients cohort" },
  { href: "/privacy", label: "Privacy", keys: "data local storage privacy" },
  { href: "/account", label: "My account", keys: "login signup password" },
]

function SearchPanel() {
  const [q, setQ] = useState("")
  const hits = q.trim()
    ? SEARCH_INDEX.filter((p) => (p.label + " " + p.keys).toLowerCase().includes(q.trim().toLowerCase()))
    : SEARCH_INDEX
  return (
    <>
      <Input autoFocus placeholder="Devices, downloads, dashboard…" value={q} onChange={(e) => setQ(e.target.value)} />
      <ul className="mt-3 divide-y">
        {hits.map((p) => (
          <li key={p.href}>
            <Link href={p.href} className="block rounded px-2 py-2.5 text-sm font-medium hover:bg-accent hover:text-brand">
              {p.label}
              <span className="ml-2 text-xs text-muted-foreground">{p.href}</span>
            </Link>
          </li>
        ))}
        {!hits.length && <li className="px-2 py-3 text-sm text-muted-foreground">Nothing matches “{q}”.</li>}
      </ul>
    </>
  )
}

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-40 bg-white shadow-sm">
      {/* Top row: red logo block, locale + account, search */}
      <div className="mx-auto flex h-20 max-w-5xl items-center justify-between px-4 sm:px-6">
        <Link href="/" aria-label="Bimster home" className="flex">
          <span className="flex flex-col items-center bg-brand px-5 py-3">
            <Image src="/brand/bimster.png" alt="bimster" width={899} height={197} priority className="h-7 w-auto" />
            <span className="mt-0.5 text-[0.6rem] font-semibold tracking-[0.08em] text-white/85">at your side</span>
          </span>
        </Link>
        <div className="flex items-center gap-6 text-sm">
          <span className="hidden font-semibold text-muted-foreground sm:block">Global | EN</span>
          <Link href="/account" className="inline-flex items-center gap-1.5 font-semibold text-foreground hover:text-brand">
            <User className="size-4" /> login myBimster
          </Link>
        </div>
      </div>
      {/* Nav row */}
      <nav className="border-t">
        <div className="mx-auto flex h-13 max-w-5xl items-center gap-7 px-4 sm:px-6">
          <div className="hidden items-center gap-7 md:flex">
            {NAV.map((n) => (
              <Link
                key={n.label}
                href={n.href}
                className="text-[15px] font-semibold text-foreground transition-colors hover:text-brand"
              >
                {n.label}
              </Link>
            ))}
          </div>
          <div className="ml-auto flex items-center gap-1">
            <Sheet>
              <SheetTrigger className="rounded-full p-2 transition-colors hover:bg-accent" aria-label="Search">
                <Search className="size-5" />
              </SheetTrigger>
              <SheetContent side="top" className="inset-x-0 top-0 mx-auto max-h-[70vh] w-full max-w-2xl rounded-b-2xl">
                <SheetHeader>
                  <SheetTitle>Search Bimster</SheetTitle>
                </SheetHeader>
                <div className="mt-3">
                  <SearchPanel />
                </div>
              </SheetContent>
            </Sheet>
            <Sheet>
              <SheetTrigger className="rounded-full p-2 transition-colors hover:bg-accent md:hidden" aria-label="Menu">
                <Menu className="size-5" />
              </SheetTrigger>
              <SheetContent side="right" className="overflow-y-auto">
                <SheetHeader>
                  <SheetTitle>
                    <Image src="/brand/bimster-red.png" alt="bimster" width={899} height={197} className="h-6 w-auto" />
                  </SheetTitle>
                </SheetHeader>
                <nav className="mt-4 flex flex-col gap-0.5">
                  {NAV_TREE.map((n) => (
                    <div key={n.label}>
                      <Link href={n.href} className="block rounded-md px-2 py-2 font-semibold hover:bg-accent">
                        {n.label}
                      </Link>
                      {n.items?.map((i) => (
                        <Link key={i.label} href={i.href} className="block rounded-md px-6 py-1.5 text-sm text-muted-foreground hover:bg-accent">
                          {i.label}
                        </Link>
                      ))}
                    </div>
                  ))}
                </nav>
              </SheetContent>
            </Sheet>
          </div>
        </div>
      </nav>
    </header>
  )
}
