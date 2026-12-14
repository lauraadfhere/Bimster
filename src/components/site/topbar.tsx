"use client"

import { useState } from "react"
import Image from "next/image"
import Link from "@/components/locale-link"
import { Check, Globe, House, LogIn, LogOut, Menu, Search, Settings, User, UserRound } from "lucide-react"
import { usePathname, useRouter } from "next/navigation"
import { toast } from "sonner"
import { UserAvatar } from "@/components/brand/user-avatar"
import { LinkedInIcon, SOCIAL } from "./social"
import { NotificationBell } from "@/components/dashboard/notification-bell"
import { useI18n, LANGS } from "@/lib/i18n"
import { stripLocale } from "@/lib/i18n/config"
import { useReadings } from "@/components/providers/readings-provider"
import { cn } from "@/lib/utils"
import { Input } from "@/components/ui/input"
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"

/* every page and guide section, searchable in English and French */
const INDEX = [
  { href: "/dashboard", en: "Dashboard overview", fr: "Vue d’ensemble du tableau de bord", ar: "نظرة عامة على لوحة التحكم", keys: "averages trend chart statistics moyennes tendance" },
  { href: "/dashboard/simulation", en: "Simulation — Peterson and Jackobe patient files", fr: "Simulation — dossiers patients Peterson et Jackobe", ar: "المحاكاة — ملفات المريضين Peterson و Jackobe", keys: "simulation csv hypertension healthy vitals spo2 alerts validation parse peterson jackobe" },
  { href: "/dashboard/measure", en: "Measure — Bluetooth, USB, simulation", fr: "Mesurer — Bluetooth, USB, simulation", ar: "القياس — بلوتوث، USB، محاكاة", keys: "device connect monitor appareil tensiomètre" },
  { href: "/dashboard/readings", en: "Readings — import and Excel export", fr: "Mesures — import et export Excel", ar: "القياسات — استيراد وتصدير Excel", keys: "csv xlsx md workbook classeur table" },
  { href: "/dashboard/patients", en: "Patient cohort", fr: "Cohorte de patients", ar: "مجموعة المرضى", keys: "clinician clinicien patients" },
  { href: "/dashboard/trigger", en: "Trigger — PressureEngine rules", fr: "Déclencheur — règles PressureEngine", ar: "المُشغِّل — قواعد PressureEngine", keys: "alert alerte rule règle severe engine" },
  { href: "/dashboard/profile", en: "Profile and device codes", fr: "Profil et codes des appareils", ar: "الملف الشخصي ورموز الأجهزة", keys: "profile profil barcode device id code-barres" },
  { href: "/dashboard/alerts", en: "Email alerts for high pressure", fr: "Alertes e-mail tension élevée", ar: "تنبيهات البريد الإلكتروني", keys: "email notification alert alerte high severe" },
  { href: "/dashboard/report", en: "Doctor report — one page", fr: "Rapport médecin — une page", ar: "تقرير الطبيب — صفحة واحدة", keys: "report pdf print doctor médecin 7-day missed" },
  { href: "/dashboard/medication", en: "Medication — before and after a change", fr: "Médicaments — avant et après un changement", ar: "الأدوية — قبل وبعد التغيير", keys: "medication treatment drug dose médicament traitement" },
  { href: "/dashboard/caregivers", en: "Family and caregiver alerts", fr: "Alertes famille et aidants", ar: "تنبيهات العائلة ومقدمي الرعاية", keys: "family caregiver carer consent famille aidant permission" },
  { href: "/dashboard/settings", en: "Settings and backend", fr: "Paramètres et serveur", ar: "الإعدادات والخادم", keys: "parse account clear compte effacer" },
  { href: "/support#connection", en: "Guide: which connection to use", fr: "Guide : quelle connexion utiliser", ar: "الدليل: أي اتصال تستخدم", keys: "bluetooth usb safari iphone 0x1810" },
  { href: "/support#measuring", en: "Guide: measuring correctly", fr: "Guide : bien mesurer", ar: "الدليل: القياس الصحيح", keys: "cuff rest brassard repos aha" },
  { href: "/support#bluetooth", en: "Guide: connect a Bluetooth monitor", fr: "Guide : connecter un tensiomètre Bluetooth", ar: "الدليل: ربط جهاز بلوتوث", keys: "pairing appairage" },
  { href: "/support#protocol", en: "Guide: USB board protocol", fr: "Guide : protocole de la carte USB", ar: "الدليل: بروتوكول لوحة USB", keys: "arduino esp32 serial 115200 baud" },
  { href: "/support#simulation", en: "Guide: simulation", fr: "Guide : simulation", ar: "الدليل: المحاكاة", keys: "14 days test" },
  { href: "/support#import", en: "Guide: import a file", fr: "Guide : importer un fichier", ar: "الدليل: استيراد ملف", keys: "columns colonnes csv xlsx" },
  { href: "/support#export", en: "Guide: Excel export", fr: "Guide : export Excel", ar: "الدليل: تصدير Excel", keys: "sheets feuilles summary daily" },
  { href: "/support#categories", en: "Guide: blood-pressure categories", fr: "Guide : catégories de tension", ar: "الدليل: فئات ضغط الدم", keys: "normal elevated stage severe low hypertension" },
  { href: "/support#troubleshooting", en: "Guide: troubleshooting", fr: "Guide : dépannage", ar: "الدليل: حل المشكلات", keys: "problem problème port" },
  { href: "/support#files", en: "Downloads — sample files and sketch", fr: "Téléchargements — fichiers d’exemple", ar: "التنزيلات — ملفات نموذجية", keys: "download ino csv xlsx" },
  { href: "/privacy", en: "Privacy", fr: "Confidentialité", ar: "الخصوصية", keys: "data données local storage" },
  { href: "/about", en: "About Bimster", fr: "À propos de Bimster", ar: "عن Bimster", keys: "company mission" },
  { href: "/contact", en: "Contact", fr: "Contact", ar: "اتصل بنا", keys: "email support" },
  { href: "/login", en: "Login or register", fr: "Connexion ou inscription", ar: "تسجيل الدخول أو إنشاء حساب", keys: "account compte password" },
]

