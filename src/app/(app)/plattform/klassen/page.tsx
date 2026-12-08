import type { Metadata } from "next"

import { PageHeader } from "@/components/dashboard/page-header"
import { KlassenScreen } from "@/components/plattform/klassen"

export const metadata: Metadata = { title: "Klassenlisten" }

export default function Page() {
  return (
    <div className="grid grid-cols-1 gap-gross">
      <div className="nicht-drucken">
        <PageHeader eyebrow="Plattform-Admin" title="Klassenlisten" description="Wer in welche Klasse geht, mit Klassenvorstand. Zum Ansehen und Ausdrucken." />
      </div>
      <KlassenScreen />
    </div>
  )
}
