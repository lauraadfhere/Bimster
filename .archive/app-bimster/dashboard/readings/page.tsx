import { ReadingsTable } from "@/components/dashboard/readings-table"

export default function ReadingsPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-black tracking-[-0.02em]">Readings</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Import files, filter by person, and export the Excel workbook.
        </p>
      </div>
      <ReadingsTable />
    </div>
  )
}
