"use client"

import { useEffect } from "react"
import { ThemeProvider as NextThemesProvider } from "next-themes"

export function ThemeProvider(props: React.ComponentProps<typeof NextThemesProvider>) {
  useEffect(hellAufPapier, [])
  return <NextThemesProvider {...props} />
}

// ===== KI START: Gedruckt immer hell =====
/**
 * Auf Papier kommt immer das helle Design. Im dunklen stünde sonst helle Schrift auf weißem Papier, und die Karten
 * fräßen Tinte. Nur für den Augenblick des Druckens: Danach ist am Bildschirm alles wie vorher.
 */
function hellAufPapier() {
  const html = document.documentElement
  let warDunkel = false
  const vorher = () => {
    if (!html.classList.contains("dark")) return
    warDunkel = true
    html.classList.remove("dark")
    html.style.colorScheme = "light"
  }
  const nachher = () => {
    if (!warDunkel) return
    warDunkel = false
    html.classList.add("dark")
    html.style.colorScheme = "dark"
  }
  window.addEventListener("beforeprint", vorher)
  window.addEventListener("afterprint", nachher)
  return () => {
    window.removeEventListener("beforeprint", vorher)
    window.removeEventListener("afterprint", nachher)
  }
}
// ===== KI ENDE: Gedruckt immer hell =====
