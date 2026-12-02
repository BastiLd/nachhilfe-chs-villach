import { Suspense } from "react"
import type { Metadata, Viewport } from "next"

import { WillkommenMitSchritt } from "@/components/screens/willkommen-schritt"
import { Anmeldung } from "@/components/shell/echt-tor"
import { ECHT } from "@/lib/fassung"

export const metadata: Metadata = { title: "Willkommen" }

// Die Begrüßung ist immer hell, auch im dunklen Design: Die Leiste des Browsers am Handy bekommt die Farbe der
// Bühne (Schritt 1) statt des Dunkelblaus der App. Die übrigen Angaben (z. B. viewportFit) kommen vom Layout.
export const viewport: Viewport = { themeColor: "#F4F1F3" }

/** Begrüßung: eigene Seite ohne App-Hülle (Routen-Gruppe „pur“) */
export default function WillkommenPage() {
  // Die Begrüßung arbeitet mit der Test-Schülerin: In der echten App kommt sie erst nach der Anmeldung
  if (ECHT) return <Anmeldung />
  return (
    // Platzhalter: nur die helle Fläche des ersten Schritts. Stünde hier schon die ganze Begrüßung,
    // würde sie beim Eintreffen der Adress-Angaben neu aufgebaut und der Einstiegssatz liefe zweimal an.
    // Die Adresse liest der Browser (so geht die Seite auch als statische Datei, z. B. auf GitHub Pages).
    <Suspense fallback={<div className="min-h-dvh bg-[#F4F1F3]" />}>
      <WillkommenMitSchritt />
    </Suspense>
  )
}
