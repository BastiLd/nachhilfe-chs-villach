import * as React from "react"

const QUERY = "(prefers-reduced-motion: reduce)"

function subscribe(onChange: () => void) {
  const mql = window.matchMedia(QUERY)
  mql.addEventListener("change", onChange)
  return () => mql.removeEventListener("change", onChange)
}

/**
 * true, wenn am Gerät „weniger Bewegung“ eingestellt ist.
 * Auf dem Server und beim ersten Zeichnen im Browser immer false, damit das HTML zusammenpasst
 * (anders als `useReducedMotion` von Motion, das im Browser sofort den echten Wert liefert).
 * Für alles, was Markup oder Startwerte ändert, diesen Hook nehmen.
 */
export function useWenigerBewegung() {
  return React.useSyncExternalStore(
    subscribe,
    () => window.matchMedia(QUERY).matches,
    () => false
  )
}
