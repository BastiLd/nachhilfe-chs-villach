"use client"

// ===== KI START: Zeiger-Tiefe (ganze Datei) =====
// Wo steht die Maus im Fenster? Als weiche Federwerte von -1 (links/oben) bis 1 (rechts/unten).
// Die Begrüßung neigt damit Kugel und Handy in 3D und verschiebt die Blasen je nach Tiefe (Parallaxe).
// Die Werte ändern sich ohne React-Neuzeichnen (Motion-Werte), das kostet fast nichts.
// Ohne feinen Zeiger (Handy, Tablet) schwankt alles ganz langsam von selbst, damit die Bühne auch dort lebt.
// Aus bei „Weniger Bewegung“ (dann bleibt alles bei 0).

import { useEffect } from "react"
import { animate, useMotionValue, useSpring, type MotionValue } from "motion/react"

export type Zeiger = { x: MotionValue<number>; y: MotionValue<number> }

const FEDER = { stiffness: 60, damping: 18, mass: 0.9 }

export function useZeiger(aktiv: boolean): Zeiger {
  const rohX = useMotionValue(0)
  const rohY = useMotionValue(0)
  const x = useSpring(rohX, FEDER)
  const y = useSpring(rohY, FEDER)

  useEffect(() => {
    if (!aktiv) {
      rohX.set(0)
      rohY.set(0)
      return
    }
    if (!window.matchMedia("(hover: hover) and (pointer: fine)").matches) {
      // Langsames Schwanken wie ein Blick, der über die Bühne wandert (zwei Takte, damit es nie gleich aussieht)
      const a = animate(rohX, [0, 0.4, 0, -0.4, 0], { duration: 14, repeat: Infinity, ease: "easeInOut" })
      const b = animate(rohY, [0, -0.25, 0, 0.25, 0], { duration: 19, repeat: Infinity, ease: "easeInOut" })
      return () => {
        a.stop()
        b.stop()
      }
    }
    const bewegt = (e: PointerEvent) => {
      if (e.pointerType === "touch") return
      rohX.set((e.clientX / window.innerWidth) * 2 - 1)
      rohY.set((e.clientY / window.innerHeight) * 2 - 1)
    }
    // Maus verlässt das Fenster: alles gleitet in die Ruhelage zurück
    const weg = () => {
      rohX.set(0)
      rohY.set(0)
    }
    window.addEventListener("pointermove", bewegt, { passive: true })
    document.documentElement.addEventListener("mouseleave", weg)
    window.addEventListener("blur", weg)
    return () => {
      window.removeEventListener("pointermove", bewegt)
      document.documentElement.removeEventListener("mouseleave", weg)
      window.removeEventListener("blur", weg)
    }
  }, [aktiv, rohX, rohY])

  return { x, y }
}
// ===== KI ENDE: Zeiger-Tiefe (ganze Datei) =====
