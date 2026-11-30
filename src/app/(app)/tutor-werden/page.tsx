import type { Metadata } from "next"

import { PageHeader } from "@/components/dashboard/page-header"
import { TutorWerdenScreen } from "@/components/screens/tutor-werden"

export const metadata: Metadata = { title: "Tutor werden" }

export default function Page() {
  return (
    <div className="grid grid-cols-1 gap-gross">
      <PageHeader title="Tutor werden" description="Hilf anderen in deinen starken Fächern. Ab der 3. Klasse, mit dem Okay deiner Lehrperson." />
      <TutorWerdenScreen />
    </div>
  )
}
