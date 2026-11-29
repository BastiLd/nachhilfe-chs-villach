import type { Metadata } from "next"

import { Startseite } from "@/components/home/startseite"

export const metadata: Metadata = { title: "Startseite" }

/** Startseite im Schüler-Bereich. Alles darauf kommt aus dem Bestand der aktuellen Person, deshalb lebt sie im Browser. */
export default function StartPage() {
  return <Startseite />
}
