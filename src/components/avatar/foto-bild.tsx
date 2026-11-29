"use client"

// Profilfoto auf einer Kachel: füllt die Kachel (object-cover) und ist reine Dekoration (alt=""), weil der
// Name immer daneben steht. Lädt ein Foto nicht, übernimmt die Figur (useAnzeigeFoto merkt sich das kaputte Foto).

import { useState } from "react"
import Image from "next/image"

import { useFoto } from "@/lib/fotos"
import { cn } from "@/lib/utils"

/** Foto zum Anzeigen; ein Foto, das nicht geladen werden kann, fällt weg (dann zeigt der Aufrufer die Figur) */
export function useAnzeigeFoto(personId: string) {
  const foto = useFoto(personId)
  const [kaputt, setKaputt] = useState<string | null>(null)
  return { foto: foto !== null && foto !== kaputt ? foto : null, fehler: () => setKaputt(foto) }
}

// ===== KI START: Foto blendet weich ein =====
// Erst wenn der Browser das Foto fertig entschlüsselt hat, wird es sichtbar (kein Aufbauen in Streifen), und es
// setzt sich mit einem leichten Zoom von 106 % auf 100 %. Bis dahin sieht man die Pastell-Fläche der Kachel.
// Nur beim ersten Mal: Ein Foto, das in diesem Tab schon einmal da war, steht beim nächsten Seitenwechsel sofort
// da (sonst würde jede Liste bei jedem Besuch neu einblenden). Beim ersten Zeichnen nach dem Laden der Seite ist
// die Liste leer, so passt es zum HTML vom Server.
// next/image meldet auch Fotos, die schon vor dem Start der App geladen waren (sonst bliebe ein Beispielfoto
// unsichtbar). „Weniger Bewegung“: ohne Übergang.
const schonGezeigt = new Set<string>()

export function FotoBild({ src, onFehler, className }: { src: string; onFehler: () => void; className?: string }) {
  const [geladen, setGeladen] = useState<string | null>(() => (schonGezeigt.has(src) ? src : null))
  const da = geladen === src
  return (
    <Image
      src={src}
      alt=""
      fill
      unoptimized
      draggable={false}
      onLoad={() => {
        schonGezeigt.add(src)
        setGeladen(src)
      }}
      onError={onFehler}
      className={cn(
        "object-cover transition-[opacity,scale] duration-300 ease-out select-none motion-reduce:transition-none",
        da ? "scale-100 opacity-100" : "scale-[1.06] opacity-0",
        className
      )}
    />
  )
}
// ===== KI ENDE: Foto blendet weich ein =====
