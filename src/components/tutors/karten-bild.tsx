"use client"

import { memo } from "react"

import { AvatarFigure } from "@/components/avatar/avatar-figure"
import { FotoBild, useAnzeigeFoto } from "@/components/avatar/foto-bild"
import { hintergrundFarbe } from "@/lib/avatar"
import { useAvatar } from "@/lib/prototype-store"
import { cn } from "@/lib/utils"

/**
 * Großes Bild einer Person: das Profilfoto, sonst die winkende Figur, auf ihrer eigenen Pastellfarbe. Füllt seinen
 * Rahmen. Steht vorne auf der Tutoren-Karte, bei „Neu dabei“ und im Farbband mancher Fenster (fenster-kopf.tsx).
 * Mit memo, damit es beim Drehen der Karte und beim Darüberfahren nicht neu gezeichnet wird.
 */
export const KartenBild = memo(function KartenBild({ tutorId }: { tutorId: string }) {
  const avatar = useAvatar(tutorId)
  const { foto, fehler } = useAnzeigeFoto(tutorId)
  return (
    // content-visibility: Karten außerhalb des Bildschirms kosten den Browser fast nichts (eine Figur hat rund 200 Teile)
    <div className="absolute inset-0 flex items-end justify-center overflow-hidden [content-visibility:auto]" style={{ background: hintergrundFarbe[avatar.hintergrund] }}>
      {foto ? <KartenFoto src={foto} onFehler={fehler} /> : <AvatarFigure config={avatar} crop="ganz" winken className="h-[96%] w-auto translate-y-[2%]" />}
    </div>
  )
})

/** Kleines Schild auf dem Bild (Klasse, „Das bist du“, online) */
export function KartenMarke({ children, className }: { children: React.ReactNode; className?: string }) {
  return <span className={cn("inline-flex h-7 items-center gap-1.5 rounded-[8px] bg-card/90 px-2.5 text-xs font-bold", className)}>{children}</span>
}

// ===== KI START: Foto auf der Karte als Porträt =====
// Über die ganze Kartenbreite wäre das Foto unscharf (gespeichert sind 256 × 256 Pixel). Darum steht es als Porträt
// mit weißem Rand und leicht schräg auf der Pastell-Fläche der Person, mit weichem Licht dahinter: So bleibt es
// scharf, wirkt gewollt, und Karten mit Foto und mit Figur passen nebeneinander.
function KartenFoto({ src, onFehler }: { src: string; onFehler: () => void }) {
  return (
    <div className="absolute inset-0 flex items-center justify-center pt-[7%]">
      <span aria-hidden="true" className="absolute size-[72%] rounded-full bg-white/40 blur-2xl dark:bg-white/10" />
      <span className="relative aspect-square h-[64%] -rotate-3 overflow-hidden rounded-[26px] bg-card shadow-[0_16px_30px_rgb(34_48_63/0.22),0_3px_0_rgb(34_48_63/0.14)] ring-[5px] ring-white dark:shadow-[0_16px_30px_rgb(0_0_0/0.45)] dark:ring-white/85">
        <FotoBild src={src} onFehler={onFehler} />
      </span>
    </div>
  )
}
// ===== KI ENDE: Foto auf der Karte als Porträt =====
