import type { Metadata } from "next"

import { PageHeader } from "@/components/dashboard/page-header"
import { FinanzenSchuleScreen } from "@/components/screens/finanzen-schule"

export const metadata: Metadata = { title: "Finanzen" }

export default function Page() {
  return (
    <div className="grid grid-cols-1 gap-gross">
      <PageHeader eyebrow="Verwaltung" title="Finanzen" description="Was die App eure Schule kostet, eure Rechnungen und was die Nachhilfe wert ist." />
      <FinanzenSchuleScreen />
    </div>
  )
}
