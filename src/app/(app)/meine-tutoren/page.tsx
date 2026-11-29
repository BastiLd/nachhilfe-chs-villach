import type { Metadata } from "next"

import { PageHeader } from "@/components/dashboard/page-header"
import { MeineTutorenListe } from "@/components/tutors/meine-tutoren"

export const metadata: Metadata = { title: "Meine Tutoren" }

export default function MeineTutorenPage() {
  return (
    <div className="grid grid-cols-1 gap-gross">
      <PageHeader title="Meine Tutoren" description="Bei ihnen warst du schon oder hast einen Termin. Ein Klick, und du fragst den nächsten an." />
      <MeineTutorenListe />
    </div>
  )
}
