import { PatientsGrid } from "@/components/dashboard/patients-grid"
import { SimulationPatients } from "@/components/simulation/simulation-patients"

export default function PatientsPage() {
  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-[1.75rem] leading-tight font-black text-ink">Patients</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          One card per person — latest average, category and trend. The demo cohort is invented data marked “example”.
        </p>
      </div>
      <SimulationPatients />
      <section className="space-y-3">
        <h2 className="text-lg font-extrabold text-ink">Readings by person</h2>
        <PatientsGrid />
      </section>
    </div>
  )
}
