// ===== KI START: Einstellungen der Schule für den Plattform-Admin =====
// Dieselbe Seite wie beim Schuladmin (Fächer, Klassen, Regeln, Module, Datenschutz, Erscheinungsbild mit Dekoration),
// damit der Plattform-Admin alles einstellen kann, ohne die Rolle zu wechseln.
import type { Metadata } from "next"

import { PageHeader } from "@/components/dashboard/page-header"
import { EinstellungenScreen } from "@/components/screens/admin-einstellungen"
import { TESTPERSONEN } from "@/lib/modell"

export const metadata: Metadata = { title: "Schule & Erscheinungsbild" }

export default function Page() {
  return (
    <div className="grid grid-cols-1 gap-gross">
      <PageHeader
        eyebrow="Plattform-Admin"
        title="Schule & Erscheinungsbild"
        description="Alles, was auch der Schuladmin einstellt: Fächer, Klassen, Regeln, Datenschutz und das Erscheinungsbild mit Designs und Dekoration. Design und Dekoration zeigen sich auf den Seiten der Schule, dein eigener Bereich bleibt im Standard-Aussehen."
      />
      <EinstellungenScreen als={TESTPERSONEN.plattform} />
    </div>
  )
}
// ===== KI ENDE: Einstellungen der Schule für den Plattform-Admin =====
