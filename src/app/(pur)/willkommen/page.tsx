import { Suspense } from "react"
import type { Metadata } from "next"

import { WillkommenMitSchritt } from "@/components/screens/willkommen-schritt"

export const metadata: Metadata = { title: "Willkommen" }

/** Begrüßung: eigene Seite ohne App-Hülle (Routen-Gruppe „pur“) */
export default function WillkommenPage() {
  return (
    // Platzhalter: nur die helle Fläche des ersten Schritts. Stünde hier schon die ganze Begrüßung,
    // würde sie beim Eintreffen der Adress-Angaben neu aufgebaut und der Einstiegssatz liefe zweimal an.
    // Die Adresse liest der Browser (so geht die Seite auch als statische Datei, z. B. auf GitHub Pages).
    <Suspense fallback={<div className="min-h-dvh bg-[#F4F1F3]" />}>
      <WillkommenMitSchritt />
    </Suspense>
  )
}
