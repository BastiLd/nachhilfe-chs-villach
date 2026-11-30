import type { Metadata } from "next"

import { PageHeader } from "@/components/dashboard/page-header"
import { RegelnScreen } from "@/components/plattform/regeln"

export const metadata: Metadata = { title: "Regeln & Benachrichtigungen" }

export default function Page() {
  return (
    <div className="grid grid-cols-1 gap-gross">
      <PageHeader eyebrow="Plattform-Admin" title="Regeln & Benachrichtigungen" description="Wer freigibt, wer wann Bescheid bekommt, ab welcher Klasse, Kontakt, Hilfe-Bot und Beispieldaten." />
      <RegelnScreen />
    </div>
  )
}
