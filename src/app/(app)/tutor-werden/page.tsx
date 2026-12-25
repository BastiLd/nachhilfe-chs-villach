import type { Metadata } from "next"

import { TutorWerdenKopf, TutorWerdenScreen } from "@/components/screens/tutor-werden"

export const metadata: Metadata = { title: "Tutor werden" }

export default function Page() {
  return (
    <div className="grid grid-cols-1 gap-gross">
      <TutorWerdenKopf />
      <TutorWerdenScreen />
    </div>
  )
}
