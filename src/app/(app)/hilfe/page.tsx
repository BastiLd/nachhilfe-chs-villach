import type { Metadata } from "next"

import { PageHeader } from "@/components/dashboard/page-header"
import { HilfeScreen } from "@/components/screens/hilfe"

export const metadata: Metadata = { title: "Hilfe" }

export default function Page() {
  return (
    <div className="grid grid-cols-1 gap-gross">
      <PageHeader title="Hilfe" description="Antworten auf die häufigsten Fragen, passend zu deiner Rolle." />
      <HilfeScreen />
    </div>
  )
}
