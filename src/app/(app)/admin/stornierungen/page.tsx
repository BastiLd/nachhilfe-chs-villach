import type { Metadata } from "next"

import { PageHeader } from "@/components/dashboard/page-header"
import { StornierungenScreen } from "@/components/screens/admin-stornierungen"

export const metadata: Metadata = { title: "Absagen" }

export default function Page() {
  return (
    <div className="grid grid-cols-1 gap-gross">
      <PageHeader eyebrow="Verwaltung" title="Absagen" description="Abgesagte Termine: wer abgesagt hat und ob rechtzeitig." />
      <StornierungenScreen />
    </div>
  )
}
