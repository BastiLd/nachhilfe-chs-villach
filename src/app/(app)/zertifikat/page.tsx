import type { Metadata } from "next"

import { PageHeader } from "@/components/dashboard/page-header"
import { NurTutor } from "@/components/screens/nur-tutor"
import { ZertifikatScreen } from "@/components/screens/zertifikat"

export const metadata: Metadata = { title: "Zertifikat" }

export default function Page() {
  return (
    <div className="grid grid-cols-1 gap-gross">
      {/* Beim Drucken bleibt nur das Blatt übrig */}
      <div className="nicht-drucken">
        <PageHeader title="Zertifikat" description="Deine Bestätigung über gegebene Nachhilfe, je Schuljahr." />
      </div>
      <NurTutor auchMitStunden>
        <ZertifikatScreen />
      </NurTutor>
    </div>
  )
}