function SearchPanel() {
  const { t, lang } = useI18n()
  const [q, setQ] = useState("")
  const needle = q.trim().toLowerCase()
  const hits = INDEX.filter((p) => !needle || `${p.en} ${p.fr} ${p.ar} ${p.keys}`.toLowerCase().includes(needle))
  return (
    <>
      <Input autoFocus placeholder={t.search.placeholder} value={q} onChange={(e) => setQ(e.target.value)} className="h-11 text-base" />
      <ul className="mt-3 max-h-[50vh] divide-y overflow-y-auto">
        {hits.map((p) => (
          <li key={p.href}>
            <Link href={p.href} className="flex items-center justify-between gap-4 rounded px-2 py-2.5 text-sm font-semibold hover:bg-accent hover:text-brand">
              {p[lang]}
              <span className="font-mono text-xs font-normal text-muted-foreground">{p.href}</span>
            </Link>
          </li>
        ))}
        {!hits.length && (
          <li className="px-2 py-3 text-sm text-muted-foreground">
            {t.search.empty} “{q}”.
          </li>
        )}
      </ul>
    </>
  )
}

function UserMenu() {
  const { t, href } = useI18n()
  const { user, logout } = useReadings()
  const router = useRouter()
  if (!user)
    return (
      <Link href="/login" aria-label={t.app.login} className="ms-1 inline-flex h-9 items-center gap-1.5 bg-white px-2.5 text-sm font-bold text-zinc-900 transition hover:bg-white/90 sm:px-3.5">
        <LogIn className="size-4 rtl:rotate-180" /> <span className="hidden sm:inline">{t.app.login}</span>
      </Link>
    )
  return (
    <DropdownMenu>
      <DropdownMenuTrigger className="ms-1 rounded-full ring-2 ring-white/30 transition hover:ring-white/70" aria-label={t.app.profile}>
        <UserAvatar user={user} className="size-9 bg-white text-zinc-900" />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-60">
        <DropdownMenuGroup>
          <DropdownMenuLabel className="flex items-center gap-3 py-2.5">
            <UserAvatar user={user} className="size-10" />
            <span className="min-w-0">
              <span className="block text-[11px] font-normal text-muted-foreground">{t.app.signedIn}</span>
              <span className="block truncate text-sm font-bold text-foreground">{user.name}</span>
              <span className="block truncate text-xs font-normal text-muted-foreground">{user.email}</span>
            </span>
          </DropdownMenuLabel>
        </DropdownMenuGroup>
        <DropdownMenuSeparator />
        <DropdownMenuItem onClick={() => router.push(href("/dashboard/profile"))}>
          <UserRound /> {t.app.profile}
        </DropdownMenuItem>
        <DropdownMenuItem onClick={() => router.push(href("/dashboard/settings"))}>
          <Settings /> {t.app.settings}
        </DropdownMenuItem>
        <DropdownMenuItem onClick={() => router.push(href("/"))}>
          <House /> {t.app.home}
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem
          variant="destructive"
          onClick={async () => {
            await logout()
            toast.success(t.app.logout)
            router.push(href("/login"))
          }}
        >
          <LogOut className="rtl:rotate-180" /> {t.app.logout}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

export function Topbar({ variant = "solid" }: { variant?: "hero" | "solid" | "app" }) {
  const { t, lang, setLang } = useI18n()
  const { user } = useReadings()
  const pathname = stripLocale(usePathname())
  const app = variant === "app"
  const nav = app
    ? [
        { href: "/dashboard", label: t.app.overview },
        { href: "/dashboard/simulation", label: t.app.simulation },
        { href: "/dashboard/measure", label: t.app.measure },
        { href: "/dashboard/readings", label: t.app.readings },
        { href: "/dashboard/report", label: t.app.report },
        { href: "/dashboard/patients", label: t.app.patients },
        { href: "/dashboard/alerts", label: t.app.alerts },
      ]
    : [
        { href: "/dashboard", label: t.nav.dashboard },
        { href: "/support", label: t.nav.guide },
        { href: "/privacy", label: t.nav.privacy },
        { href: "/about", label: t.nav.about },
      ]
  const current = (href: string) => (href === "/dashboard" ? pathname === href : pathname.startsWith(href))
  const icon = "inline-flex size-9 items-center justify-center rounded-full text-white/90 transition-colors hover:bg-white/10 hover:text-white"
  return (
    <header className={cn("z-30 print:hidden", variant === "hero" ? "relative bg-transparent" : "bm-hero sticky top-0 shadow-depth-2")}>
      <div className="mx-auto flex h-16 max-w-6xl items-center gap-3 px-4 sm:gap-6 sm:px-6">
        {variant !== "hero" ? (
          <Link href={app ? "/dashboard" : "/"} aria-label="Bimster home" className="shrink-0">
            <Image src="/brand/bimster2.png" alt="Bimster" width={934} height={315} className={app ? "h-8 w-auto" : "h-5 w-auto"} />
          </Link>
        ) : (
          <span className="w-0" />
        )}
        <nav className={cn("hidden items-center md:flex", app ? "gap-7 self-stretch" : "gap-6")}>
          {nav.map((n) =>
            app ? (
              <Link
                key={n.href}
                href={n.href}
                aria-current={current(n.href) ? "page" : undefined}
                className={cn(
                  "relative flex h-16 items-center text-sm font-bold transition-colors",
                  current(n.href) ? "text-white after:absolute after:inset-x-0 after:bottom-0 after:h-[3px] after:bg-white" : "text-white/70 hover:text-white",
                )}
              >
                {n.label}
              </Link>
            ) : (
              <Link key={n.href} href={n.href} className="text-sm font-bold text-white/85 transition-colors hover:text-white">
                {n.label}
              </Link>
            ),
          )}
        </nav>

        <div className="ms-auto flex items-center gap-1">
          <Sheet>
            <SheetTrigger className={icon} aria-label={t.nav.search}>
              <Search className="size-[18px]" />
            </SheetTrigger>
            <SheetContent side="top" className="mx-auto w-full max-w-2xl rounded-b-2xl p-6">
              <SheetHeader className="p-0">
                <SheetTitle>{t.search.title}</SheetTitle>
              </SheetHeader>
              <SearchPanel />
            </SheetContent>
          </Sheet>

          <a href={SOCIAL.linkedin} target="_blank" rel="noopener noreferrer" className={cn(icon, "hidden sm:inline-flex")} aria-label="Bimster on LinkedIn" title="LinkedIn">
            <LinkedInIcon className="size-[17px]" />
          </a>

          <DropdownMenu>
            <DropdownMenuTrigger className={cn(icon, "gap-1.5 text-sm font-bold sm:w-auto sm:px-2.5")} aria-label={t.nav.language}>
              <Globe className="size-4" />
              <span className="hidden sm:inline">{lang.toUpperCase()}</span>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="min-w-36">
              {LANGS.map((l) => (
                <DropdownMenuItem key={l.code} onClick={() => setLang(l.code)} className="justify-between font-semibold">
                  {l.label}
                  {lang === l.code && <Check className="size-4 text-brand" />}
                </DropdownMenuItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>

          {app && <NotificationBell />}

          {app || user ? (
            <UserMenu />
          ) : (
            <Link href="/login" className={cn(icon, "hidden w-auto gap-1.5 px-2.5 text-sm font-bold sm:inline-flex")}>
              <User className="size-4" />
              {t.nav.login}
            </Link>
          )}

          <Sheet>
            <SheetTrigger className={cn(icon, "md:hidden")} aria-label="Menu">
              <Menu className="size-5" />
            </SheetTrigger>
            <SheetContent side="right" className="p-6">
              <SheetHeader className="p-0">
                <SheetTitle>
                  <Image src="/brand/bimster2-navy.png" alt="Bimster" width={934} height={315} className="h-6 w-auto" />
                </SheetTitle>
              </SheetHeader>
              <nav className="flex flex-col">
                {[{ href: "/", label: t.nav.home }, ...nav, { href: "/contact", label: t.nav.contact }, { href: "/login", label: t.nav.login }].map((n) => (
                  <Link key={n.href} href={n.href} className="rounded-md px-2 py-2.5 font-bold capitalize hover:bg-accent">
                    {n.label}
                  </Link>
                ))}
              </nav>
            </SheetContent>
          </Sheet>
        </div>
      </div>
    </header>
  )
}
