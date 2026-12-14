"use client"

import Link from "@/components/locale-link"
import { useI18n } from "@/lib/i18n"

export function SiteFooter() {
  const { t } = useI18n()
  return (
    <footer className="mt-auto bg-white px-6 pb-6 sm:px-10">
      <div className="mx-auto flex max-w-5xl flex-col items-center justify-between gap-3 border-t border-zinc-200 pt-5 text-sm text-zinc-500 sm:flex-row">
        <p>© 2026 Bimster. {t.footer.rights}</p>
        <nav className="flex items-center gap-6 font-medium">
          <Link href="/about" className="transition-colors hover:text-zinc-800">{t.nav.about}</Link>
          <Link href="/support" className="transition-colors hover:text-zinc-800">{t.nav.guide}</Link>
          <Link href="/privacy" className="transition-colors hover:text-zinc-800">{t.nav.privacy}</Link>
          <Link href="/contact" className="transition-colors hover:text-zinc-800">{t.nav.contact}</Link>
        </nav>
      </div>
    </footer>
  )
}
