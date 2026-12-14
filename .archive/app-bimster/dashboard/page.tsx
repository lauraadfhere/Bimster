"use client"

import { useReadings } from "@/components/providers/readings-provider"
import { daily } from "@/lib/bp/analytics"
import { KpiCards } from "@/components/dashboard/kpi-cards"
import { TrendChart } from "@/components/charts/trend-chart"
import { CategoryBars } from "@/components/dashboard/category-bars"
import { InsightsCard, SevereBanner } from "@/components/dashboard/insights"
import { PersonSelect } from "@/components/dashboard/person-select"

export default function DashboardPage() {
  const { shown, status } = useReadings()
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-black tracking-[-0.02em]">Overview</h1>
          <p className="mt-1 text-sm text-muted-foreground" role="status">
            {status || "Averages, trends and categories for the selected view."}
          </p>
        </div>
        <PersonSelect className="w-52" />
      </div>
      <SevereBanner />
      <KpiCards />
      <div className="grid gap-6 xl:grid-cols-2">
        <TrendChart
          data={daily(shown).map((d) => ({ date: d.date.slice(5), systolic: d.sys, diastolic: d.dia }))}
          description="Average per day for the selected person or cohort"
        />
        <CategoryBars />
      </div>
      <InsightsCard />
    </div>
  )
}
