import type { Metadata } from "next"

import { NichtGefunden } from "@/components/nicht-gefunden"

export const metadata: Metadata = { title: "Seite nicht gefunden" }

/** Eigene 404-Seite (auch für alle unbekannten Adressen): ohne App-Hülle, mit Wegen zurück */
export default function NotFound() {
  return <NichtGefunden />
}
