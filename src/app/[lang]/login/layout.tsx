import type { Metadata } from "next"
import { DEFAULT_LOCALE, isLocale } from "@/lib/i18n/config"
import { localeMetadata } from "@/lib/i18n/seo"

export async function generateMetadata({ params }: LayoutProps<"/[lang]/login">): Promise<Metadata> {
  const { lang } = await params
  return { ...localeMetadata(isLocale(lang) ? lang : DEFAULT_LOCALE, "/login", { title: "Log in" }), robots: { index: false, follow: true } }
}

export default function LoginLayout({ children }: LayoutProps<"/[lang]/login">) {
  return children
}
