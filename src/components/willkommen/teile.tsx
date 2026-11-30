"use client"

// Gemeinsame Teile der Schritte in der Begrüßung: Überschrift (bekommt nach einem Wechsel den Fokus) und das Raster
// „Text links, Bild rechts“. Eigene Datei, damit die Schritte in mehreren Dateien liegen können.

import { useEffect, useRef } from "react"

import { cn } from "@/lib/utils"

export const titelId = (i: number) => `willkommen-titel-${i + 1}`

// Größe wächst mit der Breite, bleibt aber auf niedrigen Bildschirmen (Handy quer) kleiner
export const titelKlasse = "font-heading text-[length:min(max(2.25rem,5.4vw),8.5dvh,3.5rem)] leading-[1.08] font-extrabold tracking-[-0.02em] text-balance"

/** Überschrift eines Schritts. Bekommt nach einem Wechsel den Fokus, damit Screenreader dort weiterlesen. */
export function Titel({ schritt, fokus, className, children }: { schritt: number; fokus: boolean; className?: string; children: React.ReactNode }) {
  const ref = useRef<HTMLHeadingElement>(null)
  useEffect(() => {
    if (fokus) ref.current?.focus({ preventScroll: true })
  }, [fokus])
  return (
    <h1 ref={ref} id={titelId(schritt)} tabIndex={-1} className={cn(titelKlasse, "outline-none", className)}>
      {children}
    </h1>
  )
}

/**
 * Schritte ab dem zweiten: am Handy und Tablet untereinander (Tablet: mittige Spalte), ab lg Text und Bild nebeneinander.
 * Am quer gehaltenen Handy (niedrig und breit) auch nebeneinander und so breit wie Kopf und Fuß.
 */
export const spalten =
  "mx-auto flex w-full max-w-xl flex-1 flex-col px-6 lg:max-w-5xl lg:flex-row lg:items-center lg:px-10 [@media(orientation:landscape)_and_(max-height:31rem)]:max-w-none [@media(orientation:landscape)_and_(max-height:31rem)]:flex-row [@media(orientation:landscape)_and_(max-height:31rem)]:items-center [@media(orientation:landscape)_and_(max-height:31rem)]:gap-8"
