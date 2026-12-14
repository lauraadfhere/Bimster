import type { Metadata } from "next"
import { DEFAULT_LOCALE, isLocale } from "@/lib/i18n/config"
import { localeMetadata } from "@/lib/i18n/seo"
import Link from "@/components/locale-link"
import { BookOpen, LifeBuoy, Stethoscope } from "lucide-react"
import { Topbar } from "@/components/site/topbar"
import { SiteFooter } from "@/components/site/site-footer"

const META = {
  title: "Contact",
  description: "Reach the Bimster team for support, clinic deployments or device questions.",
}

export async function generateMetadata({ params }: PageProps<"/[lang]/contact">): Promise<Metadata> {
  const { lang } = await params
  return localeMetadata(isLocale(lang) ? lang : DEFAULT_LOCALE, "/contact", META)
}

const ROUTES = [
  {
    icon: LifeBuoy,
    title: "Something is not working",
    body: "Most connection problems are covered in the troubleshooting table.",
    link: { href: "/support#troubleshooting", label: "Troubleshooting" },
  },
  {
    icon: BookOpen,
    title: "How do I…",
    body: "Measuring, connecting a monitor, importing a file and the Excel export.",
    link: { href: "/support", label: "Read the guide" },
  },
  {
    icon: Stethoscope,
    title: "Clinic deployment",
    body: "Accounts, the clinician role and the patient cohort run on the Parse backend.",
    link: { href: "/dashboard/patients", label: "See the cohort view" },
  },
]

export default function ContactPage() {
  return (
    <div className="flex min-h-dvh flex-col bg-white">
      <Topbar />
      <main>
        <div className="border-b bg-background">
          <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6">
            <h1 className="text-3xl font-black tracking-[-0.02em] text-brand-deep md:text-4xl">Contact</h1>
            <p className="mt-3 max-w-2xl text-muted-foreground">
              Pick the route that fits. For a medical emergency, call emergency services — not us.
            </p>
          </div>
        </div>
        <div className="mx-auto grid max-w-4xl gap-4 px-4 py-12 sm:px-6 md:grid-cols-3">
          {ROUTES.map((r) => (
            <div key={r.title} className="flex flex-col rounded-xl border p-5">
              <r.icon className="size-6 text-brand" />
              <h2 className="mt-4 font-extrabold">{r.title}</h2>
              <p className="mt-1 flex-1 text-sm leading-6 text-muted-foreground">{r.body}</p>
              <Link href={r.link.href} className="mt-4 text-sm font-bold text-brand hover:underline">
                {r.link.label} →
              </Link>
            </div>
          ))}
        </div>
      </main>
      <SiteFooter />
    </div>
  )
}
