import type { Metadata } from "next"

import { PageHeader } from "@/components/dashboard/page-header"
import { NutzerScreen } from "@/components/screens/admin-nutzer"

export const metadata: Metadata = { title: "Nutzer" }

export default function Page() {
  return (
    <div className="grid grid-cols-1 gap-gross">
      <PageHeader eyebrow="Verwaltung" title="Nutzer" description="Alle Personen der Schule: einladen, Rollen vergeben, Konten sperren." />
      <NutzerScreen />
    </div>
  )
}
