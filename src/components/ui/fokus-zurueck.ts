"use client"

import * as React from "react"

type FokusEreignis = { preventDefault: () => void; defaultPrevented: boolean }

/**
 * Fokus nach dem Schließen eines Dialogs dorthin zurück, von wo er geöffnet wurde.
 * Radix bringt den Fokus nur zu seinem eigenen „Trigger“ zurück. Viele Dialoge der App werden aber
 * über ihren Zustand geöffnet (ohne Trigger, z. B. „Absagen“ in einer Liste): Dann landete der Fokus
 * auf <body>, und wer mit der Tastatur arbeitet, stand wieder am Seitenanfang.
 * Eigene Handler der Aufrufer laufen zuerst; verhindern sie das Standardverhalten, greift dieser nicht ein.
 */
export function useFokusZurueck(
  onOpenAutoFocus?: (e: Event) => void,
  onCloseAutoFocus?: (e: Event) => void
) {
  const ausloeser = React.useRef<HTMLElement | null>(null)
  return {
    // Läuft, bevor der Fokus in den Dialog wandert: Jetzt ist noch das auslösende Element aktiv
    onOpenAutoFocus: (e: Event) => {
      const aktiv = document.activeElement
      ausloeser.current = aktiv instanceof HTMLElement && aktiv !== document.body ? aktiv : null
      onOpenAutoFocus?.(e)
    },
    onCloseAutoFocus: (e: Event) => {
      onCloseAutoFocus?.(e)
      const ereignis = e as unknown as FokusEreignis
      const ziel = ausloeser.current
      ausloeser.current = null
      if (ereignis.defaultPrevented || !ziel || !ziel.isConnected) return
      ereignis.preventDefault()
      ziel.focus({ preventScroll: true })
    },
  }
}
