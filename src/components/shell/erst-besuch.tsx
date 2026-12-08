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
// Alles stellt ein kleines Skript im <head> fest, noch bevor der Browser zeichnet (START_SKRIPT, siehe
// die Next-Anleitung „Preventing flash before hydration“). Es setzt nur Merkmale am <html>-Element; die
// Regeln dazu stehen in globals.css. Dieses Bauteil löst 1 und 2 wieder. Sicherheitsnetz in der CSS: Nach
// kurzer Zeit wird in jedem Fall alles sichtbar.

import { useEffect, useLayoutEffect } from "react"
import { usePathname, useRouter } from "next/navigation"

import { einstellungenStandard } from "@/lib/beispiel"
import { ALTES_ORANGE, SPEICHER_NAME, useBereit, useDaten } from "@/lib/prototype-store"

const ERSTBESUCH = "data-erstbesuch"
const LOKAL = "data-lokal"
/** Merkmal „eigenes Erscheinungsbild gespeichert“ (gelöst von shell/erscheinungsbild.tsx) */
export const AUSSEHEN_MERKMAL = "data-aussehen"

const standard = einstellungenStandard.aussehen

/**
 * Läuft beim Laden der Seite, bevor etwas gezeichnet wird. Liest nur, schreibt nichts in den Speicher.
 * Eigenes Aussehen = andere Haupt- oder Akzentfarbe, andere Rundung oder Experten-Einstellungen (gespeichert wird
 * aufgeräumt, „experte“ gibt es also nur, wenn etwas vom Standard abweicht).
 */
export const START_SKRIPT = `(function(){try{var h=document.documentElement,r=localStorage.getItem(${JSON.stringify(SPEICHER_NAME)}),g=r?JSON.parse(r):null;var b=${JSON.stringify(process.env.NEXT_PUBLIC_BASIS ?? "")},p=location.pathname;if((p==="/"||p===b||p===b+"/")&&(!g||g.begruesst!==true))h.setAttribute("${ERSTBESUCH}","");if(g)h.setAttribute("${LOKAL}","");var a=g&&g.einstellungen&&g.einstellungen.aussehen,o=(b&&p.indexOf(b)===0?p.slice(b.length):p).split("/")[1],f=function(w,s){return typeof w==="string"&&w.toUpperCase()!==s};if(a&&typeof a==="object"&&o!=="plattform"&&o!=="willkommen"&&(a.experte||f(a.hauptfarbe,${JSON.stringify(standard.hauptfarbe.toUpperCase())})||(f(a.akzentfarbe,${JSON.stringify(standard.akzentfarbe.toUpperCase())})&&f(a.akzentfarbe,${JSON.stringify(ALTES_ORANGE)}))||(typeof a.radius==="number"&&a.radius!==${standard.radius})))h.setAttribute("${AUSSEHEN_MERKMAL}","")}catch(e){}})()`

/** Steht die Weiterleitung zur Begrüßung an? (Dann soll auch kein Dialog davor aufgehen.) */
export function wirdBegruesst(begruesst: boolean, pathname: string) {
  return !begruesst && pathname === "/"
}

export function ErstBesuch() {
  const router = useRouter()
  const pathname = usePathname()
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
