export const LOCALES = ["en", "fr", "ar"] as const
export type Locale = (typeof LOCALES)[number]
export const DEFAULT_LOCALE: Locale = "en"
export const LOCALE_COOKIE = "bimster-lang"

export const isLocale = (v: unknown): v is Locale => LOCALES.includes(v as Locale)

/* "/dashboard" -> "/en/dashboard"; leaves external, asset, API and already-prefixed paths alone */
export function withLocale(path: string, lang: Locale) {
  if (!path.startsWith("/") || path.startsWith("//") || path.startsWith("/api/") || /\.[a-z0-9]+($|[?#])/i.test(path.split("?")[0])) return path
  const first = path.split(/[/?#]/)[1]
  if (isLocale(first)) return path
  return path === "/" ? `/${lang}` : path.startsWith("/#") || path.startsWith("/?") ? `/${lang}${path.slice(1)}` : `/${lang}${path}`
}

/* "/fr/dashboard/alerts" -> "/dashboard/alerts" */
export function stripLocale(pathname: string) {
  const first = pathname.split("/")[1]
  return isLocale(first) ? pathname.slice(first.length + 1) || "/" : pathname
}

export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000").replace(/\/$/, "")
