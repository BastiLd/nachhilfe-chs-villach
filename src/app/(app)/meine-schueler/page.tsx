import type { Metadata } from "next"

import { PageHeader } from "@/components/dashboard/page-header"
import { MeineSchuelerScreen } from "@/components/screens/meine-schueler"
import { NurTutor } from "@/components/screens/nur-tutor"

export const metadata: Metadata = { title: "Meine Schüler" }

export default function Page() {
  return (
    <div className="grid grid-cols-1 gap-gross">
      <PageHeader title="Meine Schüler" description="Schülerinnen und Schüler, denen du Nachhilfe gibst." />
      <NurTutor>
        <MeineSchuelerScreen />
      </NurTutor>
    </div>
  )
}
