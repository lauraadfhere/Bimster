import { localStamp } from "./device"
import { category, type Reading } from "./types"

/* Invented demonstration cohort. Every reading is marked source "example" so it never mixes with real data. */
export const DEMO_PATIENTS = [
  { name: "Amira Haddad", base: [124, 79], trend: -0.1, pulse: 70 },
  { name: "Daniel Okafor", base: [142, 91], trend: -0.45, pulse: 76 },
  { name: "Sofia Marchetti", base: [116, 74], trend: 0, pulse: 66 },
  { name: "Tom Whitaker", base: [133, 86], trend: 0.2, pulse: 81 },
  { name: "Leila Benali", base: [151, 96], trend: -0.6, pulse: 79 },
  { name: "Grace Liu", base: [97, 63], trend: 0.05, pulse: 62 },
] as const

function mulberry32(seed: number) {
  return () => {
    seed |= 0
    seed = (seed + 0x6d2b79f5) | 0
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

export function demoCohort(today: Date, days = 14): Reading[] {
  const out: Reading[] = []
  DEMO_PATIENTS.forEach((p, pi) => {
    const rnd = mulberry32(1000 + pi * 97)
    const noise = (n: number) => Math.round((rnd() - 0.5) * n)
    for (let i = 0; i < days * 2; i++) {
      const when = new Date(today)
      when.setDate(today.getDate() - days + 1 + (i >> 1))
      when.setHours(i % 2 ? 20 : 7, 10 + Math.floor(rnd() * 40), 0, 0)
      const sys = Math.round(p.base[0] + i * p.trend + (i % 2 ? 3 : 0) + noise(10))
      const dia = Math.round(p.base[1] + i * p.trend * 0.6 + (i % 2 ? 2 : 0) + noise(6))
      out.push({
        ...localStamp(when),
        person: p.name,
        sys,
        dia,
        pulse: p.pulse + noise(10),
        note: rnd() < 0.08 ? "poor sleep" : "",
        source: "example",
        cat: category(sys, dia),
      })
    }
  })
  return out.sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time))
}
