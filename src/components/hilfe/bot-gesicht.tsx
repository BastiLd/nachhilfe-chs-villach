"use client"

// Hilfe-Bot: sein Gesicht.
//
// Ein kleiner Roboterkopf, der blinzelt (globals.css, [data-blinzelt]). Zu jeder Antwort gehört eine Laune: Er freut
// sich, zwinkert bei einem Scherz, schaut ratlos, wenn er etwas nicht verstanden hat, und solange er überlegt, wandern
// seine Augen. Wechselt die Laune, springt das neue Gesicht kurz auf.
//
// Steht in einer eigenen Datei, weil auch der Griff am Seitenrand das Gesicht zeigt: Er soll dafür nicht das ganze
// Wissen des Bots laden müssen.

import { useEffect, useRef } from "react"

import type { Stimmung } from "@/lib/bot/typen"

export type Laune = Stimmung | "denkt" | "ruhig"

/** Augen und Mund je Laune (Zeichenfläche 24 × 24, der Kopf reicht von 4/8 bis 20/20) */
const GESICHT: Record<Laune, { augen: string; mund?: string }> = {
  ruhig: { augen: "M9 13v2M15 13v2" },
  denkt: { augen: "M9 13v2M15 13v2" },
  ernst: { augen: "M9 13v2M15 13v2" },
  // Lachende Augen: zwei kleine Bögen
  froh: { augen: "M8 14.6q1-2 2 0M14 14.6q1-2 2 0" },
  herz: { augen: "M8 14.6q1-2 2 0M14 14.6q1-2 2 0", mund: "M10.4 17.1q1.6 1.1 3.2 0" },
  stolz: { augen: "M8 14.6q1-2 2 0M14 14.6q1-2 2 0", mund: "M10 17q2 1.5 4 0" },
  // Ein Auge offen, eines zu
  zwinker: { augen: "M9 12.8v2M14 14.2q1-1.5 2 0", mund: "M10.4 17.1q1.6 1.1 3.2 0" },
  // Ein Auge höher als das andere, der Mund schief
  ratlos: { augen: "M9 12.4v2M15 13.4v2", mund: "M10.3 17.6l3.4-.7" },
}

/** Blinzeln: alle 5,4 Sekunden ein Lidschlag, er füllt die letzte halbe Sekunde dieser Zeit (globals.css, blinzeln) */
const TAKT_MS = 5400
const LIDSCHLAG_MS = 486
/** So lange tragen die Augen das Merkmal für den Lidschlag: etwas länger, als er dauert, damit er sicher zu Ende läuft */
const MERKMAL_MS = 800

export function BotGesicht({ laune = "ruhig", className }: { laune?: Laune; className?: string }) {
  const g = GESICHT[laune]
  const bild = useRef<SVGSVGElement>(null)

  // Der Lidschlag kommt von hier und nicht aus einer endlosen Animation: Die liefe auch in den fünf Sekunden, in denen
  // sich nichts bewegt, und der Browser müsste die Seite dafür bei jedem Bild anfassen, solange ein Gesicht zu sehen ist.
  // So läuft zwischen zwei Lidschlägen gar nichts. Mit „weniger Bewegung“ bleibt das Merkmal ohne Wirkung.
  useEffect(() => {
    // Jede Laune setzt ihre Augen frisch ein (Schlüssel unten), deshalb hier jedes Mal neu suchen
    const augen = bild.current?.querySelector("[data-bot-augen]")
    if (!augen) return
    let zeit = window.setTimeout(function schliessen() {
      augen.setAttribute("data-blinzelt", "")
      zeit = window.setTimeout(() => {
        augen.removeAttribute("data-blinzelt")
        zeit = window.setTimeout(schliessen, TAKT_MS - MERKMAL_MS)
      }, MERKMAL_MS)
    }, TAKT_MS - LIDSCHLAG_MS)
    return () => window.clearTimeout(zeit)
  }, [laune])

  return (
    <svg ref={bild} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className={className}>
      <path d="M12 8V4H8" />
      <rect width="16" height="12" x="4" y="8" rx="2" />
      <path d="M2 14h2M20 14h2" />
      {/* Der Schlüssel setzt Augen und Mund bei jeder neuen Laune frisch ein: So springen sie auf (globals.css) */}
      <g key={laune} className={laune === "ruhig" || laune === "denkt" ? undefined : "springt-auf"} style={{ "--welle": "-160ms" } as React.CSSProperties}>
        <path d={g.augen} data-bot-augen={laune === "denkt" ? "denkt" : ""} />
        {g.mund ? <path d={g.mund} strokeWidth={1.6} /> : null}
      </g>
    </svg>
  )
}
