"use client"

// Erscheinungsbild der Schule (Verwaltung → Einstellungen → Erscheinungsbild) für die ganze App: Haupt- und Akzentfarbe,
// Rundung und alles aus den Experten-Einstellungen (Flächen, Schrift, Seitenleiste, Überschriften-Schrift, Schatten,
// flache Knöpfe, Dekoration). Die Werte werden als CSS-Variablen über die Standardwerte aus globals.css gelegt, hell und
// dunkel je passend (die Rechnung steht in lib/design-vorlagen.ts). Solange alles beim Standard ist, wird nichts
// überschrieben. Die Begrüßung (/willkommen) liegt außerhalb dieser Hülle und bleibt beim Standard.
// Ebenso der Plattform-Bereich: Der Plattform-Admin betreut alle Schulen und gehört zu keiner, darum sieht er (auch auf
// gemeinsamen Seiten wie /profil, solange er von dort kommt) immer das Standard-Aussehen.

import { useLayoutEffect, useMemo } from "react"

import { Girlande } from "@/components/erscheinungsbild/girlande"
import { AUSSEHEN_MERKMAL } from "@/components/shell/erst-besuch"
import { useAnsicht } from "@/components/shell/use-ansicht"
import { einstellungenStandard } from "@/lib/beispiel"
import { aufraeumen, aussehenCss } from "@/lib/design-vorlagen"
import { useBereit } from "@/lib/prototype-store"

export function Erscheinungsbild() {
  const { bereich, daten } = useAnsicht()
  const aussehen = daten.einstellungen.aussehen
  const plattform = bereich === "plattform"
  const bereit = useBereit()
  // Der Bestand liefert dasselbe Objekt, solange sich nichts ändert: gerechnet wird nur bei einer Änderung
  const { css, deko } = useMemo(() => {
    const basis = einstellungenStandard.aussehen
    return { css: aussehenCss(aussehen, basis), deko: aufraeumen(aussehen, basis).experte?.deko }
  }, [aussehen])

  // Vor dem Zeichnen: Jetzt steht das CSS der Schule im Dokument, die Hülle darf erscheinen (siehe START_SKRIPT).
  // Erst mit „bereit“ ist der gespeicherte Stand eingelesen; vorher gälte noch das Standard-Aussehen der Beispieldaten.
  useLayoutEffect(() => {
    if (bereit) document.documentElement.removeAttribute(AUSSEHEN_MERKMAL)
  }, [bereit])

  if (plattform) return null
  return (
    <>
      {css ? <style>{css}</style> : null}
      {deko && deko !== "keine" ? <Girlande art={deko} /> : null}
    </>
  )
}
