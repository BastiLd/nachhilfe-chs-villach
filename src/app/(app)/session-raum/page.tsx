import { Suspense } from "react"
import type { Metadata } from "next"

import { SessionRaumLaden, SessionRaumScreen } from "@/components/screens/session-raum"

export const metadata: Metadata = { title: "Online-Session" }

export default function Page() {
  // Der Screen liest ?termin=… aus der Adresse, deshalb steht er in Suspense. Die Überschrift kommt vom Screen
  // (Vorraum und Raum haben verschiedene).
  return (
    <Suspense fallback={<SessionRaumLaden />}>
      <SessionRaumScreen />
    </Suspense>
  )
}
