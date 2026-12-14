"use client"

import { createContext, useCallback, useContext, useEffect, type ReactNode } from "react"
import { useRouter } from "next/navigation"
import { dictionaries, type Dict, type Lang } from "./dictionaries"
import { DEFAULT_LOCALE, LOCALE_COOKIE, stripLocale, withLocale } from "./config"

export const LANGS: { code: Lang; label: string }[] = [
  { code: "en", label: "English" },
  { code: "fr", label: "Français" },
  { code: "ar", label: "العربية" },
]

interface I18n {
  lang: Lang
  dir: "ltr" | "rtl"
  t: Dict
  setLang(l: Lang): void
  /* "/dashboard" -> "/fr/dashboard" for the current language */
  href(path: string): string
}

const Ctx = createContext<I18n>({
  lang: DEFAULT_LOCALE,
  dir: "ltr",
  t: dictionaries[DEFAULT_LOCALE],
  setLang: () => {},
  href: (p) => withLocale(p, DEFAULT_LOCALE),
})

export function LanguageProvider({ lang, children }: { lang: Lang; children: ReactNode }) {
  const router = useRouter()

  useEffect(() => {
    document.documentElement.lang = lang
    document.documentElement.dir = lang === "ar" ? "rtl" : "ltr"
  }, [lang])

  const setLang = useCallback(
    (l: Lang) => {
      document.cookie = `${LOCALE_COOKIE}=${l}; path=/; max-age=31536000; samesite=lax`
      const { pathname, search, hash } = window.location
      router.push(withLocale(stripLocale(pathname) + search + hash, l))
    },
    [router],
  )

  const href = useCallback((p: string) => withLocale(p, lang), [lang])

  return <Ctx.Provider value={{ lang, dir: lang === "ar" ? "rtl" : "ltr", t: dictionaries[lang], setLang, href }}>{children}</Ctx.Provider>
}

export const useI18n = () => useContext(Ctx)
