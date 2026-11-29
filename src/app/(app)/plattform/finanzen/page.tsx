import type { Metadata } from "next"

import { PageHeader } from "@/components/dashboard/page-header"
import { FinanzenPlattformScreen } from "@/components/screens/finanzen-plattform"

export const metadata: Metadata = { title: "Finanzen" }

export default function Page() {
  return (
    <div className="grid grid-cols-1 gap-gross">
      <PageHeader eyebrow="Plattform-Admin" title="Finanzen" description="Einnahmen, Rechnungen und Kosten über alle Schulen. Nur Zahlen, keine einzelnen Schülerinnen und Schüler." />
      <FinanzenPlattformScreen />
    </div>
  )
}
