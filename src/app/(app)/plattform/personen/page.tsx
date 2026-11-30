import type { Metadata } from "next"

import { PageHeader } from "@/components/dashboard/page-header"
import { PersonenScreen } from "@/components/plattform/personen"

export const metadata: Metadata = { title: "Personen & Rollen" }

export default function Page() {
  return (
    <div className="grid grid-cols-1 gap-gross">
      <PageHeader eyebrow="Plattform-Admin" title="Personen & Rollen" description="Schüler, Tutoren, SV, Lehrpersonen und Schuladmins: Rollen geben und nehmen, pausieren, deaktivieren." />
      <PersonenScreen />
    </div>
  )
}
