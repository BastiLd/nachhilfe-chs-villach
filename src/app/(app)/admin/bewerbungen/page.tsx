import type { Metadata } from "next"

import { PageHeader } from "@/components/dashboard/page-header"
import { FreigabenScreen } from "@/components/screens/freigaben"

export const metadata: Metadata = { title: "Freigaben" }

export default function Page() {
  return (
    <div className="grid grid-cols-1 gap-gross">
      <PageHeader eyebrow="Verwaltung" title="Freigaben" description="Wer Nachhilfe geben möchte, lädt ein von der Lehrperson unterschriebenes Blatt hoch. Hier siehst du es und gibst frei." />
      <FreigabenScreen />
    </div>
  )
}
