"use client"

import { useEffect } from "react"

import { klickWelle } from "@/components/bewegung/klick-welle"
import { knopfPhysik } from "@/components/bewegung/knopf-physik"
import { licht } from "@/components/bewegung/licht"
import { neigung } from "@/components/bewegung/neigung"
import { angekommen, sprung } from "@/components/bewegung/sprung"
import { Tipps } from "@/components/bewegung/tipps"
import { usePfad } from "@/hooks/use-pfad"

/**
 * Bewegungen, die überall gelten: Knöpfe mit Physik, Kacheln, die sich zur Maus neigen, das Licht unter der Maus, der
 * Ring beim Klick ins Leere, gleitende Sprünge und die Hinweisblase. Einmal im Root-Layout.
 */
export function Bewegung() {
  const pfad = usePfad()

  useEffect(() => {
    const aufraeumen = [knopfPhysik(), neigung(), licht(), klickWelle(), sprung()]
    return () => aufraeumen.forEach((weg) => weg())
  }, [])

  // Neue Seite mit einer Stelle in der Adresse (…/profil#daten): hinrücken und aufleuchten lassen
  useEffect(() => angekommen(), [pfad])

  return <Tipps />
}
