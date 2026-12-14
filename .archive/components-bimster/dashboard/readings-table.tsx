"use client"

import { useRef, useState } from "react"
import { FileDown, FileUp, Trash2 } from "lucide-react"
import { useReadings } from "@/components/providers/readings-provider"
import { CATEGORY_STYLE } from "@/lib/bp/types"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { PersonSelect } from "./person-select"
import { cn } from "@/lib/utils"

export function ReadingsTable() {
  const { shown, status, rejected, importFile, exportWorkbook, downloadTemplate, clearAll, data } = useReadings()
  const fileRef = useRef<HTMLInputElement>(null)
  const [over, setOver] = useState(false)
  const [armed, setArmed] = useState(false)

  return (
    <Card
      onDragOver={(e) => {
        e.preventDefault()
        setOver(true)
      }}
      onDragLeave={() => setOver(false)}
      onDrop={(e) => {
        e.preventDefault()
        setOver(false)
        const f = e.dataTransfer.files[0]
        if (f) importFile(f)
      }}
      className={cn(over && "ring-2 ring-brand ring-dashed")}
    >
      <CardHeader>
        <div className="flex flex-wrap items-center gap-2">
          <CardTitle className="mr-auto">Readings</CardTitle>
          <PersonSelect className="w-44" />
          <Button variant="outline" size="sm" onClick={downloadTemplate}>
            CSV template
          </Button>
          <Button variant="outline" size="sm" onClick={() => fileRef.current?.click()}>
            <FileUp data-icon="inline-start" /> Import
          </Button>
          <Button size="sm" onClick={exportWorkbook} disabled={!shown.length}>
            <FileDown data-icon="inline-start" /> Export to Excel
          </Button>
          <Button
            variant="destructive"
            size="sm"
            disabled={!data.length}
            onClick={async () => {
              if (!armed) {
                setArmed(true)
                setTimeout(() => setArmed(false), 4000)
                return
              }
              setArmed(false)
              await clearAll()
            }}
          >
            <Trash2 data-icon="inline-start" /> {armed ? "Press again to delete all" : "Clear all"}
          </Button>
        </div>
        <input
          ref={fileRef}
          type="file"
          accept=".csv,.tsv,.txt,.xlsx,.md"
          className="hidden"
          onChange={(e) => {
            const f = e.target.files?.[0]
            if (f) importFile(f)
            e.target.value = ""
          }}
        />
        {(status || rejected.length > 0) && (
          <div>
            <p className="text-sm text-muted-foreground" role="status">
              {status}
            </p>
            {rejected.length > 0 && (
              <ul className="mt-1 list-disc pl-5 text-xs text-muted-foreground">
                {rejected.map((b, i) => (
                  <li key={i}>{b}</li>
                ))}
              </ul>
            )}
          </div>
        )}
      </CardHeader>
      <CardContent>
        <div className="max-h-96 overflow-auto rounded-lg border">
          <Table>
            <TableHeader>
              <TableRow className="bg-muted/60">
                {["Date", "Time", "Person", "Systolic", "Diastolic", "Pulse", "Category", "Note", "Source"].map((h) => (
                  <TableHead key={h} className="whitespace-nowrap">
                    {h}
                  </TableHead>
                ))}
              </TableRow>
            </TableHeader>
            <TableBody>
              {shown.map((r, i) => (
                <TableRow key={i}>
                  <TableCell className="tabular whitespace-nowrap">{r.date}</TableCell>
                  <TableCell className="tabular">{r.time}</TableCell>
                  <TableCell>{r.person || "—"}</TableCell>
                  <TableCell className="tabular font-semibold">{r.sys}</TableCell>
                  <TableCell className="tabular">{r.dia}</TableCell>
                  <TableCell className="tabular">{r.pulse ?? ""}</TableCell>
                  <TableCell>
                    <span className={cn("inline-flex items-center gap-1.5 text-xs font-bold", CATEGORY_STYLE[r.cat].text)}>
                      <span className={cn("size-2 rounded-full", CATEGORY_STYLE[r.cat].dot)} />
                      {r.cat}
                    </span>
                  </TableCell>
                  <TableCell className="max-w-40 truncate text-muted-foreground">{r.note}</TableCell>
                  <TableCell className="text-muted-foreground">{r.source}</TableCell>
                </TableRow>
              ))}
              {!shown.length && (
                <TableRow>
                  <TableCell colSpan={9} className="py-10 text-center text-muted-foreground">
                    No readings yet — connect a device, import a file, or run the simulation.
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </div>
        <p className="mt-3 text-xs text-muted-foreground">
          Drop a .csv, .xlsx or .md file anywhere on this card to import it.
        </p>
      </CardContent>
    </Card>
  )
}
