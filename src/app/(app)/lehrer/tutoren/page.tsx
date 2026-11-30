import { Suspense } from "react"
import type { Metadata } from "next"

import { PageHeader } from "@/components/dashboard/page-header"
import { TutorFinder } from "@/components/tutors/tutor-finder"
import { Skeleton } from "@/components/ui/skeleton"

export const metadata: Metadata = { title: "Tutoren" }

export default function Page() {
  return (
    <div className="grid grid-cols-1 gap-gross">
      <PageHeader eyebrow="Lehrperson" title="Tutoren" description="Alle Schülerinnen und Schüler, die gerade Nachhilfe geben, mit Fächern und Zeiten." />
      <Suspense fallback={<Skeleton className="h-96 rounded-card" />}>
        <TutorFinder />
      </Suspense>
    </div>
  )
}
