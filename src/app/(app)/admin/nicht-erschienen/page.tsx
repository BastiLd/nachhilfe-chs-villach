import type { Metadata } from "next"

import { PageHeader } from "@/components/dashboard/page-header"
import { NichtErschienenScreen } from "@/components/screens/admin-nicht-erschienen"

export const metadata: Metadata = { title: "Nicht erschienen" }

export default function Page() {
  return (
    <div className="grid grid-cols-1 gap-gross">
      <PageHeader eyebrow="Verwaltung" title="Nicht erschienen" description="Tutor und Schüler melden Unterschiedliches. Du entscheidest, ob der Termin stattgefunden hat." />
      <NichtErschienenScreen />
    </div>
  )
}
