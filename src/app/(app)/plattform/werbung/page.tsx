import type { Metadata } from "next"

import { PageHeader } from "@/components/dashboard/page-header"
import { WerbungScreen } from "@/components/screens/plattform"

export const metadata: Metadata = { title: "Werbung & Lizenzen" }

export default function Page() {
  return (
    <div className="grid grid-cols-1 gap-gross">
      <PageHeader eyebrow="Plattform-Admin" title="Werbung & Lizenzen" description="Pro Schule: mit Werbung auf der Startseite oder werbefrei." />
      <WerbungScreen />
    </div>
  )
}
