import type { Metadata } from "next"
import { Nunito, Geist_Mono } from "next/font/google"
import "./globals.css"
import { ReadingsProvider } from "@/components/providers/readings-provider"
import { SiteHeader } from "@/components/site/header"
import { SiteFooter } from "@/components/site/footer"
import { ChatWidget } from "@/components/site/chat-widget"
import { Toaster } from "@/components/ui/sonner"
import { TooltipProvider } from "@/components/ui/tooltip"

const nunito = Nunito({ variable: "--font-nunito", subsets: ["latin"] })
const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] })

export const metadata: Metadata = {
  title: { default: "Bimster — know your numbers", template: "%s | Bimster" },
  description:
    "Blood-pressure readings from a monitor or a file in, analysis and an Excel workbook out. Home tracking for households and a cohort view for clinics.",
}

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${nunito.variable} ${geistMono.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col">
        <ReadingsProvider>
          <TooltipProvider>
            <SiteHeader />
            <div className="flex-1">{children}</div>
            <SiteFooter />
          </TooltipProvider>
          <ChatWidget />
          <Toaster />
        </ReadingsProvider>
      </body>
    </html>
  )
}
