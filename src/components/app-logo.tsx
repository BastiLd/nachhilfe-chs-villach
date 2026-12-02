import { cn } from "@/lib/utils"

/**
 * App-Icon der Marke „Nachhilfe CHS Villach“: zwei Sprechblasen, eine fragt (weiß, mit „?“), eine antwortet
 * (Orange, mit „!“). Das Quadrat ist das Dunkelblau der CHS, das Fragezeichen hat die Hauptfarbe der Schule
 * (currentColor, Standard Türkis #007987). Die feine helle Kante hält das Zeichen auch auf der dunklen
 * Seitenleiste zusammen.
 * Alles sind Formen, keine Schrift: Das Zeichen sieht auf jedem Gerät gleich aus.
 * Dieselben Formen stehen in src/app/icon.svg und scripts/logo-icons.cjs (erzeugt die PNG-Symbole).
 */
export function AppLogo({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 100 100" aria-hidden="true" className={cn("size-8 shrink-0 text-primary", className)}>
      <rect width="100" height="100" rx="24" fill="#32435D" />
      <rect x="1" y="1" width="98" height="98" rx="23" fill="none" stroke="#fff" strokeOpacity="0.16" strokeWidth="2" />
      <path d="M20 20h44a10 10 0 0 1 10 10v24a10 10 0 0 1-10 10H40L26 76V64h-6A10 10 0 0 1 10 54V30a10 10 0 0 1 10-10Z" fill="#fff" />
      <path d="M46 40h36a10 10 0 0 1 10 10v20a10 10 0 0 1-10 10h-4v11L64 80H46a10 10 0 0 1-10-10V50a10 10 0 0 1 10-10Z" fill="#F59D15" />
      <path d="M19.5 34a7.5 7.5 0 1 1 11 6.6c-2.4 1.3-3.5 2.6-3.5 5.4" fill="none" stroke="currentColor" strokeWidth="5.6" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="27" cy="54.5" r="3.5" fill="currentColor" />
      <path d="M64 49v13" fill="none" stroke="#22303F" strokeWidth="6.4" strokeLinecap="round" />
      <circle cx="64" cy="71.5" r="3.7" fill="#22303F" />
    </svg>
  )
}
