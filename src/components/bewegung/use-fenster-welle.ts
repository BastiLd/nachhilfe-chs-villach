"use client"

import { useEffect, useState } from "react"

import { welle } from "@/components/bewegung/welle"

/**
 * Für Fenster und Blätter (Dialog, Sheet): Ändert sich etwas darin (nächster Schritt, Zusatzfeld, Fehlertext), blendet
 * das Neue ein, der Rest rückt nach, und das Fenster wächst oder schrumpft weich mit. Rückgabe: `ref` für den Inhalt.
 */
export function useFensterWelle() {
  // Als Zustand statt useRef: Der Inhalt erscheint erst beim Öffnen, dann muss der Effekt neu laufen
  const [el, setEl] = useState<HTMLElement | null>(null)
  useEffect(() => (el ? welle(el, { fenster: true }) : undefined), [el])
  return setEl
}
