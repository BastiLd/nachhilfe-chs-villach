"use client"

import { useEffect, useState } from "react"

/**
 * true, solange die Seite nach unten gescrollt wird. Für schwebende Knöpfe: Sie gehen aus dem Weg, damit unter ihnen
 * nichts verdeckt bleibt, und sind beim kleinsten Stück nach oben, ganz oben und ganz unten wieder da.
 */
export function useAusDemWeg() {
  const [weg, setWeg] = useState(false)
  useEffect(() => {
    let zuletzt = window.scrollY
    const messen = () => {
      const y = window.scrollY
      const unten = y + window.innerHeight >= document.documentElement.scrollHeight - 24
      if (y < 80 || unten) setWeg(false)
      // Kleine Bewegungen zählen nicht (Zittern des Fingers, Nachfedern)
      else if (Math.abs(y - zuletzt) < 8) return
      else setWeg(y > zuletzt)
      zuletzt = y
    }
    window.addEventListener("scroll", messen, { passive: true })
    return () => window.removeEventListener("scroll", messen)
  }, [])
  return weg
}
