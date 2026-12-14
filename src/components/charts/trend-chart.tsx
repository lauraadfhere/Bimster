"use client"

import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"

export interface TrendPoint {
  date: string
  systolic: number
  diastolic: number
}

export function TrendChart({ data, title = "Daily average, mm Hg", description }: { data: TrendPoint[]; title?: string; description?: string }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>{title}</CardTitle>
        {description && <CardDescription>{description}</CardDescription>}
      </CardHeader>
      <CardContent>
        {data.length ? (
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={data} margin={{ top: 8, right: 12, bottom: 0, left: -12 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--border)" />
                <XAxis dataKey="date" tick={{ fontSize: 11 }} tickLine={false} axisLine={false} minTickGap={24} />
                <YAxis domain={["auto", "auto"]} tick={{ fontSize: 11 }} tickLine={false} axisLine={false} width={40} />
                <Tooltip
                  contentStyle={{ borderRadius: 10, border: "1px solid var(--border)", fontSize: 13 }}
                  formatter={(v) => [`${Math.round(Number(v))} mm Hg`]}
                />
                <Line name="Systolic" type="monotone" dataKey="systolic" stroke="var(--sys)" strokeWidth={2.5} dot={{ r: 3 }} />
                <Line name="Diastolic" type="monotone" dataKey="diastolic" stroke="var(--dia)" strokeWidth={2.5} dot={{ r: 3 }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        ) : (
          <p className="py-16 text-center text-sm text-muted-foreground">No readings yet for this view.</p>
        )}
        <div className="mt-3 flex items-center gap-5 text-xs font-medium text-muted-foreground">
          <span className="inline-flex items-center gap-1.5">
            <span className="inline-block h-0.5 w-4 rounded bg-sys" /> Systolic
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="inline-block h-0.5 w-4 rounded bg-dia" /> Diastolic
          </span>
        </div>
      </CardContent>
    </Card>
  )
}
