import { cn } from "@/lib/utils"

/**
 * App-Icon der Marke „Nachhilfe CHS Villach“: zwei Sprechblasen, Frage (weiß) und Antwort (Orange).
 * Wo sie sich überschneiden, entsteht Verstehen (dunkle Schnittfläche).
 * Das Quadrat hat die Hauptfarbe der Schule (currentColor, Standard Indigo #5B5BF7).
 * Geometrie im Raster 100 × 100, siehe Styleguide (styleguide/ im Repository).
 */
export function AppLogo({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 100 100" aria-hidden="true" className={cn("size-8 shrink-0 text-primary", className)}>
      <rect width="100" height="100" rx="24" fill="currentColor" />
      <g transform="translate(13 13) scale(.74)">
        <path d="M12 41a29 29 0 1 0 58 0a29 29 0 1 0 -58 0Z" fill="#fff" />
        <path d="M33 69.5 Q25 80 11 85 Q20 74 19.5 60 Z" fill="#fff" stroke="#fff" strokeWidth="2.4" strokeLinejoin="round" />
        <path d="M38 59a25 25 0 1 0 50 0a25 25 0 1 0 -50 0Z" fill="#FF7A45" />
        <path d="M75.5 81 Q82 87.5 90 89.5 Q85.5 81 86.5 70 Z" fill="#FF7A45" stroke="#FF7A45" strokeWidth="2.4" strokeLinejoin="round" />
        <path d="M69.33 34.82A25 25 0 0 0 40.55 70A29 29 0 0 0 69.33 34.82Z" fill="#1B1F3B" />
      </g>
    </svg>
  )
}
