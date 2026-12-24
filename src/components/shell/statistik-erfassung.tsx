"use client"

// Zählt anonym, welche Seiten geöffnet und welche markierten Knöpfe gedrückt werden (siehe lib/statistik.ts).
// Nur wenn die Person der anonymen Statistik zugestimmt hat. Gezählt wird:
//   - jede geöffnete Seite: nur der Pfad, ohne Anhang (kein Suchtext, keine Kennung)
//   - Klicks auf Elemente mit `data-statistik="name"` (fester Name aus dem Code, nie ein Text der Seite)
//   - was kein einfacher Klick ist (ein Gespräch mit dem Hilfe-Bot beginnt), meldet das Bauteil selbst: `useZaehlen`

import { useEffect } from "react"

import { useAnsicht } from "@/components/shell/use-ansicht"
import { kenntnisAktuell } from "@/lib/abfragen"
import { useBereit } from "@/lib/prototype-store"
import { erfasse } from "@/lib/statistik"

/** Hat die Person der anonymen Statistik zugestimmt? */
function useErlaubt() {
  const { ich, daten } = useAnsicht()
  const bereit = useBereit()
  return bereit && kenntnisAktuell(daten, ich) && daten.kenntnisnahme[ich]?.einwilligung?.statistik === true
}

/** Zählt einen festen Namen aus dem Code, nie einen Inhalt. Ohne Zustimmung passiert nichts. */
export function useZaehlen() {
  const { wer } = useAnsicht()
  const erlaubt = useErlaubt()
  return (name: string) => {
    if (erlaubt) erfasse("klick", name, wer)
  }
}

export function StatistikErfassung() {
  const { pathname, wer } = useAnsicht()
  const erlaubt = useErlaubt()

  useEffect(() => {
    if (erlaubt) erfasse("seite", pathname, wer)
  }, [erlaubt, pathname, wer])

  useEffect(() => {
    if (!erlaubt) return
    const klick = (e: MouseEvent) => {
      const el = (e.target as Element | null)?.closest?.("[data-statistik]")
      const name = el?.getAttribute("data-statistik")
      if (name) erfasse("klick", name, wer)
    }
    document.addEventListener("click", klick, true)
    return () => document.removeEventListener("click", klick, true)
  }, [erlaubt, wer])

  return null
}
