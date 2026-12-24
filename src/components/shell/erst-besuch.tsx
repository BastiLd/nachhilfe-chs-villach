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
//
// Seiten ohne App-Hülle (Begrüßung, „Seite nicht gefunden“) verdecken nichts. Dort löst <MerkmaleOhneHuelle /> aus dem
// Root-Layout alle drei Merkmale sofort.

import { useEffect, useLayoutEffect } from "react"
import { useRouter } from "next/navigation"

import { usePfad } from "@/hooks/use-pfad"
import { useBereit, useDaten } from "@/lib/prototype-store"
import { AUSSEHEN_MERKMAL, ERSTBESUCH, LOKAL } from "@/lib/start-skript"

/** Steht die Weiterleitung zur Begrüßung an? (Dann soll auch kein Dialog davor aufgehen.) */
export function wirdBegruesst(begruesst: boolean, pathname: string) {
  return !begruesst && pathname === "/"
}

/**
 * Hat React dieses Element schon übernommen? Eine offizielle Abfrage gibt es nicht, aber an jedem übernommenen
 * Element hängt ein Schlüssel „__react…“. Ändert React das einmal, greift unten die Höchstdauer.
 */
const uebernommen = (el: Element | null | undefined) => !el || Object.keys(el).some((k) => k.startsWith("__react"))

/**
 * Wartet, bis auch der Seiteninhalt übernommen ist und den eigenen Stand zeigt. React übernimmt die Seite stückweise,
 * erst die Hülle, ein paar Bilder später den Inhalt (in Next.js liegt jede Seite in einer eigenen <Activity>). Deckte man
 * schon mit der Hülle auf, stünden kurz die Beispieldaten da.
 */
function wennInhaltDa(los: () => void) {
  const start = performance.now()
  let treffer = 0
  let bild = 0
  const schau = () => {
    const seite = document.querySelector("[data-seite] > *")
    // Zweimal hintereinander: Den eigenen Stand zeichnet React erst direkt nach der Übernahme
    treffer = uebernommen(seite) && uebernommen(seite?.lastElementChild) ? treffer + 1 : 0
    if (treffer >= 2 || performance.now() - start > 1200) return los()
    bild = requestAnimationFrame(schau)
  }
  bild = requestAnimationFrame(schau)
  return () => cancelAnimationFrame(bild)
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
    if (weiter) html.setAttribute(ERSTBESUCH, "")
    else html.removeAttribute(ERSTBESUCH)
    if (html.hasAttribute(LOKAL)) return wennInhaltDa(() => html.removeAttribute(LOKAL))
  }, [bereit, weiter])

  useEffect(() => {
    if (weiter) router.replace("/willkommen")
  }, [weiter, router])

  return null
}

/**
 * Für Seiten ohne App-Hülle (Begrüßung, „Seite nicht gefunden“): Dort gibt es <ErstBesuch /> nicht, und verdeckt wird
 * dort auch nichts. Die Merkmale vom Laden blieben sonst für immer stehen, und alles, was auf sie wartet, käme nie:
 * Lud man die Begrüßung mit einem gespeicherten Stand neu, standen ihre kleinen Bewegungen still (der Marker in der
 * Überschrift, das wiegende Handy).
 */
export function MerkmaleOhneHuelle() {
  useLayoutEffect(() => {
    if (document.querySelector("[data-app-huelle]")) return
    for (const merkmal of [ERSTBESUCH, LOKAL, AUSSEHEN_MERKMAL]) document.documentElement.removeAttribute(merkmal)
  }, [])
  return null
}
