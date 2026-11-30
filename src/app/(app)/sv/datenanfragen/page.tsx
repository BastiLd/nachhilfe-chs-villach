import type { Metadata } from "next"

import { PageHeader } from "@/components/dashboard/page-header"
import { DatenanfragenScreen } from "@/components/screens/datenanfragen"

export const metadata: Metadata = { title: "Datenanfragen" }

export default function Page() {
  return (
    <div className="grid grid-cols-1 gap-gross">
      <PageHeader
        eyebrow="Schülervertretung"
        title="Datenanfragen"
        description="Auskunft, Berichtigung, Löschung, Einschränkung, Widerspruch und Zustimmungen der Eltern. Jede Anfrage braucht innerhalb eines Monats eine Antwort."
      />
      <DatenanfragenScreen />
    </div>
  )
}
