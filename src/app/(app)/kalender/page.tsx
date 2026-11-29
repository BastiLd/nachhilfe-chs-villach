import type { Metadata } from "next"

import { PageHeader } from "@/components/dashboard/page-header"
import { KalenderScreen } from "@/components/screens/kalender"

export const metadata: Metadata = { title: "Kalender" }

export default function Page() {
  return (
    <div className="grid grid-cols-1 gap-gross">
      <PageHeader title="Kalender" description="Deine Termine, offene Anfragen und Förderkurse auf einen Blick." />
      <KalenderScreen />
    </div>
  )
}
