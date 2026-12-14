"use client"

import { ChevronDown, FileDown, FileSpreadsheet, FileText, Users } from "lucide-react"
import { toast } from "sonner"
import { useReadings } from "@/components/providers/readings-provider"
import { download, workbook } from "@/lib/bp/xlsx"
import type { Reading } from "@/lib/bp/types"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"

const slug = (s: string) => s.trim().toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "readings"
const stamp = (list: Reading[]) => (list.length ? `${list[0].date}_to_${list.at(-1)!.date}` : "empty")

function csv(list: Reading[]) {
  const q = (v: unknown) => {
    const s = v == null ? "" : String(v)
    return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s
  }
  const rows = [["date", "time", "systolic", "diastolic", "pulse", "person", "note", "source", "category"]]
  list.forEach((r) => rows.push([r.date, r.time, String(r.sys), String(r.dia), r.pulse == null ? "" : String(r.pulse), r.person, r.note, r.source, r.cat]))
  return new Blob(["\uFEFF" + rows.map((r) => r.map(q).join(",")).join("\r\n")], { type: "text/csv;charset=utf-8" })
}

export function ExportMenu() {
  const { shown, data, person, persons, downloadTemplate } = useReadings()
  const label = person === "*" ? "everyone" : person || "no-name"
  const several = person === "*" && persons.length > 1

  const xlsx = (list: Reading[], who: string) => {
    if (!list.length) return toast.error("Nothing to export for this filter.")
    download(`bimster_${slug(who)}_${stamp(list)}.xlsx`, workbook(list))
    toast.success(`Excel workbook ready — ${list.length} reading(s), sheets Readings, Summary and Daily.`)
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger className="inline-flex items-center gap-2 rounded-md bg-[#107c41] px-3.5 py-2 text-sm font-bold text-white shadow-depth-2 transition hover:bg-[#0c6634]">
        <FileSpreadsheet className="size-4" /> Export Excel <ChevronDown className="size-3.5 opacity-80" />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-72">
        <DropdownMenuGroup>
          <DropdownMenuLabel>Excel workbook (.xlsx)</DropdownMenuLabel>
          <DropdownMenuItem onClick={() => xlsx(shown, label)}>
            <FileSpreadsheet className="text-[#107c41]" />
            <span className="flex-1">Current view — {person === "*" ? "everyone" : person || "(no name)"}</span>
            <span className="text-xs text-muted-foreground">{shown.length}</span>
          </DropdownMenuItem>
          {several &&
            persons.map((p) => {
              const list = data.filter((r) => r.person === p)
              return (
                <DropdownMenuItem key={p || "(none)"} onClick={() => xlsx(list, p || "no-name")}>
                  <Users className="text-muted-foreground" />
                  <span className="flex-1">{p || "(no name)"} only</span>
                  <span className="text-xs text-muted-foreground">{list.length}</span>
                </DropdownMenuItem>
              )
            })}
        </DropdownMenuGroup>
        {several && <p className="px-2 pb-1.5 text-[11px] leading-4 text-muted-foreground">Several people: export one person for a clean Summary sheet.</p>}
        <DropdownMenuSeparator />
        <DropdownMenuGroup>
          <DropdownMenuLabel>Other formats</DropdownMenuLabel>
          <DropdownMenuItem
            onClick={() => (shown.length ? download(`bimster_${slug(label)}_${stamp(shown)}.csv`, csv(shown)) : toast.error("Nothing to export for this filter."))}
          >
            <FileText />
            CSV of the current view
          </DropdownMenuItem>
          <DropdownMenuItem onClick={downloadTemplate}>
            <FileDown />
            Empty import template
          </DropdownMenuItem>
        </DropdownMenuGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
