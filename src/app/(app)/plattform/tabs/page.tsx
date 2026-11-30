import type { Metadata } from "next"

import { PageHeader } from "@/components/dashboard/page-header"
import { TabsVerwaltung } from "@/components/plattform/tabs-verwaltung"

export const metadata: Metadata = { title: "Menüs & Tabs" }

export default function Page() {
  return (
    <div className="grid grid-cols-1 gap-gross">
      <PageHeader eyebrow="Plattform-Admin" title="Menüs & Tabs" description="Welche Menüpunkte sieht welche Rolle an welcher Schule? Was aus ist, ist auch als Funktion aus." />
      <TabsVerwaltung />
    </div>
  )
}
