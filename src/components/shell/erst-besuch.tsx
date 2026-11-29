"use client"

// Zwei Dinge, die der Server nicht wissen kann, weil sie nur im Browser liegen:
//
//  1. Allererster Besuch der Startseite: weiter zur Begrüßung (/willkommen). Damit vorher nicht kurz das
//     Dashboard aufblitzt, bleibt die Hülle unsichtbar, bis weitergeleitet ist.
//  2. Es gibt gespeicherte Änderungen: Der Server zeichnet immer die unveränderten Beispieldaten. Damit
//     nach dem Laden nicht erst die Beispieldaten und dann der eigene Stand zu sehen sind (Zahlen und
//     Listen springen um), bleibt der Seiteninhalt unsichtbar, bis der Browser den Stand eingelesen hat.
//
// Beides stellt ein kleines Skript im <head> fest, noch bevor der Browser zeichnet (START_SKRIPT, siehe
// die Next-Anleitung „Preventing flash before hydration“). Es setzt nur Merkmale am <html>-Element; die
// Regeln dazu stehen in globals.css. Dieses Bauteil löst sie wieder. Sicherheitsnetz in der CSS: Nach
// kurzer Zeit wird in jedem Fall alles sichtbar.

import { useEffect, useLayoutEffect } from "react"
import { usePathname, useRouter } from "next/navigation"

import { SPEICHER_NAME, useBereit, useDaten } from "@/lib/prototype-store"

const ERSTBESUCH = "data-erstbesuch"
const LOKAL = "data-lokal"

/** Läuft beim Laden der Seite, bevor etwas gezeichnet wird. Liest nur, schreibt nichts in den Speicher. */
export const START_SKRIPT = `(function(){try{var h=document.documentElement,r=localStorage.getItem(${JSON.stringify(SPEICHER_NAME)}),g=r?JSON.parse(r):null;var b=${JSON.stringify(process.env.NEXT_PUBLIC_BASIS ?? "")},p=location.pathname;if((p==="/"||p===b||p===b+"/")&&(!g||g.begruesst!==true))h.setAttribute("${ERSTBESUCH}","");if(g)h.setAttribute("${LOKAL}","")}catch(e){}})()`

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
