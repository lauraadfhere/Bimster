"use client"

import { useReadings } from "@/components/providers/readings-provider"
import { MeasurePanel } from "@/components/dashboard/measure-panel"
import { KpiCards } from "@/components/dashboard/kpi-cards"
import { SevereBanner } from "@/components/dashboard/insights"

export default function MeasurePage() {
  const { hydrated } = useReadings()
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-black tracking-[-0.02em]">Measure</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Pair a monitor, open a USB link, or play 14 days of simulated packets through the real decoder.
        </p>
      </div>
      <SevereBanner />
      <MeasurePanel />
      {hydrated && <KpiCards />}
    </div>
  )
}
