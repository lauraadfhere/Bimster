"use client"

import { useReadings } from "@/components/providers/readings-provider"
import { categoryCounts } from "@/lib/bp/analytics"
import { CATEGORY_STYLE } from "@/lib/bp/types"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"

export function CategoryBars() {
  const { shown } = useReadings()
  const counts = categoryCounts(shown)
  return (
    <Card>
      <CardHeader>
        <CardTitle>Readings by category</CardTitle>
        <CardDescription>
          2025 AHA/ACC adult thresholds applied to each reading. “Low” (&lt;90 or &lt;60) is an added common cut-off, not part
          of the guideline.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-3">
        {counts.map((c) => (
          <div key={c.name} className="grid grid-cols-[6.5rem_1fr_4.5rem] items-center gap-3 text-sm">
            <span className="font-semibold">{c.name}</span>
            <span className="h-3 overflow-hidden rounded-md bg-muted">
              <span
                className={`block h-full rounded-md ${CATEGORY_STYLE[c.name as keyof typeof CATEGORY_STYLE].bar} transition-[width] duration-500`}
                style={{ width: `${c.share * 100}%` }}
              />
            </span>
            <span className="tabular text-right text-xs text-muted-foreground">
              {c.value} ({Math.round(c.share * 100)}%)
            </span>
          </div>
        ))}
        <p className="pt-1 text-xs leading-5 text-muted-foreground">
          This is not a diagnosis; a clinician should confirm with properly taken readings.
        </p>
      </CardContent>
    </Card>
  )
}
