import type { Metadata } from "next"

import { PageHeader } from "@/components/dashboard/page-header"
import { AdminSessionsScreen } from "@/components/screens/admin-sessions"

export const metadata: Metadata = { title: "Sessions" }

export default function Page() {
  return (
    <div className="grid grid-cols-1 gap-gross">
      <PageHeader eyebrow="Verwaltung" title="Sessions" description="Alle Nachhilfe-Termine der Schule auf einen Blick." />
      <AdminSessionsScreen />
    </div>
  )
}
