import { Suspense } from "react"
import type { Metadata } from "next"

import { PageHeader } from "@/components/dashboard/page-header"
import { TutorFinder } from "@/components/tutors/tutor-finder"
import { Skeleton } from "@/components/ui/skeleton"

export const metadata: Metadata = { title: "Tutoren" }

export default function Page() {
  return (
    <div className="grid grid-cols-1 gap-gross">
      <PageHeader eyebrow="Schülervertretung" title="Tutoren" description="Alle, die gerade Nachhilfe geben. Pausieren könnt ihr unter „Freigaben“." />
      <Suspense fallback={<Skeleton className="h-96 rounded-card" />}>
        <TutorFinder />
      </Suspense>
    </div>
  )
}
