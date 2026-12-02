import { cn } from "@/lib/utils"

/**
 * Der Spruch der App, gesetzt wie eine Schaukel: „Schüler-“ und „-Schülern“ hängen leicht geneigt links und
 * rechts, „helfen“ sitzt unterstrichen in der Mitte. Die Schrift erbt Farbe und Schriftart von außen.
 */
export function Spruch({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 250 40" role="img" aria-label="Schüler-helfen-Schülern" className={cn("h-8 w-auto", className)}>
      <g fill="currentColor" fontSize="17" fontWeight="700">
        <text x="87" y="20" textAnchor="end" transform="rotate(4 87 20)">
          Schüler-
        </text>
        <text x="125" y="27" textAnchor="middle">
          helfen
        </text>
        <text x="163" y="20" textAnchor="start" transform="rotate(-4 163 20)">
          -Schülern
        </text>
      </g>
      <line x1="98" y1="33" x2="152" y2="33" stroke="#F59D15" strokeWidth="3.5" strokeLinecap="round" />
    </svg>
  )
}
