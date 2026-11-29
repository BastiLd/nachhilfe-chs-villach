import type { Metadata } from "next"

import { PageHeader } from "@/components/dashboard/page-header"
import { SchulenScreen } from "@/components/screens/plattform"

export const metadata: Metadata = { title: "Schulen" }

export default function Page() {
  return (
    <div className="grid grid-cols-1 gap-gross">
      <PageHeader eyebrow="Plattform-Admin" title="Schulen" description="Alle Schulen auf der Plattform, mit Lizenz und Nutzung in Zahlen." />
      <SchulenScreen />
    </div>
  )
}
