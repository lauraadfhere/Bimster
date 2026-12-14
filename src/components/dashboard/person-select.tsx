"use client"

import { useReadings } from "@/components/providers/readings-provider"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"

export function PersonSelect({ className }: { className?: string }) {
  const { person, persons, setPerson } = useReadings()
  if (persons.length < 2) return null
  return (
    <Select value={person === "*" ? "*" : `=${person}`} onValueChange={(v) => setPerson(v === "*" ? "*" : String(v).slice(1))}>
      <SelectTrigger className={className} aria-label="Person">
        <SelectValue>{(v: string) => (v === "*" ? "Everyone" : String(v).slice(1) || "(no name)")}</SelectValue>
      </SelectTrigger>
      <SelectContent>
        <SelectItem value="*">Everyone</SelectItem>
        {persons.map((p) => (
          <SelectItem key={p || "(none)"} value={`=${p}`}>
            {p || "(no name)"}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  )
}
