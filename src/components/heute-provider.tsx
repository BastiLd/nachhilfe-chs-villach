"use client"

import { createContext, useContext, useSyncExternalStore } from "react"

import { isoTag, type ISODatum } from "@/lib/dates"

const HeuteContext = createContext<ISODatum>("2026-11-30")

/** Regelmäßig und beim Zurückkehren in den Tab nachsehen, ob ein neuer Tag begonnen hat */
function abonnieren(pruefen: () => void) {
  const timer = window.setInterval(pruefen, 5 * 60 * 1000)
  document.addEventListener("visibilitychange", pruefen)
  return () => {
    window.clearInterval(timer)
    document.removeEventListener("visibilitychange", pruefen)
  }
}

/**
 * Stellt den heutigen Tag bereit. Der Startwert kommt vom Server (gleiches HTML auf Server und Browser);
 * danach gilt die Uhr des Browsers, auch wenn der Tab über Mitternacht offen bleibt.
 */
export function HeuteProvider({ heute, children }: { heute: ISODatum; children: React.ReactNode }) {
  const tag = useSyncExternalStore(
    abonnieren,
    () => isoTag(new Date()),
    () => heute
  )
  return <HeuteContext.Provider value={tag}>{children}</HeuteContext.Provider>
}

/** Der heutige Tag als "2026-11-30" (Zeitzone der Schule) */
export function useHeute() {
  return useContext(HeuteContext)
}
