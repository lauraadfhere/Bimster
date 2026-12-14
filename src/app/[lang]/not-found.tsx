"use client"

import { Suspense } from "react"
import { usePathname } from "next/navigation"
import { ArrowRight, BookOpen, HeartPulse, House, LayoutDashboard } from "lucide-react"
import Link from "@/components/locale-link"
import { Topbar } from "@/components/site/topbar"
import { SiteFooter } from "@/components/site/site-footer"
import { useI18n } from "@/lib/i18n"
import { stripLocale } from "@/lib/i18n/config"

const COPY = {
  en: { title: "This page took a different path", body: "We couldn’t find", tail: "It may have moved, or the link has a typo. These are a good place to start:", home: "Home", dashboard: "Dashboard", measure: "Measure", guide: "Guide", search: "Or use the search in the header." },
  fr: { title: "Cette page a pris un autre chemin", body: "Nous n’avons pas trouvé", tail: "Elle a peut-être été déplacée, ou le lien contient une faute. Commencez plutôt ici :", home: "Accueil", dashboard: "Tableau de bord", measure: "Mesurer", guide: "Guide", search: "Ou utilisez la recherche dans l’en-tête." },
  ar: { title: "هذه الصفحة سلكت طريقًا آخر", body: "لم نتمكن من العثور على", tail: "ربما نُقلت، أو يحتوي الرابط على خطأ. ابدأ من هنا:", home: "الرئيسية", dashboard: "لوحة التحكم", measure: "القياس", guide: "الدليل", search: "أو استخدم البحث في الأعلى." },
}

function MissingPath() {
  return <>{stripLocale(usePathname() || "/")}</>
}

export default function NotFound() {
  const { lang } = useI18n()
  const c = COPY[lang]
  const links = [
    { href: "/", label: c.home, icon: House },
    { href: "/dashboard", label: c.dashboard, icon: LayoutDashboard },
    { href: "/dashboard/measure", label: c.measure, icon: HeartPulse },
    { href: "/support", label: c.guide, icon: BookOpen },
  ]
  return (
    <div className="flex min-h-dvh flex-col bg-[#f4f4f5]">
      <Suspense fallback={<div className="bm-hero h-16" />}>
        <Topbar />
      </Suspense>
      <main className="flex flex-1 items-center px-6 py-20">
        <div className="mx-auto w-full max-w-2xl">
          <p className="tabular text-[7rem] leading-none font-black tracking-tight text-zinc-900 sm:text-[9rem]">404</p>
          <h1 className="mt-4 text-2xl font-extrabold text-zinc-900 sm:text-3xl">{c.title}</h1>
          <p className="mt-3 text-zinc-600">
            {c.body} <code className="bg-white px-1.5 py-0.5 font-mono text-sm text-zinc-900" dir="ltr"><Suspense>
                <MissingPath />
              </Suspense></code>. {c.tail}
          </p>
          <ul className="mt-8 grid gap-px bg-zinc-200 shadow-depth-2 sm:grid-cols-2">
            {links.map((l) => (
              <li key={l.href}>
                <Link href={l.href} className="group flex items-center gap-3 bg-white px-5 py-4 font-bold text-zinc-900 transition hover:bg-zinc-900 hover:text-white">
                  <l.icon className="size-5" />
                  <span className="flex-1">{l.label}</span>
                  <ArrowRight className="size-4 opacity-40 transition group-hover:translate-x-0.5 group-hover:opacity-100 rtl:rotate-180" />
                </Link>
              </li>
            ))}
          </ul>
          <p className="mt-4 text-sm text-zinc-500">{c.search}</p>
        </div>
      </main>
      <SiteFooter />
    </div>
  )
}
