"use client"

import { useEffect, useState, type RefObject } from "react"

/**
 * Für eine Zeile zum seitlichen Wischen: Wo es links oder rechts noch weitergeht, läuft sie weich aus, statt hart
 * abgeschnitten zu wirken. Gibt die Blende als `style` für den Rollbereich zurück.
 */
export function useRollRand(ref: RefObject<HTMLElement | null>) {
  const [rand, setRand] = useState({ links: false, rechts: false })

  useEffect(() => {
    const reihe = ref.current
    if (!reihe) return
    const pruefen = () => {
      const links = reihe.scrollLeft > 2
      const rechts = reihe.scrollLeft + reihe.clientWidth < reihe.scrollWidth - 2
      setRand((v) => (v.links === links && v.rechts === rechts ? v : { links, rechts }))
    }
    reihe.addEventListener("scroll", pruefen, { passive: true })
    // Meldet sich gleich nach dem Beobachten einmal: Damit stimmt der Rand auch ohne Wischen
    const groesse = new ResizeObserver(pruefen)
    groesse.observe(reihe)
    return () => {
      reihe.removeEventListener("scroll", pruefen)
      groesse.disconnect()
    }
  }, [ref])

  const blende = `linear-gradient(to right, ${rand.links ? "transparent" : "#000"}, #000 28px, #000 calc(100% - 28px), ${rand.rechts ? "transparent" : "#000"})`
  return { maskImage: blende, WebkitMaskImage: blende }
}
