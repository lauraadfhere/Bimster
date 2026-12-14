import { PatientsGrid } from "@/components/dashboard/patients-grid"

export default function PatientsPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-black tracking-[-0.02em]">Patients</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          One card per person — latest average, category and trend. The demo cohort is invented data marked “example”.
        </p>
      </div>
      <PatientsGrid />
    </div>
  )
}
