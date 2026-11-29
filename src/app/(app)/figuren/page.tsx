import type { Metadata } from "next"

import { FigurenWerkstatt } from "@/components/avatar/figuren-werkstatt"

export const metadata: Metadata = { title: "Figuren-Werkstatt" }

/** Prüfseite: zeigt alle Figuren-Teile nebeneinander (nicht im Menü verlinkt) */
export default function FigurenPage() {
  return <FigurenWerkstatt />
}
