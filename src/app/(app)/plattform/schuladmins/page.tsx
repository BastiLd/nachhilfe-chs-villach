import type { Metadata } from "next"

import { PageHeader } from "@/components/dashboard/page-header"
import { SchuladminsScreen } from "@/components/screens/plattform"

export const metadata: Metadata = { title: "Schuladmins" }

export default function Page() {
  return (
    <div className="grid grid-cols-1 gap-gross">
      <PageHeader eyebrow="Plattform-Admin" title="Schuladmins" description="Wer welche Schule verwaltet. Nur du lädst Schuladmins ein." />
      <SchuladminsScreen />
    </div>
  )
}
