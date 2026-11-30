import type { Metadata } from "next"

import { PageHeader } from "@/components/dashboard/page-header"
import { LehrerStartScreen } from "@/components/screens/lehrer-start"

export const metadata: Metadata = { title: "Startseite" }

export default function Page() {
  return (
    <div className="grid grid-cols-1 gap-gross">
      <PageHeader eyebrow="Lehrperson" title="Nachhilfe an der CHS" description="Schülerinnen und Schüler helfen einander. Hier steht kurz, was Sie dazu wissen müssen." />
      <LehrerStartScreen />
    </div>
  )
}
