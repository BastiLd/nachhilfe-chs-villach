import type { Metadata } from "next"

import { PageHeader } from "@/components/dashboard/page-header"
import { ImpressumText } from "@/components/screens/datenschutz"

export const metadata: Metadata = { title: "Impressum" }

export default function Page() {
  return (
    <div className="grid grid-cols-1 gap-gross">
      <PageHeader eyebrow="Rechtliches" title="Offenlegung und Impressum" description="Wer hinter dem Projekt steht, und was vor dem echten Start noch ergänzt wird." />
      <ImpressumText />
    </div>
  )
}
