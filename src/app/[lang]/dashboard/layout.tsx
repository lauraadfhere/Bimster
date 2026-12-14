import type { Metadata } from "next"
import { DashboardShell } from "@/components/dashboard/shell"

export const metadata: Metadata = { title: "Dashboard", robots: { index: false, follow: false } }

export default function DashboardLayout({ children }: LayoutProps<"/[lang]/dashboard">) {
  return <DashboardShell>{children}</DashboardShell>
}
