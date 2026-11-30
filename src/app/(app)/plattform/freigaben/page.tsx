import type { Metadata } from "next"

import { PageHeader } from "@/components/dashboard/page-header"
import { FreigabenScreen } from "@/components/screens/freigaben"

export const metadata: Metadata = { title: "Freigaben" }

export default function Page() {
  return (
    <div className="grid grid-cols-1 gap-gross">
      <PageHeader eyebrow="Plattform-Admin" title="Freigaben" description="Alle Tutor-Anmeldungen in allen Stufen. Du siehst auch, wer erst das Blatt erstellt hat." />
      <FreigabenScreen />
    </div>
  )
}
