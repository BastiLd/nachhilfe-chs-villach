import type { Metadata } from "next"

import { PageHeader } from "@/components/dashboard/page-header"
import { PlattformUebersicht } from "@/components/plattform/uebersicht"

export const metadata: Metadata = { title: "Übersicht" }

export default function Page() {
  return (
    <div className="grid grid-cols-1 gap-gross">
      <PageHeader eyebrow="Plattform-Admin" title="Übersicht" description="Was gerade offen ist, alle Einstellungen und die Schulen." />
      <PlattformUebersicht />
    </div>
  )
}
