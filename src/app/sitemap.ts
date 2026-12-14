import type { MetadataRoute } from "next"
import { LOCALES, SITE_URL } from "@/lib/i18n/config"

const PAGES = ["", "/support", "/about", "/privacy", "/contact"]

export default function sitemap(): MetadataRoute.Sitemap {
  return PAGES.flatMap((page) =>
    LOCALES.map((lang) => ({
      url: `${SITE_URL}/${lang}${page}`,
      changeFrequency: "monthly" as const,
      priority: page === "" ? 1 : 0.6,
      alternates: { languages: Object.fromEntries(LOCALES.map((l) => [l, `${SITE_URL}/${l}${page}`])) },
    })),
  )
}
