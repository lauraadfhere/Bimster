/* The validated simulation datasets shipped in public/simulations. */

export type ScenarioId = "peterson" | "jackobe"

export interface Scenario {
  id: ScenarioId
  file: string
  patient: string
  label: string
  kind: "condition" | "healthy"
  summary: string
}

export const SCENARIOS: Scenario[] = [
  {
    id: "peterson",
    file: "peterson_hypertension.csv",
    patient: "Peterson",
    label: "Hypertension",
    kind: "condition",
    summary: "Treated hypertension with scripted events: morning surges, drops after medication, a missed dose, a night crisis, low oxygen, fever and a sensor dropout.",
  },
  {
    id: "jackobe",
    file: "jackobe_healthy.csv",
    patient: "Jackobe",
    label: "Healthy control",
    kind: "healthy",
    summary: "Healthy adult over the same seven days. Every reading should pass without a single alert.",
  },
]

export const scenarioById = (id: unknown) => SCENARIOS.find((s) => s.id === id)
