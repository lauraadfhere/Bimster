import type { Metadata } from "next"
import { DEFAULT_LOCALE, LOCALES, SITE_URL, type Locale } from "./config"

const OG_LOCALE: Record<Locale, string> = { en: "en_GB", fr: "fr_FR", ar: "ar_DZ" }

/* canonical + hreflang alternates for a page path ("/" or "/about") in every locale */
export function localeMetadata(lang: Locale, path: string, meta: { title?: string; description?: string } = {}): Metadata {
  const suffix = path === "/" ? "" : path
  return {
    ...meta,
    alternates: {
      canonical: `/${lang}${suffix}`,
      languages: { ...Object.fromEntries(LOCALES.map((l) => [l, `/${l}${suffix}`])), "x-default": `/${DEFAULT_LOCALE}${suffix}` },
    },
    openGraph: {
      type: "website",
      siteName: "Bimster",
      url: `${SITE_URL}/${lang}${suffix}`,
      locale: OG_LOCALE[lang],
      ...(meta.title ? { title: meta.title } : {}),
      ...(meta.description ? { description: meta.description } : {}),
    },
  }
}
