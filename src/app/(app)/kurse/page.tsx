import type { Metadata } from "next"

import { PageHeader } from "@/components/dashboard/page-header"
import { KurseScreen } from "@/components/screens/kurse"

export const metadata: Metadata = { title: "Kursangebote" }

export default function Page() {
  return (
    <div className="grid grid-cols-1 gap-gross">
      <PageHeader title="Kursangebote" description="Förderkurse von Lehrpersonen für deine Klasse. Anmelden geht mit einem Klick, solange Plätze frei sind." />
      <KurseScreen />
    </div>
  )
}
