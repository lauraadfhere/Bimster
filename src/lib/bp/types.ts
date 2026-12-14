export const CATEGORIES = ["Low", "Normal", "Elevated", "Stage 1", "Stage 2", "Severe"] as const
export type Category = (typeof CATEGORIES)[number]

export type ReadingSource = "file" | "bluetooth" | "usb" | "simulated" | "example" | (string & {})

export interface Reading {
  date: string
  time: string
  person: string
  sys: number
  dia: number
  pulse: number | null
  note: string
  source: ReadingSource
  cat: Category
}

export const category = (s: number, d: number): Category =>
  s > 180 || d > 120
    ? "Severe"
    : s >= 140 || d >= 90
      ? "Stage 2"
      : s >= 130 || d >= 80
        ? "Stage 1"
        : s < 90 || d < 60
          ? "Low"
          : s >= 120
            ? "Elevated"
            : "Normal"

export const isTest = (r: Reading) => r.source === "simulated" || r.source === "example"

export const readingKey = (r: Reading) =>
  [r.date, r.time, r.person, r.sys, r.dia, r.pulse, r.source].join("|")

export const byTime = (a: Reading, b: Reading) => (a.date + a.time).localeCompare(b.date + b.time)

export const CATEGORY_STYLE: Record<Category, { dot: string; text: string; bar: string; hex: string }> = {
  Low: { dot: "bg-sky-500", text: "text-sky-700", bar: "bg-sky-500", hex: "#0ea5e9" },
  Normal: { dot: "bg-emerald-500", text: "text-emerald-700", bar: "bg-emerald-500", hex: "#10b981" },
  Elevated: { dot: "bg-yellow-400", text: "text-yellow-800", bar: "bg-yellow-400", hex: "#facc15" },
  "Stage 1": { dot: "bg-orange-500", text: "text-orange-700", bar: "bg-orange-500", hex: "#f97316" },
  "Stage 2": { dot: "bg-red-600", text: "text-red-700", bar: "bg-red-600", hex: "#dc2626" },
  Severe: { dot: "bg-red-900", text: "text-red-900", bar: "bg-red-900", hex: "#7f1d1d" },
}
