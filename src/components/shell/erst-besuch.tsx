"use client"

// Drei Dinge, die der Server nicht wissen kann, weil sie nur im Browser liegen:
//
//  1. Allererster Besuch der Startseite: weiter zur Begrüßung (/willkommen). Damit vorher nicht kurz das
//     Dashboard aufblitzt, bleibt die Hülle unsichtbar, bis weitergeleitet ist.
//  2. Es gibt gespeicherte Änderungen: Der Server zeichnet immer die unveränderten Beispieldaten. Damit
//     nach dem Laden nicht erst die Beispieldaten und dann der eigene Stand zu sehen sind (Zahlen und
//     Listen springen um), bleibt der Seiteninhalt unsichtbar, bis der Browser den Stand eingelesen hat.
//  3. Die Schule hat ein eigenes Erscheinungsbild gespeichert: Damit nicht erst die Standard-Farben (Seitenleiste,
//     Kopfzeile, Überschriften-Schrift) aufblitzen, bleibt die ganze Hülle unsichtbar, bis shell/erscheinungsbild.tsx
//     das CSS der Schule eingesetzt hat (es löst das Merkmal selbst). Im Plattform-Bereich gilt das Aussehen der
//     Schule nicht, dort wird nichts verdeckt.
//
// Alles stellt ein kleines Skript im <head> fest, noch bevor der Browser zeichnet (START_SKRIPT in
// lib/start-skript.ts, siehe die Next-Anleitung „Preventing flash before hydration“). Es setzt nur Merkmale am
// <html>-Element; die Regeln dazu stehen in globals.css. Dieses Bauteil löst 1 und 2 wieder. Sicherheitsnetz in
// der CSS: Nach kurzer Zeit wird in jedem Fall alles sichtbar.

import { useEffect, useLayoutEffect } from "react"
import { useRouter } from "next/navigation"

import { usePfad } from "@/hooks/use-pfad"
import { useBereit, useDaten } from "@/lib/prototype-store"
import { ERSTBESUCH, LOKAL } from "@/lib/start-skript"

/** Steht die Weiterleitung zur Begrüßung an? (Dann soll auch kein Dialog davor aufgehen.) */
export function wirdBegruesst(begruesst: boolean, pathname: string) {
  return !begruesst && pathname === "/"
}

export function ErstBesuch() {
  const router = useRouter()
  const pathname = usePfad()
  const bereit = useBereit()
  const begruesst = useDaten().begruesst
  const weiter = bereit && wirdBegruesst(begruesst, pathname)

  // Vor dem Zeichnen: Der eigene Stand ist jetzt eingelesen, der Inhalt darf erscheinen.
  // Die Abdeckung für den ersten Besuch bleibt, solange weitergeleitet wird.
  useLayoutEffect(() => {
    if (!bereit) return
    const html = document.documentElement
    html.removeAttribute(LOKAL)
    if (weiter) html.setAttribute(ERSTBESUCH, "")
    else html.removeAttribute(ERSTBESUCH)
  }, [bereit, weiter])

  useEffect(() => {
    if (weiter) router.replace("/willkommen")
  }, [weiter, router])

  return null
}
