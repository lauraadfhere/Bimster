"use client"

import { useReadings } from "@/components/providers/readings-provider"
import { insights } from "@/lib/bp/analytics"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"

export function InsightsCard() {
  const { shown } = useReadings()
  return (
    <Card>
      <CardHeader>
        <CardTitle>What the numbers show</CardTitle>
      </CardHeader>
      <CardContent>
        <ul className="space-y-2.5">
          {insights(shown).map((t, i) => (
            <li key={i} className="flex gap-3 text-sm leading-6">
              <span className="mt-2.5 size-1.5 shrink-0 rounded-full bg-brand" />
              {t}
            </li>
          ))}
        </ul>
      </CardContent>
    </Card>
  )
}

export function SevereBanner() {
  const { shown } = useReadings()
  const sev = shown.filter((r) => r.cat === "Severe").length
  if (!sev) return null
  return (
    <p className="rounded-xl border border-red-300 bg-red-50 px-4 py-3 text-sm font-semibold text-red-800" role="alert">
      {sev} reading(s) above 180 systolic or 120 diastolic. If this is recent, rest and measure again; if it stays that
      high, contact a doctor now. With chest pain, breathlessness, weakness, confusion or vision changes, call
      emergency services.
    </p>
  )
}
