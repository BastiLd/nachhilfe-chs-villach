"use client"

import { usePathname } from "next/navigation"
import { useTheme } from "next-themes"
import { useEffect } from "react"

/**
 * Färbt die Statusleiste des Handys (iPhone: Uhrzeit und Akku ganz oben, auch in der App vom Home-Bildschirm)
 * wie die Kopfzeile der App.
 *
 * Das Layout (app/layout.tsx) gibt theme-color nur nach dem Modus des Geräts vor (prefers-color-scheme). Wählt man in
 * der App selbst ein anderes Design (Sonnen-Knopf, Menü, Erscheinungsbild der Schule), passte die Leiste nicht mehr:
 * Gerät hell, App dunkel ergab einen weißen Streifen über der dunklen Kopfzeile. Darum liest diese Komponente die
 * tatsächliche Hintergrundfarbe der Seite und schreibt sie in alle <meta name="theme-color">.
 */
export function StatusleisteFarbe() {
  const { resolvedTheme } = useTheme()
  const pfad = usePathname()

  useEffect(() => {
    // Vorgaben des Layouts merken: Beim Verlassen der Hülle (z. B. zur Begrüßung) gelten wieder sie
    const vorher = new Map<HTMLMetaElement, string>()
    let geplant = 0
    const anpassen = () => {
      cancelAnimationFrame(geplant)
      geplant = requestAnimationFrame(() => {
        const farbe = alsHex(getComputedStyle(document.body).backgroundColor)
        if (!farbe) return
        for (const m of document.querySelectorAll<HTMLMetaElement>('meta[name="theme-color"]')) {
          if (!vorher.has(m)) vorher.set(m, m.content)
          if (m.content !== farbe) m.content = farbe
        }
      })
    }
    anpassen()
    // Design-Wechsel ohne neuen Modus: Klassen und Stil an <html>, neue <style>- und <meta>-Blöcke im Kopf
    const beobachter = new MutationObserver(anpassen)
    beobachter.observe(document.documentElement, { attributes: true, attributeFilter: ["class", "style"] })
    beobachter.observe(document.head, { childList: true })
    return () => {
      beobachter.disconnect()
      cancelAnimationFrame(geplant)
      for (const [m, inhalt] of vorher) if (m.isConnected) m.content = inhalt
    }
  }, [resolvedTheme, pfad])

  return null
}

/** Jede CSS-Farbe (auch oklch) als #rrggbb, denn nicht jeder Browser versteht oklch in theme-color */
function alsHex(farbe: string): string | null {
  if (!farbe || farbe === "transparent" || farbe === "rgba(0, 0, 0, 0)") return null
  const leinwand = document.createElement("canvas")
  leinwand.width = leinwand.height = 1
  const g = leinwand.getContext("2d", { willReadFrequently: true })
  if (!g) return null
  g.fillStyle = "#000"
  g.fillStyle = farbe
  g.fillRect(0, 0, 1, 1)
  const [r, gr, b] = g.getImageData(0, 0, 1, 1).data
  return `#${[r, gr, b].map((x) => x.toString(16).padStart(2, "0")).join("")}`
}
