"use client"

// Erscheinungsbild der Schule (Verwaltung → Einstellungen → Erscheinungsbild): Hauptfarbe, Akzentfarbe und
// Rundung gelten für die ganze App. Die Werte werden als CSS-Variablen über die Standardwerte aus
// globals.css gelegt. Hell- und Dunkelmodus bekommen je passende Abstufungen (im Dunkeln heller, damit Schrift
// und Flächen lesbar bleiben). Solange alles beim Standard ist, wird nichts überschrieben.
// Die Begrüßung (/willkommen) legt ihre Farben selbst fest und bleibt beim Standard.

import { einstellungenStandard } from "@/lib/beispiel"
import { useDaten } from "@/lib/prototype-store"

const farbe = (wert: string) => (/^#[0-9a-f]{6}$/i.test(wert) ? wert : null)

export function Erscheinungsbild() {
  const { hauptfarbe, akzentfarbe, radius } = useDaten().einstellungen.aussehen
  const standard = einstellungenStandard.aussehen
  const haupt = farbe(hauptfarbe)
  const akzent = farbe(akzentfarbe)
  const rundung = Number.isFinite(radius) ? Math.min(20, Math.max(4, Math.round(radius))) : standard.radius

  const hell: string[] = []
  const dunkel: string[] = []
  if (haupt && haupt.toLowerCase() !== standard.hauptfarbe.toLowerCase()) {
    hell.push(`--ds-primaer:${haupt}`, `--ds-primaer-hell:color-mix(in oklch,${haupt} 16%,white)`, `--ds-primaer-tief:color-mix(in oklch,${haupt} 78%,black)`)
    dunkel.push(`--ds-primaer:color-mix(in oklch,${haupt} 72%,white)`, `--ds-primaer-hell:color-mix(in oklch,${haupt} 34%,#12142a)`, `--ds-primaer-tief:color-mix(in oklch,${haupt} 35%,white)`)
  }
  if (akzent && akzent.toLowerCase() !== standard.akzentfarbe.toLowerCase()) {
    hell.push(`--ds-akzent:${akzent}`, `--ds-akzent-hell:color-mix(in oklch,${akzent} 18%,white)`, `--ds-akzent-tief:color-mix(in oklch,${akzent} 75%,black)`)
    dunkel.push(`--ds-akzent:color-mix(in oklch,${akzent} 85%,white)`, `--ds-akzent-hell:color-mix(in oklch,${akzent} 30%,#12142a)`, `--ds-akzent-tief:color-mix(in oklch,${akzent} 40%,white)`)
  }
  if (rundung !== standard.radius) hell.push(`--ds-rundung:${rundung}px`)
  if (!hell.length) return null

  const css = `:root{${hell.join(";")}}${dunkel.length ? `.dark{${dunkel.join(";")}}` : ""}`
  return <style>{css}</style>
}
