"use client"

import { useCallback, useEffect, useRef, useState } from "react"

/** Die Seite gleitet nach einem Klick noch; danach steht in `haelt`, wo sie zur Ruhe kam */
const GLEITET = -1

/**
 * In welchem Abschnitt der Seite ist man gerade? Für Inhaltsverzeichnisse und Sprungmarken, die den Abschnitt
 * markieren, den man liest. `ids` in der Reihenfolge der Seite.
 *
 * Es gilt der letzte Abschnitt, dessen Anfang das obere Drittel des Fensters erreicht hat. Im letzten Stück der Seite
 * wandert diese Linie nach unten: So kommen auch kurze Abschnitte am Ende an die Reihe, die nie nach oben rücken.
 *
 * `waehle(id)` setzt die Markierung sofort (Klick auf eine Sprungmarke). Sie bleibt dort, bis man selbst weiterrollt:
 * Sonst liefe sie beim Gleiten durch jeden Abschnitt dazwischen, oder spränge am Seitenende auf den letzten.
 */
export function useAktiverAbschnitt(ids: string[]) {
  const [aktiv, setAktiv] = useState<string | undefined>(ids[0])
  const haelt = useRef<number | null>(null)
  const uhr = useRef(0)
  const schluessel = ids.join("|")

  // Kommt eine Weile kein Rollen mehr, steht die Seite: Von dieser Stelle aus zählt, ob man selbst weiterrollt
  const zurRuhe = useCallback((nach = 160) => {
    window.clearTimeout(uhr.current)
    uhr.current = window.setTimeout(() => {
      if (haelt.current === GLEITET) haelt.current = window.scrollY
    }, nach)
  }, [])

  useEffect(() => {
    const liste = schluessel.split("|")
    let bild = 0
    const suche = () => {
      bild = 0
      if (haelt.current !== null) {
        if (haelt.current === GLEITET || Math.abs(window.scrollY - haelt.current) < 12) return
        haelt.current = null
      }
      const hoehe = window.innerHeight
      const bisUnten = document.documentElement.scrollHeight - hoehe - window.scrollY
      const letztesStueck = Math.min(hoehe, document.documentElement.scrollHeight - hoehe)
      const oben = Math.max(128, hoehe * 0.3)
      const linie = bisUnten < letztesStueck ? oben + (hoehe - oben) * (1 - Math.max(0, bisUnten) / letztesStueck) : oben
      let treffer: string | undefined
      for (const id of liste) {
        const abschnitt = document.getElementById(id)
        // Ausgeblendete Abschnitte haben keinen Ort
        if (!abschnitt || abschnitt.offsetParent === null) continue
        treffer ??= id
        if (abschnitt.getBoundingClientRect().top <= linie) treffer = id
      }
      if (treffer) setAktiv(treffer)
    }
    const rollt = () => {
      if (haelt.current === GLEITET) zurRuhe()
      if (!bild) bild = window.requestAnimationFrame(suche)
    }
    // Mausrad oder Finger: Der Mensch rollt selbst, die Markierung folgt wieder der Seite
    const selbst = () => {
      if (haelt.current === null) return
      haelt.current = null
      rollt()
    }
    rollt()
    window.addEventListener("scroll", rollt, { passive: true })
    window.addEventListener("resize", rollt, { passive: true })
    window.addEventListener("wheel", selbst, { passive: true })
    window.addEventListener("touchmove", selbst, { passive: true })
    const zeit = uhr
    return () => {
      window.cancelAnimationFrame(bild)
      window.clearTimeout(zeit.current)
      window.removeEventListener("scroll", rollt)
      window.removeEventListener("resize", rollt)
      window.removeEventListener("wheel", selbst)
      window.removeEventListener("touchmove", selbst)
    }
  }, [schluessel, zurRuhe])

  const waehle = useCallback(
    (id: string) => {
      haelt.current = GLEITET
      setAktiv(id)
      // Bis das Gleiten anläuft, kann es auf einem langsamen Gerät einen Moment dauern: so lange gilt die Seite nicht als ruhig
      zurRuhe(450)
    },
    [zurRuhe]
  )

  return [aktiv, waehle] as const
}
