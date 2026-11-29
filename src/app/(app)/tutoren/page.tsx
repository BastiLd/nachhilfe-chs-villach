import { Suspense } from "react"
import type { Metadata } from "next"

import { PageHeader } from "@/components/dashboard/page-header"
import { TutorFinder } from "@/components/tutors/tutor-finder"
import { Skeleton } from "@/components/ui/skeleton"

export const metadata: Metadata = { title: "Finde Tutoren" }

export default function TutorenPage() {
  return (
    <div className="grid grid-cols-1 gap-gross">
      <PageHeader title="Finde Tutoren" description="Schülerinnen und Schüler deiner Schule, die dir in ihren Fächern weiterhelfen." />
      {/* Die Suche liest ?fach=… und ?buchen=… aus der Adresse, deshalb steht sie in Suspense */}
      <Suspense fallback={<Platzhalter />}>
        <TutorFinder />
      </Suspense>
    </div>
  )
}

function Platzhalter() {
  return (
    <div className="grid grid-cols-1 gap-klein" aria-busy="true" aria-label="Suche wird geladen">
      <Skeleton className="h-36 rounded-card" />
      <div className="grid grid-cols-1 gap-klein sm:grid-cols-[repeat(auto-fill,minmax(264px,1fr))]">
        {[0, 1, 2, 3].map((i) => (
          <Skeleton key={i} className="h-96 rounded-card" />
        ))}
      </div>
    </div>
  )
}
