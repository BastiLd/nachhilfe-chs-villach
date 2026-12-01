"use client"

import { useEffect, useState, type ReactNode } from "react"
import { usePathname } from "next/navigation"

import { appConfig } from "@/lib/config"
import { bereichFuer } from "@/lib/nav"
import { useAngemeldet, useBereit, useOberAdmin } from "@/lib/prototype-store"
import { OEFFENTLICH } from "@/lib/schloss"

/**
 * Öffentliche Vorschau: Die Schuladmin-Seiten gibt es nur angemeldet, die Plattform-Seiten nur als Plattform-Admin
 * (über den geheimen Weg auf der Startseite). Für alle anderen sehen sie aus wie eine Adresse, die es nicht gibt
 * (`ersatz`, die 404-Seite ohne Hülle). Beim Entwickeln ohne OEFFENTLICH ist alles offen.
 *
 * Die Anmeldung liegt nur im Browser: Bis er übernommen hat, bleiben diese Seiten leer (auch im fertigen HTML).
 * Eine Seite, auf der man schon drin war, bleibt stehen, bis man sie verlässt. Sonst blitzte nach „Abmelden“ oder
 * nach einem Rollenwechsel kurz die 404-Seite auf, solange die neue Seite noch lädt.
 */
export function Sperre({ children, ersatz }: { children: ReactNode; ersatz: ReactNode }) {
  const pathname = usePathname()
  const bereit = useBereit()
  const angemeldet = useAngemeldet()
  const oberAdmin = useOberAdmin()
  const bereich = bereichFuer(pathname)
  const geschuetzt = OEFFENTLICH && (bereich === "plattform" || bereich === "schuladmin")
  const darf = !geschuetzt || (bereit && (bereich === "plattform" ? oberAdmin : angemeldet))

  // Auf welcher geschützten Seite man gerade drin ist (beim Verlassen vergessen, auch für „Zurück“ im Browser)
  const [drinAuf, setDrinAuf] = useState<string | null>(null)
  const sollDrinAuf = geschuetzt && darf ? pathname : drinAuf === pathname ? drinAuf : null
  if (sollDrinAuf !== drinAuf) setDrinAuf(sollDrinAuf)

  if (!geschuetzt) return children
  if (!bereit) return null
  if (darf || drinAuf === pathname) return children
  return (
    <>
      {ersatz}
      <TitelNichtGefunden />
    </>
  )
}

/** Im Tab stünde sonst der Titel der gesperrten Seite („Übersicht“, „Einstellungen“ …) */
function TitelNichtGefunden() {
  useEffect(() => {
    const titel = `Seite nicht gefunden · ${appConfig.appName} ${appConfig.schoolName}`
    const setzen = () => {
      if (document.title !== titel) document.title = titel
    }
    setzen()
    // Im fertigen Export setzt Next den Titel der Seite beim Übernehmen (Hydrieren) danach noch einmal
    const beobachter = new MutationObserver(setzen)
    beobachter.observe(document.head, { subtree: true, childList: true, characterData: true })
    return () => beobachter.disconnect()
  }, [])
  return null
}
