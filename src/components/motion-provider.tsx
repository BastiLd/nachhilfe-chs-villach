"use client"

import { MotionConfig } from "motion/react"

/**
 * Alle Animationen laufen über Motion. reducedMotion="user" schaltet Bewegungen (transform)
 * ab, wenn am Gerät „weniger Bewegung“ eingestellt ist; Ein- und Ausblenden bleibt.
 */
export function MotionProvider({ children }: { children: React.ReactNode }) {
  return <MotionConfig reducedMotion="user">{children}</MotionConfig>
}
