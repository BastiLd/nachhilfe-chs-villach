"use client"

import { useLayoutEffect, useRef, useState } from "react"

import { welle } from "@/components/bewegung/welle"
import { useBereit } from "@/lib/prototype-store"

/**
 * Rahmen um jede Seite: Ihr Inhalt blendet beim Öffnen von oben nach unten ein (bewegung/welle.ts).
 * Der Rahmen selbst bewegt sich nie, damit fest stehende Teile der Seite (Vollbild-Chat am Handy) richtig sitzen.
 *
 * `data-html`: Diese Seite kam fertig vom Server und ist schon zu sehen, bevor JavaScript da ist. Dann blendet
 * globals.css sie ein. Bei jedem weiteren Seitenwechsel macht das die Welle.
 */
export function PageTransition({ children }: { children: React.ReactNode }) {
  const ref = useRef<HTMLDivElement>(null)
  const bereit = useBereit()
  const [vomServer] = useState(!bereit)

  useLayoutEffect(() => {
    if (bereit && ref.current) return welle(ref.current)
  }, [bereit])

  return (
    <div ref={ref} data-seite="" data-html={vomServer ? "" : undefined}>
      {children}
    </div>
  )
}
