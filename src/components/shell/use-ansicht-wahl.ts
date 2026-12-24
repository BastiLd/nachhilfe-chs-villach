"use client"

import { useRouter } from "next/navigation"

import { useAnsicht } from "@/components/shell/use-ansicht"
import { personVon } from "@/lib/abfragen"
import { TESTPERSONEN } from "@/lib/modell"
import { ansichten, type Ansicht } from "@/lib/nav"
import { merkeBereich, useAngemeldet, useNurSchueler } from "@/lib/prototype-store"
import { OEFFENTLICH } from "@/lib/schloss"

/**
 * Welche Rollen bei „Ansicht als …“ zur Wahl stehen und wie man wechselt. Gebraucht vom Umschalter in der Kopfzeile
 * (shell/view-as-switcher.tsx) und vom Rechtsklick-Menü (shell/kontext-menue.tsx): Beide zeigen dieselbe Liste.
 */
export function useAnsichtWahl() {
  const router = useRouter()
  const { ansicht, istTutor, daten } = useAnsicht()
  const angemeldet = useAngemeldet()
  const [, setNurSchueler] = useNurSchueler()
  // „Schüler & Tutor“ nur, wenn die Test-Schülerin Tutorin ist (ohne Beispieldaten erst nach einer Freigabe)
  const testTutorin = !!personVon(daten, TESTPERSONEN.schueler)?.rollen.includes("tutor")
  /** Hat die Schule (noch) keine Schuladmins (Plattform → Regeln), ruht die Rolle. Ansehen lässt sie sich trotzdem. */
  const schuladminRuht = !daten.plattform.verwaltung.schuladmin
  const zurWahl = (Object.keys(ansichten) as Ansicht[]).filter((a) => {
    if (a === "tutor") return testTutorin || ansicht === "tutor"
    // Öffentlich nur angemeldet (sonst gibt es die Seiten der Verwaltung gar nicht, shell/sperre.tsx). Auch wenn die
    // Rolle an der Schule ruht, steht sie zur Wahl: Der Plattform-Admin will sehen und herzeigen, was ein Schuladmin sieht.
    if (a === "schuladmin") return ansicht === "schuladmin" || angemeldet
    // Öffentlich steht der Plattform-Admin nie zur Wahl: Hinein geht es nur über den geheimen Weg auf der Startseite
    if (a === "plattform") return ansicht === "plattform" || !OEFFENTLICH
    return true
  })

  function wechseln(ziel: Ansicht) {
    if (ziel === "schueler") setNurSchueler(true)
    if (ziel === "tutor") setNurSchueler(false)
    // SV und Plattform-Admin bleiben auf Schüler-Seiten sie selbst. Wer hier „Schüler“ wählt, will die Test-Schülerin.
    if (ziel === "schueler" || ziel === "tutor") merkeBereich("student")
    router.push(ansichten[ziel].home)
  }

  /** Der kurze Satz unter dem Namen der Rolle */
  function beschreibung(a: Ansicht) {
    if (a === "tutor" && !istTutor && ansicht !== "tutor") return "Testperson wieder mit Tutor-Bereich"
    if (a === "schuladmin" && schuladminRuht) return "Vorschau: Die Rolle ruht gerade an dieser Schule"
    return ansichten[a].beschreibung
  }

  return { ansicht, zurWahl, wechseln, beschreibung, schuladminRuht }
}
