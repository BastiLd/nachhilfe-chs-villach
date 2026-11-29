import type { Metadata } from "next"

import { AdminStartScreen } from "@/components/screens/admin-start"

export const metadata: Metadata = { title: "Verwaltung" }

// Begrüßung, Kennzahlen und Aufgaben kommen aus dem Bestand im Browser: Der Screen bringt seinen Seitenkopf selbst mit.
export default function Page() {
  return <AdminStartScreen />
}
