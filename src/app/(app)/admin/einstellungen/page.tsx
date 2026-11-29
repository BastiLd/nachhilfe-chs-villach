import type { Metadata } from "next"

import { PageHeader } from "@/components/dashboard/page-header"
import { EinstellungenScreen } from "@/components/screens/admin-einstellungen"

export const metadata: Metadata = { title: "Einstellungen" }

export default function Page() {
  return (
    <div className="grid grid-cols-1 gap-gross">
      <PageHeader eyebrow="Verwaltung" title="Einstellungen" description="Fächer, Klassen, Regeln, Datenschutz und Aussehen für eure Schule." />
      <EinstellungenScreen />
    </div>
  )
}
