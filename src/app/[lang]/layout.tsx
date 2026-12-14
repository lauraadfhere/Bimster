import { Suspense } from "react"
import type { Metadata } from "next"
import { notFound } from "next/navigation"
import { Archivo, Plus_Jakarta_Sans, IBM_Plex_Sans_Arabic, Geist_Mono } from "next/font/google"
import "../globals.css"
import { ReadingsProvider } from "@/components/providers/readings-provider"
import { Toaster } from "@/components/ui/sonner"
import { TooltipProvider } from "@/components/ui/tooltip"
import { LanguageProvider } from "@/lib/i18n"
import { LOCALES, SITE_URL, isLocale } from "@/lib/i18n/config"
import { localeMetadata } from "@/lib/i18n/seo"
import { NavigationLoader } from "@/components/site/navigation-loader"

const jakarta = Plus_Jakarta_Sans({ variable: "--font-jakarta", subsets: ["latin", "latin-ext"] })
const archivo = Archivo({ variable: "--font-archivo", subsets: ["latin", "latin-ext"], axes: ["wdth"] })
const arabic = IBM_Plex_Sans_Arabic({ variable: "--font-arabic", subsets: ["arabic"], weight: ["400", "500", "600", "700"] })
const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] })

const DESCRIPTION: Record<string, string> = {
  en: "Blood-pressure readings from a monitor or a file in, analysis and an Excel workbook out. Home tracking for households and a cohort view for clinics.",
  fr: "Les mesures de tension d’un tensiomètre ou d’un fichier, analysées et exportées en classeur Excel. Suivi à domicile et vue de cohorte pour les cliniques.",
  ar: "قياسات ضغط الدم من جهاز أو ملف، تحليلها وتصديرها إلى Excel. متابعة منزلية وعرض جماعي للعيادات.",
}

export function generateStaticParams() {
  return LOCALES.map((lang) => ({ lang }))
}

export async function generateMetadata({ params }: LayoutProps<"/[lang]">): Promise<Metadata> {
  const { lang } = await params
  if (!isLocale(lang)) return {}
  return {
    metadataBase: new URL(SITE_URL),
    title: { default: "Bimster — Better Path", template: "%s | Bimster" },
    applicationName: "Bimster",
    ...localeMetadata(lang, "/", { description: DESCRIPTION[lang] }),
  }
}

export default async function RootLayout({ children, params }: LayoutProps<"/[lang]">) {
  const { lang } = await params
  if (!isLocale(lang)) notFound()
  return (
    <html lang={lang} dir={lang === "ar" ? "rtl" : "ltr"} className={`${jakarta.variable} ${archivo.variable} ${arabic.variable} ${geistMono.variable} h-full antialiased`}>
      <body className="min-h-full">
        <LanguageProvider lang={lang}>
          <ReadingsProvider>
            <Suspense fallback={null}>
              <NavigationLoader />
            </Suspense>
            <TooltipProvider>{children}</TooltipProvider>
            <Toaster />
          </ReadingsProvider>
        </LanguageProvider>
      </body>
    </html>
  )
}
