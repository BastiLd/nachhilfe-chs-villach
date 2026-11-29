import type { Metadata } from "next"

import { PageHeader } from "@/components/dashboard/page-header"
import { BewerbungenScreen } from "@/components/screens/admin-bewerbungen"

export const metadata: Metadata = { title: "Bewerbungen" }

export default function Page() {
  return (
    <div className="grid grid-cols-1 gap-gross">
      <PageHeader eyebrow="Verwaltung" title="Bewerbungen" description="Schülerinnen und Schüler, die Nachhilfe geben möchten. Buchbar sind sie erst nach deiner Freigabe." />
      <BewerbungenScreen />
    </div>
  )
}
