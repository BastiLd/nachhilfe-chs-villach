// ===== KI START: Bilder der Dekoration (ganze Datei) =====
// Alle Zeichnungen der Saison-Dekoration als kleines SVG: die kleinen Teile der Girlande (passen in den schmalen
// Streifen über den Knöpfen der Kopfzeile), die großen Anhänger (hängen dort, wo die Kopfzeile frei ist), das
// Schmuckstück je Dekoration (Schneemann, Sonne, Spinne …) und die Teile, die im Hintergrund fallen.
// Jede Zeichnung beginnt oben in der Mitte: Dort setzt der Faden an. Gezeichnet im Stil der Figuren der App:
// weiche Farbverläufe, ein Glanzlicht, keine harten Umrisse.
// Farben, die hell und dunkel verschieden sein müssen, kommen aus Variablen (--deko-…, gesetzt in girlande.tsx).

import type { CSSProperties, ReactNode } from "react"

import { dekoNamen, type DekoArt } from "@/lib/design-vorlagen"

export type Deko = Exclude<DekoArt, "keine">

/** Eine Lage einer Zeichnung, die sich als Ganzes bewegt: ihr Inhalt, ihre Bewegung (CSS-Klasse aus girlande.tsx) und der Drehpunkt */
export type BildLage = { inhalt: (id: string) => ReactNode; klasse: "deko-drehen" | "deko-fluegel" | "deko-funkeln" | "deko-kerze"; ursprung?: string }

/**
 * Eine Zeichnung: Breite und Höhe (zugleich die Zeichenfläche) und ihr Inhalt. `id` macht die Namen der Farbverläufe
 * eindeutig.
 * Was sich an ihr dauernd bewegt, steht NICHT im Inhalt, sondern als eigene Lage dahinter (`hinten`) oder davor (`vorn`):
 * Sonnenstrahlen drehen sich, Flügel schlagen, das Glas der Lichterkette funkelt, das Gesicht im Kürbis flackert.
 * Die Girlande legt jede Lage als eigenes SVG übereinander, so bewegt sie die Grafikkarte allein. Eine Animation IN
 * einem SVG kostet dagegen in jedem Bild Rechenzeit (gemessen: Flügelschlag und Sonnenstrahlen je rund 3 % eines Kerns).
 * `gedreht`: Als Schnee liegt jede in einem anderen Winkel (Schneestern).
 */
export type Bild = { b: number; h: number; inhalt: (id: string) => ReactNode; hinten?: BildLage; vorn?: BildLage; gedreht?: boolean }

/** Die ganze Zeichnung in einem Stück: für alles, was stillsteht (Symbol, Vorschau) oder sich als Ganzes bewegt (Wetter) */
export const ganzesBild = (bild: Bild, id: string) => (
  <>
    {bild.hinten?.inhalt(id)}
    {bild.inhalt(id)}
    {bild.vorn?.inhalt(id)}
  </>
)

const silhouette: CSSProperties = { fill: "var(--deko-silhouette)" }
const flockeFarbe: CSSProperties = { stroke: "var(--deko-flocke)" }
const randHell: CSSProperties = { stroke: "var(--deko-rand)" }
const METALL = "#F1C453"
const METALL_TIEF = "#C9972E"

/** Runder Farbverlauf wie bei einer Kugel: Licht von links oben */
function Kugelverlauf({ id, hell, mitte, tief }: { id: string; hell: string; mitte: string; tief: string }) {
  return (
    <radialGradient id={id} cx="0.36" cy="0.3" r="0.78">
      <stop offset="0" stopColor={hell} />
      <stop offset="0.55" stopColor={mitte} />
      <stop offset="1" stopColor={tief} />
    </radialGradient>
  )
}

/** Verlauf von oben nach unten (für Flächen, die keine Kugel sind) */
function Hochverlauf({ id, oben, unten }: { id: string; oben: string; unten: string }) {
  return (
    <linearGradient id={id} x1="0" y1="0" x2="0.35" y2="1">
      <stop offset="0" stopColor={oben} />
      <stop offset="1" stopColor={unten} />
    </linearGradient>
  )
}

const zahl = (n: number) => Number(n.toFixed(2))

// ---------------------------------------------------------------------------
// Kleine Teile: höchstens 12 px hoch, hängen direkt an der Schnur
// ---------------------------------------------------------------------------

const flocke: Bild = {
  b: 12,
  h: 12,
  inhalt: () => (
    <g strokeWidth="1.15" strokeLinecap="round" strokeLinejoin="round" fill="none" style={flockeFarbe}>
      {[0, 1, 2, 3, 4, 5].map((k) => (
        <path key={k} d="M6 0.7V6M4.8 2 6 3.2 7.2 2" transform={`rotate(${k * 60} 6 6)`} />
      ))}
    </g>
  ),
}

function lampe(farbe: string, hell: string): Bild {
  return {
    b: 9,
    h: 12,
    // Das Glas mit seinem weichen Schein funkelt als eigene Lage, die Fassung davor bleibt ruhig
    hinten: {
      klasse: "deko-funkeln",
      inhalt: (id) => (
        <>
          <defs>
            <Kugelverlauf id={`${id}l`} hell={hell} mitte={farbe} tief={farbe} />
          </defs>
          <circle cx="4.5" cy="7" r="5.4" fill={farbe} opacity="0.3" />
          <path d="M4.5 2.4C7.2 2.4 7.8 6.3 6.6 9 6 10.3 5.2 11 4.5 11 3.8 11 3 10.3 2.4 9 1.2 6.3 1.8 2.4 4.5 2.4Z" fill={`url(#${id}l)`} />
          <ellipse cx="3.5" cy="5.4" rx="0.8" ry="1.5" fill="#FFFFFF" opacity="0.7" />
        </>
      ),
    },
    inhalt: () => (
      <>
        <rect x="3.1" y="0" width="2.8" height="2.7" rx="0.6" fill="#5B6270" />
        <rect x="3.1" y="1.5" width="2.8" height="0.6" fill="#3F4654" opacity="0.6" />
      </>
    ),
  }
}

function bluete(farbe: string, rand: string): Bild {
  return {
    b: 12,
    h: 12,
    inhalt: () => (
      <>
        {[0, 1, 2, 3, 4].map((k) => {
          const w = ((-90 + k * 72) * Math.PI) / 180
          return <circle key={k} cx={zahl(6 + 2.9 * Math.cos(w))} cy={zahl(6.2 + 2.9 * Math.sin(w))} r="2.5" fill={farbe} stroke={rand} strokeWidth="0.5" />
        })}
        <circle cx="6" cy="6.2" r="1.8" fill="#FFD25A" />
        <circle cx="5.5" cy="5.7" r="0.6" fill="#FFF3C4" />
      </>
    ),
  }
}

const blatt: Bild = {
  b: 9,
  h: 12,
  inhalt: () => (
    <>
      <path d="M4.5 0.4C8.3 2.6 8.5 8.4 4.5 11.8 0.5 8.4 0.7 2.6 4.5 0.4Z" fill="#6CC28A" />
      <path d="M4.5 0.4C8.3 2.6 8.5 8.4 4.5 11.8Z" fill="#4BA36D" opacity="0.6" />
      <path d="M4.5 1.8V10.4" stroke="#3F8F5C" strokeWidth="0.7" strokeLinecap="round" />
    </>
  ),
}

function wimpel(farbe: string): Bild {
  return {
    b: 12,
    h: 11.5,
    inhalt: () => (
      <>
        <path d="M0.6 0.4H11.4L6 11Z" fill={farbe} />
        <path d="M6 0.4H11.4L6 11Z" fill="#000000" opacity="0.12" />
        <path d="M0.6 0.4H11.4L10.6 2H1.4Z" fill="#FFFFFF" opacity="0.4" />
      </>
    ),
  }
}

/** Ahornblatt, Stiel nach oben. `ader` zeichnet die Blattadern (nur bei den großen Blättern zu sehen). */
function ahorn(farbe: string, tief: string, gross: boolean): Bild {
  // Umriss in einer Fläche von 24 × 27, Spitze unten
  const umriss = "M12 26 14 21.5 16.8 22.8 16 17.5 21.5 19 20 15.5 22.5 14 17 10.5 17.8 8 12.9 8.8V0.4H11.1V8.8L6.2 8 7 10.5 1.5 14 4 15.5 2.5 19 8 17.5 7.2 22.8 10 21.5Z"
  return {
    b: gross ? 24 : 11,
    h: gross ? 27 : 12.4,
    inhalt: () => (
      <g transform={gross ? undefined : "scale(0.4583)"}>
        <path d={umriss} fill={farbe} stroke={farbe} strokeWidth="1.1" strokeLinejoin="round" />
        <path d="M12 26 14 21.5 16.8 22.8 16 17.5 21.5 19 20 15.5 22.5 14 17 10.5 17.8 8 12.9 8.8H12Z" fill={tief} opacity="0.4" />
        {gross ? <path d="M12 8.8V23.2M12 10 17.4 16.6M12 10 6.6 16.6M12 9.4 18.8 13.2M12 9.4 5.2 13.2" stroke={tief} strokeWidth="0.75" strokeLinecap="round" opacity="0.75" fill="none" /> : null}
        <path d="M11.1 0.4H12.9V8.8H11.1Z" fill={tief} />
      </g>
    ),
  }
}

const fledermausPfad =
  "M8.9 0.7 9.5 2 10.5 2 11.1 0.7 11.5 2.6C12.4 2.4 13 2.2 13.6 1.8 15.6 2.8 17.6 2.4 19.4 1.2 18.6 2.8 18.4 4.2 18.6 5.8 17.6 5 16.6 5 15.8 5.8 15.2 5.2 14 5.4 13.6 6.8 13 6.2 12.2 6.2 11.6 6.6 11.2 8 10.6 9.4 10 10.6 9.4 9.4 8.8 8 8.4 6.6 7.8 6.2 7 6.2 6.4 6.8 6 5.4 4.8 5.2 4.2 5.8 3.4 5 2.4 5 1.4 5.8 1.6 4.2 1.4 2.8 0.6 1.2 2.4 2.4 4.4 2.8 6.4 1.8 7 2.2 7.6 2.4 8.5 2.6Z"

function fledermaus(mass: number): Bild {
  return {
    b: 20 * mass,
    h: 11 * mass,
    inhalt: () => (
      <g transform={`scale(${mass})`}>
        <path d={fledermausPfad} style={silhouette} />
        <circle cx="9.3" cy="3.5" r="0.6" fill="#FFB347" />
        <circle cx="10.7" cy="3.5" r="0.6" fill="#FFB347" />
      </g>
    ),
  }
}

const kuerbisKlein: Bild = {
  b: 14,
  h: 12.6,
  inhalt: () => (
    <>
      <path d="M6.3 1.8C6.4 0.9 6.9 0.3 7.7 0L8.2 0.6C7.7 0.9 7.5 1.4 7.6 2Z" fill="#4E7A33" />
      <ellipse cx="4.5" cy="7.1" rx="3.5" ry="4.3" fill="#E8701A" />
      <ellipse cx="9.5" cy="7.1" rx="3.5" ry="4.3" fill="#E8701A" />
      <ellipse cx="7" cy="7" rx="3.1" ry="4.8" fill="#FF8A2B" />
      <path d="M4.2 5.6 5.6 5.6 4.9 4.4ZM8.4 5.6 9.8 5.6 9.1 4.4ZM4.2 7.8 5 8.6 5.9 8 7 8.8 8.1 8 9 8.6 9.8 7.8 9.2 9.6 4.8 9.6Z" style={{ fill: "var(--deko-gesicht)" }} />
    </>
  ),
}

// ---------------------------------------------------------------------------
// Große Anhänger: rund 24 × 27, für den freien Teil der Kopfzeile
// ---------------------------------------------------------------------------

/** Christbaumkugel mit goldener Kappe und einem Zackenband */
function kugel(hell: string, mitte: string, tief: string): Bild {
  return {
    b: 24,
    h: 27,
    inhalt: (id) => (
      <>
        <defs>
          <Kugelverlauf id={`${id}k`} hell={hell} mitte={mitte} tief={tief} />
        </defs>
        <circle cx="12" cy="1.6" r="1.2" fill="none" stroke={METALL_TIEF} strokeWidth="0.9" />
        <rect x="9.7" y="2.6" width="4.6" height="3.4" rx="0.9" fill={METALL} />
        <rect x="9.7" y="4.5" width="4.6" height="1.5" rx="0.7" fill={METALL_TIEF} opacity="0.55" />
        <circle cx="12" cy="16.2" r="10.4" fill={`url(#${id}k)`} />
        <path d="M2.2 15.6 5 13.2 7.8 15.6 10.6 13.2 13.4 15.6 16.2 13.2 19 15.6 21.8 13.2" fill="none" stroke="#FFFFFF" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" opacity="0.9" />
        <g fill="#FFFFFF" opacity="0.8">
          <circle cx="6.4" cy="19.8" r="0.8" />
          <circle cx="10.1" cy="20.6" r="0.8" />
          <circle cx="13.9" cy="20.6" r="0.8" />
          <circle cx="17.6" cy="19.8" r="0.8" />
        </g>
        <ellipse cx="7.9" cy="10.6" rx="1.9" ry="3.2" transform="rotate(30 7.9 10.6)" fill="#FFFFFF" opacity="0.55" />
      </>
    ),
  }
}

/** Fünfzackiger Stern mit hellen und dunklen Flächen */
const stern: Bild = {
  b: 24,
  h: 23,
  inhalt: () => (
    <>
      <circle cx="12" cy="1.4" r="1.1" fill="none" stroke={METALL_TIEF} strokeWidth="0.9" />
      <path d="M12 2.4 14.88 8.84 21.89 9.59 16.66 14.31 18.11 21.21 12 17.7 5.89 21.21 7.34 14.31 2.11 9.59 9.12 8.84Z" fill="#F9CE4E" stroke="#F9CE4E" strokeWidth="1.3" strokeLinejoin="round" />
      <path d="M12 12.8V2.4L14.88 8.84ZM12 12.8 21.89 9.59 16.66 14.31ZM12 12.8 18.11 21.21 12 17.7ZM12 12.8 5.89 21.21 7.34 14.31ZM12 12.8 2.11 9.59 9.12 8.84Z" fill="#D9951B" opacity="0.6" />
      <path d="M12 4.6 10.2 9.4" stroke="#FFFFFF" strokeWidth="0.9" strokeLinecap="round" opacity="0.7" />
    </>
  ),
}

/** Roter Fäustling mit weißem Bund */
const faeustling: Bild = {
  b: 24,
  h: 27,
  inhalt: (id) => (
    <>
      <defs>
        <Hochverlauf id={`${id}f`} oben="#F26A6E" unten="#D2343B" />
      </defs>
      <path d="M12 0V2.4" stroke={METALL_TIEF} strokeWidth="1" strokeLinecap="round" />
      <path d="M6.4 7.2H16.4V11C17.6 9.6 20.2 9.4 21.3 11.2 22.4 13 21.2 15 19.4 15.8L17.6 16.6V19.6C17.6 23.2 15.2 25.8 11.9 25.8 8.6 25.8 6.4 23.2 6.4 19.6Z" fill={`url(#${id}f)`} />
      <path d="M17.6 16.6V19.6C17.6 23.2 15.2 25.8 11.9 25.8 10.6 25.8 9.5 25.4 8.6 24.7 13.4 24.6 15.6 21.4 15.4 16.2Z" fill="#A91F27" opacity="0.5" />
      <g stroke="#FFFFFF" strokeWidth="1.1" strokeLinecap="round" opacity="0.95">
        <path d="M11.6 13.6V19.2M9.2 15 14 17.8M9.2 17.8 14 15" />
      </g>
      <rect x="5.2" y="2.2" width="12.4" height="5.6" rx="2.4" fill="#FFFFFF" strokeWidth="0.7" style={randHell} />
      <path d="M8.4 3.6V6.4M11.4 3.6V6.4M14.4 3.6V6.4" strokeWidth="0.7" strokeLinecap="round" style={randHell} />
    </>
  ),
}

/** Kleine Tanne mit bunten Kugeln */
const tanne: Bild = {
  b: 24,
  h: 28,
  inhalt: () => (
    <>
      <rect x="10.5" y="23.6" width="3" height="3.6" rx="0.5" fill="#8A5A32" />
      <g fill="#33A072" stroke="#33A072" strokeWidth="1.2" strokeLinejoin="round">
        <path d="M12 13.4 21.2 24H2.8Z" />
        <path d="M12 8.4 18.8 17.2H5.2Z" />
        <path d="M12 3.8 16.6 10.6H7.4Z" />
      </g>
      <path d="M12 13.4 21.2 24H12ZM12 8.4 18.8 17.2H12ZM12 3.8 16.6 10.6H12Z" fill="#1E6E4C" opacity="0.5" />
      <circle cx="9.6" cy="14.6" r="1" fill="#FF6B6B" />
      <circle cx="14.6" cy="20.4" r="1" fill="#FFD25A" />
      <circle cx="8" cy="21.2" r="1" fill="#8FD6F0" />
      <circle cx="13.6" cy="8.6" r="0.9" fill="#FFD25A" />
      <path d="M12 0.6 12.9 2.6 15 2.8 13.4 4.2 13.9 6.3 12 5.2 10.1 6.3 10.6 4.2 9 2.8 11.1 2.6Z" fill="#F9CE4E" />
    </>
  ),
}

/** Großer Eiskristall */
const kristall: Bild = {
  b: 24,
  h: 25,
  inhalt: () => (
    <>
      <g fill="none" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.9" style={flockeFarbe}>
        {[0, 1, 2, 3, 4, 5].map((k) => (
          <path key={k} d="M12 2.4V13M9.4 5 12 7.6 14.6 5M10.4 8.6 12 10.2 13.6 8.6" transform={`rotate(${k * 60} 12 13)`} />
        ))}
      </g>
      <g fill="none" stroke="#FFFFFF" strokeLinecap="round" strokeWidth="0.6" opacity="0.75">
        {[0, 1, 2, 3, 4, 5].map((k) => (
          <path key={k} d="M12 3V13" transform={`rotate(${k * 60} 12 13)`} />
        ))}
      </g>
      <circle cx="12" cy="13" r="1.5" fill="#FFFFFF" strokeWidth="0.8" style={flockeFarbe} />
    </>
  ),
}

/** Schneemann mit Hut und Schal (Schmuckstück im Winter) */
const schneemann: Bild = {
  b: 26,
  h: 35,
  inhalt: (id) => (
    <>
      <defs>
        <Kugelverlauf id={`${id}s`} hell="#FFFFFF" mitte="#F4F9FF" tief="#C4D8EE" />
      </defs>
      <path d="M5.4 24.2 1.6 20.6M3 21.9 2.6 19.6M20.6 24.2 24.4 20.6M23 21.9 23.4 19.6" stroke="#8A5A32" strokeWidth="1" strokeLinecap="round" />
      <circle cx="13" cy="25.6" r="8.6" fill={`url(#${id}s)`} strokeWidth="0.6" style={randHell} />
      <circle cx="13" cy="12.8" r="5.8" fill={`url(#${id}s)`} strokeWidth="0.6" style={randHell} />
      <path d="M8 16.2Q13 19.2 18 16.2L18.6 18.4Q13 21.6 7.4 18.4Z" fill="#E5484D" />
      <path d="M15.2 18.9 17.6 24.4 15.2 25 13.6 19.9Z" fill="#C8363C" />
      <circle cx="10.9" cy="11.6" r="0.85" fill="#22303F" />
      <circle cx="15.1" cy="11.6" r="0.85" fill="#22303F" />
      <path d="M13 12.9 17.6 14 13 14.9Z" fill="#FF8A2B" />
      <circle cx="13" cy="23.6" r="0.9" fill="#22303F" />
      <circle cx="13" cy="27.4" r="0.9" fill="#22303F" />
      <rect x="7.2" y="6.4" width="11.6" height="1.9" rx="0.95" fill="#2B3A55" />
      <rect x="9.2" y="1" width="7.6" height="6" rx="1.2" fill="#2B3A55" />
      <rect x="9.2" y="4.6" width="7.6" height="1.6" fill="#E5484D" />
      <rect x="10" y="1.8" width="1.2" height="2.2" rx="0.6" fill="#FFFFFF" opacity="0.25" />
    </>
  ),
}

/** Eichenblatt mit runden Buchten */
function eichenblatt(farbe: string, tief: string): Bild {
  return {
    b: 24,
    h: 28,
    inhalt: () => (
      <>
        <path d="M12 0.4V5" stroke={tief} strokeWidth="1.5" strokeLinecap="round" />
        <path
          d="M12 4C14.5 4 15.5 6 14.6 7.6 17 7.2 18.4 9.4 16.8 11.4 19.4 11.6 20 14.4 17.8 15.8 19.8 16.8 19.4 19.8 17 20.2 17.6 22.6 15.4 24.2 13.6 23.2 13.4 25 12.6 26.4 12 27 11.4 26.4 10.6 25 10.4 23.2 8.6 24.2 6.4 22.6 7 20.2 4.6 19.8 4.2 16.8 6.2 15.8 4 14.4 4.6 11.6 7.2 11.4 5.6 9.4 7 7.2 9.4 7.6 8.5 6 9.5 4 12 4Z"
          fill={farbe}
        />
        <path d="M12 4C14.5 4 15.5 6 14.6 7.6 17 7.2 18.4 9.4 16.8 11.4 19.4 11.6 20 14.4 17.8 15.8 19.8 16.8 19.4 19.8 17 20.2 17.6 22.6 15.4 24.2 13.6 23.2 13.4 25 12.6 26.4 12 27Z" fill={tief} opacity="0.32" />
        <path d="M12 5V25M12 10 15.4 8.4M12 10 8.6 8.4M12 14.4 16.4 12.6M12 14.4 7.6 12.6M12 18.8 16.2 17.4M12 18.8 7.8 17.4" stroke={tief} strokeWidth="0.75" strokeLinecap="round" opacity="0.8" fill="none" />
      </>
    ),
  }
}

/** Eichel mit Hütchen */
const eichel: Bild = {
  b: 20,
  h: 24,
  inhalt: (id) => (
    <>
      <defs>
        <Kugelverlauf id={`${id}e`} hell="#F0C68C" mitte="#D49A55" tief="#A56B2B" />
      </defs>
      <path d="M10 0.5V3.6" stroke="#6B4423" strokeWidth="1.6" strokeLinecap="round" />
      <path d="M4.6 10.2C4.6 16 7.6 21 10 22.8 12.4 21 15.4 16 15.4 10.2Z" fill={`url(#${id}e)`} />
      <circle cx="10" cy="23" r="0.7" fill="#7A4E2A" />
      <path d="M3.6 10C3.6 5.4 6.4 3 10 3S16.4 5.4 16.4 10Q10 11.8 3.6 10Z" fill="#7A4E2A" />
      <path d="M6.2 5.6 13.8 5.6M4.6 7.6 15.4 7.6M4 9.4 16 9.4M7.4 4.2 6 9.8M10 3.4V10.6M12.6 4.2 14 9.8" stroke="#5A3719" strokeWidth="0.6" strokeLinecap="round" opacity="0.9" />
      <path d="M5.4 5.4C6.4 4.2 8 3.6 9.4 3.6" stroke="#A9764A" strokeWidth="0.8" strokeLinecap="round" fill="none" opacity="0.8" />
    </>
  ),
}

/** Glänzende Kastanie */
const kastanie: Bild = {
  b: 22,
  h: 22,
  inhalt: (id) => (
    <>
      <defs>
        <Kugelverlauf id={`${id}k`} hell="#C96A3B" mitte="#8A3A18" tief="#4E1B08" />
      </defs>
      <path d="M11 0V3.6" stroke="#6B4423" strokeWidth="1.2" strokeLinecap="round" />
      <ellipse cx="11" cy="12.8" rx="9.2" ry="8.4" fill={`url(#${id}k)`} />
      <path d="M4.4 9.6C7 5.4 15 5.4 17.6 9.6 14.6 11.8 7.4 11.8 4.4 9.6Z" fill="#EBCFA6" />
      <path d="M5.2 15.2C6 17.8 8 19.6 10.6 20" stroke="#F0A583" strokeWidth="1.1" strokeLinecap="round" fill="none" opacity="0.6" />
    </>
  ),
}

/** Fliegenpilz */
const pilz: Bild = {
  b: 24,
  h: 26,
  inhalt: (id) => (
    <>
      <defs>
        <Hochverlauf id={`${id}p`} oben="#F4676B" unten="#CE2F38" />
      </defs>
      <path d="M12 0V3.2" stroke="#6B4423" strokeWidth="1.2" strokeLinecap="round" />
      <path d="M9 14.2H15C15 18 16.6 21.4 17 23.4 17.2 24.6 16.2 25.4 15 25.4H9C7.8 25.4 6.8 24.6 7 23.4 7.4 21.4 9 18 9 14.2Z" fill="#FFF3DC" stroke="#E0CCA6" strokeWidth="0.6" />
      <path d="M8.5 16.6Q12 18.6 15.5 16.6L15.9 17.9Q12 20.2 8.1 17.9Z" fill="#EBD9B3" />
      <path d="M2.4 13.2C2.4 6.8 6.8 3 12 3S21.6 6.8 21.6 13.2C21.6 14.8 2.4 14.8 2.4 13.2Z" fill={`url(#${id}p)`} />
      <g fill="#FFFFFF">
        <circle cx="8" cy="7.6" r="1.5" />
        <circle cx="14.6" cy="6.4" r="1.2" />
        <circle cx="17.8" cy="10.6" r="1.4" />
        <circle cx="5.4" cy="11.4" r="1" />
        <circle cx="11.6" cy="10.9" r="1.1" />
      </g>
    </>
  ),
}

/** Kirschblüte mit fünf eingekerbten Blütenblättern */
function kirschbluete(farbe: string, rand: string, mitte: string): Bild {
  return {
    b: 24,
    h: 25,
    inhalt: () => (
      <>
        <path d="M12 0V2.6" stroke="#8A5A32" strokeWidth="1" strokeLinecap="round" />
        {[0, 1, 2, 3, 4].map((k) => (
          <path key={k} d="M0 -1C-4.4 -2.6 -5.6 -7.8 -2.1 -10.6L0 -9 2.1 -10.6C5.6 -7.8 4.4 -2.6 0 -1Z" transform={`translate(12 13.6) rotate(${k * 72})`} fill={farbe} stroke={rand} strokeWidth="0.6" strokeLinejoin="round" />
        ))}
        <circle cx="12" cy="13.6" r="2.5" fill={mitte} />
        <g fill="#FFD25A">
          {[0, 1, 2, 3, 4].map((k) => {
            const w = ((-54 + k * 72) * Math.PI) / 180
            return <circle key={k} cx={zahl(12 + 4.3 * Math.cos(w))} cy={zahl(13.6 + 4.3 * Math.sin(w))} r="0.7" />
          })}
        </g>
      </>
    ),
  }
}

/** Glockenblume: hängt von selbst nach unten */
const glockenblume: Bild = {
  b: 22,
  h: 27,
  inhalt: (id) => (
    <>
      <defs>
        <Hochverlauf id={`${id}g`} oben="#C3AAF4" unten="#9471DE" />
      </defs>
      <path d="M11 0V5" stroke="#3F8F5C" strokeWidth="1.4" strokeLinecap="round" />
      <circle cx="11" cy="24.2" r="1.3" fill="#FFD25A" />
      <path d="M9 7.4H13C16.6 9.4 19.4 14.6 19.6 21.2L17.2 24.6 15 21.6 13 25.2 11 21.8 9 25.2 7 21.6 4.8 24.6 2.4 21.2C2.6 14.6 5.4 9.4 9 7.4Z" fill={`url(#${id}g)`} strokeLinejoin="round" />
      <path d="M13 7.4C16.6 9.4 19.4 14.6 19.6 21.2L17.2 24.6 15 21.6 14 23.4C15 18 14.6 12 13 7.4Z" fill="#6E4FC0" opacity="0.4" />
      <path d="M7.2 12.4C6 15 5.4 17.6 5.2 20" stroke="#FFFFFF" strokeWidth="1.1" strokeLinecap="round" fill="none" opacity="0.5" />
      <path d="M7.6 6.8C7.6 4.2 14.4 4.2 14.4 6.8L13.2 8.8H8.8Z" fill="#4FA36E" />
    </>
  ),
}

/** Biene */
const biene: Bild = {
  b: 26,
  h: 21,
  inhalt: (id) => (
    <>
      <defs>
        <Kugelverlauf id={`${id}b`} hell="#FFE27A" mitte="#FFC93C" tief="#E9A21A" />
        <clipPath id={`${id}c`}>
          <ellipse cx="13.6" cy="13.4" rx="7.8" ry="6.2" />
        </clipPath>
      </defs>
      <path d="M13 0V6" stroke="var(--deko-faden)" strokeWidth="0.8" strokeLinecap="round" />
      <g className="deko-summen">
        <ellipse cx="11" cy="6.6" rx="3.8" ry="2.7" transform="rotate(-24 11 6.6)" fill="#EAF6FF" stroke="#9CC3E6" strokeWidth="0.5" opacity="0.92" />
        <ellipse cx="16.4" cy="6.4" rx="3.8" ry="2.7" transform="rotate(20 16.4 6.4)" fill="#EAF6FF" stroke="#9CC3E6" strokeWidth="0.5" opacity="0.92" />
      </g>
      <path d="M21 12.2 24.6 13.4 21 14.6Z" fill="#2B2B33" />
      <ellipse cx="13.6" cy="13.4" rx="7.8" ry="6.2" fill={`url(#${id}b)`} />
      <g clipPath={`url(#${id}c)`} fill="#2B2B33">
        <path d="M11.4 6Q10 13.4 11.4 21H13.8Q12.4 13.4 13.8 6Z" />
        <path d="M16.2 6Q14.8 13.4 16.2 21H18.6Q17.2 13.4 18.6 6Z" />
      </g>
      <circle cx="5.6" cy="13.2" r="3.9" fill="#2B2B33" />
      <circle cx="4.5" cy="12.4" r="1.1" fill="#FFFFFF" />
      <circle cx="4.3" cy="12.5" r="0.5" fill="#2B2B33" />
      <path d="M3.4 9.8C2.6 8.4 1.8 7.8 0.8 7.6M5.6 9.4C5.4 8 4.8 7 3.8 6.4" stroke="#2B2B33" strokeWidth="0.7" strokeLinecap="round" fill="none" />
    </>
  ),
}

/** Drei frische Blätter an einem Zweig */
const blattzweig: Bild = {
  b: 24,
  h: 24,
  inhalt: () => (
    <>
      <path d="M12 0V8.4" stroke="#3F8F5C" strokeWidth="1.3" strokeLinecap="round" />
      <path d="M12 7C6.5 6.4 2.6 10 2.4 15.6 8 16.4 11.8 12.6 12 7Z" fill="#6CC28A" />
      <path d="M12 7C17.5 6.4 21.4 10 21.6 15.6 16 16.4 12.2 12.6 12 7Z" fill="#4FA970" />
      <path d="M12 8C15.4 11.4 15.6 18.6 12 23 8.4 18.6 8.6 11.4 12 8Z" fill="#84D6A2" />
      <path d="M12 8C15.4 11.4 15.6 18.6 12 23Z" fill="#4FA970" opacity="0.45" />
      <path d="M12 9.4V21M10.8 8.4 4.6 14M13.2 8.4 19.4 14" stroke="#2F7F51" strokeWidth="0.7" strokeLinecap="round" opacity="0.7" fill="none" />
    </>
  ),
}

/** Schmetterling, dessen Flügel schlagen (Schmuckstück im Frühling): Die Flügel sind die Lage hinten, der Körper bleibt ruhig */
const schmetterlingsfluegel = (id: string) => {
  const fluegel = (
    <>
      <path d="M14.2 12.4C10.6 5 4.4 3.4 2.6 6.6 0.8 9.8 4.6 14.6 14.2 13.8Z" fill={`url(#${id}o)`} />
      <path d="M14.2 13.8C8 14.2 4.6 17.6 6.2 21 7.8 24.2 12.6 21.8 14.2 15.4Z" fill={`url(#${id}u)`} />
      <circle cx="6.2" cy="8.6" r="1.5" fill="#FFFFFF" opacity="0.85" />
      <circle cx="9.4" cy="18.8" r="1.1" fill="#FFFFFF" opacity="0.8" />
      <circle cx="10" cy="10" r="0.8" fill="#FFE27A" opacity="0.9" />
    </>
  )
  return (
    <>
      <defs>
        <Hochverlauf id={`${id}o`} oben="#FFB7CE" unten="#F2729F" />
        <Hochverlauf id={`${id}u`} oben="#FFC773" unten="#F59D15" />
      </defs>
      {fluegel}
      <g transform="translate(30 0) scale(-1 1)">{fluegel}</g>
    </>
  )
}
const schmetterling: Bild = {
  b: 30,
  h: 25,
  hinten: { inhalt: schmetterlingsfluegel, klasse: "deko-fluegel", ursprung: "50% 55%" },
  inhalt: () => (
    <>
      <path d="M15 0V8" stroke="var(--deko-faden)" strokeWidth="0.8" strokeLinecap="round" />
      <path d="M14.5 8.6C13.8 6.6 12.6 5.6 11.4 5.4M15.5 8.6C16.2 6.6 17.4 5.6 18.6 5.4" stroke="#4A3040" strokeWidth="0.7" strokeLinecap="round" fill="none" />
      <rect x="14" y="8" width="2" height="12" rx="1" fill="#4A3040" />
    </>
  ),
}

/** Lampion aus Papier mit Quaste */
function lampion(hell: string, mitte: string, tief: string, quaste: string): Bild {
  return {
    b: 22,
    h: 30,
    inhalt: (id) => (
      <>
        <defs>
          <Kugelverlauf id={`${id}l`} hell={hell} mitte={mitte} tief={tief} />
        </defs>
        <path d="M8.6 2.4C8.6 -0.2 13.4 -0.2 13.4 2.4" stroke="#3B4A5E" strokeWidth="0.8" fill="none" />
        <path d="M11 23V28" stroke={quaste} strokeWidth="1.5" strokeLinecap="round" />
        <path d="M9.6 26.4 9.2 29.4M11 26.6V29.8M12.4 26.4 12.8 29.4" stroke={quaste} strokeWidth="0.8" strokeLinecap="round" />
        <ellipse cx="11" cy="12.8" rx="9.8" ry="9.6" fill={`url(#${id}l)`} />
        <g fill="none" stroke={tief} strokeWidth="0.7" opacity="0.45">
          <path d="M11 3.2V22.4M7.4 3.8Q3.6 12.8 7.4 21.8M14.6 3.8Q18.4 12.8 14.6 21.8M4.2 6Q-0.6 12.8 4.2 19.6M17.8 6Q22.6 12.8 17.8 19.6" />
        </g>
        <ellipse cx="7" cy="8.6" rx="1.7" ry="3" transform="rotate(24 7 8.6)" fill="#FFFFFF" opacity="0.45" />
        <rect x="7.6" y="1.8" width="6.8" height="2.4" rx="0.8" fill="#3B4A5E" />
        <rect x="7.6" y="21.4" width="6.8" height="2.2" rx="0.8" fill="#3B4A5E" />
      </>
    ),
  }
}

/** Eistüte */
const eis: Bild = {
  b: 20,
  h: 30,
  inhalt: (id) => (
    <>
      <defs>
        <Kugelverlauf id={`${id}e`} hell="#FFD0DC" mitte="#FF9DB5" tief="#EE6E91" />
        <clipPath id={`${id}c`}>
          <path d="M4.4 11H15.6L10 29Z" />
        </clipPath>
      </defs>
      <path d="M4.4 11H15.6L10 29Z" fill="#EDBB72" stroke="#EDBB72" strokeWidth="0.8" strokeLinejoin="round" />
      <g clipPath={`url(#${id}c)`} stroke="#C28B3E" strokeWidth="0.65" opacity="0.85">
        <path d="M2 14 12 24M6 10 16 20M10 8 18 16M18 14 8 24M14 10 4 20M10 8 2 16M6 22 10 26M14 22 10 26" />
      </g>
      <path d="M10 11H15.6L10 29Z" fill="#B97F35" opacity="0.25" />
      <circle cx="10" cy="8.2" r="6.8" fill={`url(#${id}e)`} />
      <path d="M3.4 9.4C3.4 12.6 5.2 12.8 6 11.6 6.6 13.6 8.6 13.6 9.4 12 10.4 13.8 12.6 13.6 13.4 11.8 14.4 13 16.6 12.4 16.6 9.4Z" fill="#FF9DB5" />
      <ellipse cx="7" cy="5.6" rx="1.4" ry="2.2" transform="rotate(30 7 5.6)" fill="#FFFFFF" opacity="0.6" />
      <path d="M11.4 4.4 12.6 5.2M13.4 7.8 14.4 7M9.6 9 10.6 9.8" stroke="#FFFFFF" strokeWidth="0.8" strokeLinecap="round" opacity="0.9" />
      <circle cx="10" cy="1.6" r="1.5" fill="#E5484D" />
    </>
  ),
}

/** Stück Wassermelone */
const melone: Bild = {
  b: 24,
  h: 24,
  inhalt: (id) => (
    <>
      <defs>
        <Hochverlauf id={`${id}m`} oben="#FF7384" unten="#F2455C" />
      </defs>
      <path d="M12 0V3.6" stroke="var(--deko-faden)" strokeWidth="0.8" strokeLinecap="round" />
      <path d="M1.8 8.6Q12 0.4 22.2 8.6L12 23.6Z" fill="#3FA35B" stroke="#3FA35B" strokeWidth="0.8" strokeLinejoin="round" />
      <path d="M3.6 9.6Q12 3 20.4 9.6L12 22.6Z" fill="#E9F7DF" />
      <path d="M4.6 10.4Q12 4.6 19.4 10.4L12 22Z" fill={`url(#${id}m)`} />
      <g fill="#3B2A2A">
        <ellipse cx="9.2" cy="11" rx="0.7" ry="1.1" transform="rotate(-18 9.2 11)" />
        <ellipse cx="14.8" cy="11" rx="0.7" ry="1.1" transform="rotate(18 14.8 11)" />
        <ellipse cx="12" cy="9.2" rx="0.7" ry="1.1" />
        <ellipse cx="12" cy="14.4" rx="0.7" ry="1.1" />
        <ellipse cx="10.6" cy="17.6" rx="0.6" ry="1" transform="rotate(-12 10.6 17.6)" />
        <ellipse cx="13.4" cy="17.6" rx="0.6" ry="1" transform="rotate(12 13.4 17.6)" />
      </g>
    </>
  ),
}

/** Wasserball */
const wasserball: Bild = {
  b: 24,
  h: 25,
  inhalt: (id) => (
    <>
      <defs>
        <radialGradient id={`${id}w`} cx="0.36" cy="0.3" r="0.8">
          <stop offset="0.5" stopColor="#000000" stopOpacity="0" />
          <stop offset="1" stopColor="#000000" stopOpacity="0.22" />
        </radialGradient>
      </defs>
      <path d="M12 0V3.6" stroke="var(--deko-faden)" strokeWidth="0.8" strokeLinecap="round" />
      <circle cx="12" cy="13.8" r="10.2" fill="#FFFFFF" />
      <path d="M12 3.6A10.2 10.2 0 0 0 12 24Q0 13.8 12 3.6Z" fill="#FF7A6B" />
      <path d="M12 3.6Q7.6 13.8 12 24 16.4 13.8 12 3.6Z" fill="#FFC23D" />
      <path d="M12 3.6A10.2 10.2 0 0 1 12 24Q24 13.8 12 3.6Z" fill="#2BB3C0" />
      <circle cx="12" cy="13.8" r="10.2" fill={`url(#${id}w)`} />
      <ellipse cx="7.6" cy="8.8" rx="1.6" ry="2.8" transform="rotate(32 7.6 8.8)" fill="#FFFFFF" opacity="0.65" />
      <circle cx="12" cy="4.2" r="1.3" fill="#FFFFFF" stroke="#D8DEE5" strokeWidth="0.4" />
    </>
  ),
}

/** Seestern */
const seestern: Bild = {
  b: 24,
  h: 24,
  inhalt: () => (
    <>
      <path d="M12 0V3" stroke="var(--deko-faden)" strokeWidth="0.8" strokeLinecap="round" />
      <path d="M12 4.2 14.9 9.6 20.9 10.5 16.6 14.8 17.6 20.8 12 18 6.4 20.8 7.4 14.8 3.1 10.5 9.1 9.6Z" fill="#FF8F5E" stroke="#FF8F5E" strokeWidth="2.6" strokeLinejoin="round" />
      <path d="M12 13.4 20.9 10.5 16.6 14.8 17.6 20.8 12 18Z" fill="#E0623A" opacity="0.35" />
      <g fill="#FFD9C2">
        {[0, 1, 2, 3, 4].map((k) => {
          const w = ((-90 + k * 72) * Math.PI) / 180
          return (
            <g key={k}>
              <circle cx={zahl(12 + 3.2 * Math.cos(w))} cy={zahl(13.4 + 3.2 * Math.sin(w))} r="0.7" />
              <circle cx={zahl(12 + 6 * Math.cos(w))} cy={zahl(13.4 + 6 * Math.sin(w))} r="0.55" />
            </g>
          )
        })}
      </g>
    </>
  ),
}

/** Sonne mit Gesicht: Nur die Strahlen drehen sich (Schmuckstück im Sommer) */
const sonne: Bild = {
  b: 30,
  h: 31,
  hinten: {
    klasse: "deko-drehen",
    ursprung: "50% 51.6%",
    inhalt: () => (
      <g fill="#F6A623">
        {[0, 1, 2, 3, 4, 5, 6, 7].map((k) => (
          <path key={k} d={k % 2 ? "M15 4.4 16.5 8H13.5Z" : "M15 2 17 7.6H13Z"} transform={`rotate(${k * 45} 15 16)`} stroke="#F6A623" strokeWidth="0.8" strokeLinejoin="round" />
        ))}
      </g>
    ),
  },
  inhalt: (id) => (
    <>
      <defs>
        <Kugelverlauf id={`${id}s`} hell="#FFE98A" mitte="#FFCB45" tief="#F5A623" />
      </defs>
      <circle cx="15" cy="16" r="8" fill={`url(#${id}s)`} />
      <circle cx="12.3" cy="14.9" r="0.95" fill="#8A4B00" />
      <circle cx="17.7" cy="14.9" r="0.95" fill="#8A4B00" />
      <path d="M12 17.8Q15 20.6 18 17.8" stroke="#8A4B00" strokeWidth="1" strokeLinecap="round" fill="none" />
      <circle cx="10.8" cy="17.6" r="1.2" fill="#FF8A5B" opacity="0.6" />
      <circle cx="19.2" cy="17.6" r="1.2" fill="#FF8A5B" opacity="0.6" />
      <ellipse cx="11.8" cy="11.8" rx="1.2" ry="2" transform="rotate(40 11.8 11.8)" fill="#FFFFFF" opacity="0.5" />
    </>
  ),
}

/** Kürbis-Laterne: Im Dunkeln leuchtet das Gesicht und flackert wie von einer Kerze (eigene Lage vorn) */
const kuerbis: Bild = {
  b: 26,
  h: 25,
  vorn: {
    klasse: "deko-kerze",
    inhalt: () => (
      <g style={{ fill: "var(--deko-gesicht)" }}>
        <path d="M7.4 13 10.6 13 9 10ZM15.4 13 18.6 13 17 10ZM12.1 15.6 13.9 15.6 13 14Z" />
        <path d="M6.6 16.4 8.6 17.8 10.2 16.6 11.8 18 13 16.8 14.2 18 15.8 16.6 17.4 17.8 19.4 16.4 18 20.4Q13 22.6 8 20.4Z" />
      </g>
    ),
  },
  inhalt: (id) => (
    <>
      <defs>
        <Kugelverlauf id={`${id}m`} hell="#FFAE5C" mitte="#FF8A2B" tief="#E36A12" />
        <Kugelverlauf id={`${id}s`} hell="#F58A33" mitte="#E8701A" tief="#C4560C" />
      </defs>
      <path d="M11.6 5.6C11.6 3.4 12.4 1.6 14.2 0.8L15.2 2.4C14.2 3 13.8 4.2 14 5.6Z" fill="#4E7A33" />
      <ellipse cx="7.4" cy="14.8" rx="6.2" ry="8.2" fill={`url(#${id}s)`} />
      <ellipse cx="18.6" cy="14.8" rx="6.2" ry="8.2" fill={`url(#${id}s)`} />
      <ellipse cx="13" cy="14.6" rx="6.6" ry="9" fill={`url(#${id}m)`} />
      <path d="M4.2 10C3 12.6 3 16.4 4.2 19.2" stroke="#FFC48A" strokeWidth="1.1" strokeLinecap="round" fill="none" opacity="0.7" />
    </>
  ),
}

/** Freundliches Gespenst */
const gespenst: Bild = {
  b: 22,
  h: 26,
  inhalt: (id) => (
    <>
      <defs>
        <Hochverlauf id={`${id}g`} oben="#FFFFFF" unten="#E9E0F8" />
      </defs>
      <path d="M11 0V3" stroke="var(--deko-faden)" strokeWidth="0.8" strokeLinecap="round" />
      <path d="M3 12.4C3 6.4 6.6 2.6 11 2.6S19 6.4 19 12.4V22.8L16.4 20.6 13.8 23.4 11 20.8 8.2 23.4 5.6 20.6 3 22.8Z" fill={`url(#${id}g)`} strokeWidth="0.7" strokeLinejoin="round" style={{ stroke: "var(--deko-rand-geist)" }} />
      <path d="M19 12.4V22.8L16.4 20.6 15.6 21.5C16.6 17 16.8 10 14.6 4 17.2 5.6 19 8.6 19 12.4Z" fill="#CDBDEB" opacity="0.6" />
      <ellipse cx="8.2" cy="11" rx="1.35" ry="1.95" fill="#2A1B3D" />
      <ellipse cx="13.8" cy="11" rx="1.35" ry="1.95" fill="#2A1B3D" />
      <circle cx="8.6" cy="10.3" r="0.45" fill="#FFFFFF" />
      <circle cx="14.2" cy="10.3" r="0.45" fill="#FFFFFF" />
      <ellipse cx="11" cy="15.6" rx="1.3" ry="1.7" fill="#2A1B3D" />
      <circle cx="5.8" cy="14" r="1" fill="#F7A1BE" opacity="0.7" />
      <circle cx="16.2" cy="14" r="1" fill="#F7A1BE" opacity="0.7" />
    </>
  ),
}

/** Hexenhut mit Schnalle */
const hexenhut: Bild = {
  b: 26,
  h: 24,
  inhalt: (id) => (
    <>
      <defs>
        <Hochverlauf id={`${id}h`} oben="#8A4AD6" unten="#5A2599" />
      </defs>
      <ellipse cx="13" cy="19.4" rx="11.6" ry="3.4" fill="#45207A" />
      <path d="M14.4 0.6C16 6.4 17.8 12.4 19.6 18.4H6.4C8.6 13.6 10.6 8.4 11.6 4 12.2 1.6 13.2 0.2 14.4 0.6Z" fill={`url(#${id}h)`} />
      <path d="M14.4 0.6C16 6.4 17.8 12.4 19.6 18.4H15.4C15.8 12 15.4 5.6 14.4 0.6Z" fill="#3A176B" opacity="0.4" />
      <path d="M7.5 15.8H18.8L19.6 18.4H6.4Z" fill="#FF8A1F" />
      <rect x="11.4" y="15.4" width="3.4" height="3.2" rx="0.6" fill="none" stroke="#FFD86B" strokeWidth="1" />
      <path d="M10.4 9 10.8 10 11.8 10.2 10.8 10.6 10.4 11.6 10 10.6 9 10.2 10 10Z" fill="#FFD86B" />
    </>
  ),
}

/** Eingewickeltes Bonbon */
const bonbon: Bild = {
  b: 28,
  h: 16,
  inhalt: (id) => (
    <>
      <defs>
        <Kugelverlauf id={`${id}b`} hell="#FFB067" mitte="#FF8A1F" tief="#E06A0A" />
        <clipPath id={`${id}c`}>
          <ellipse cx="14" cy="9" rx="6.6" ry="5.8" />
        </clipPath>
      </defs>
      <path d="M14 0V3.4" stroke="var(--deko-faden)" strokeWidth="0.8" strokeLinecap="round" />
      <path d="M8.6 9 1.4 4.4Q3.4 9 1.4 13.6Z" fill="#FFB86B" stroke="#FFB86B" strokeWidth="0.8" strokeLinejoin="round" />
      <path d="M19.4 9 26.6 4.4Q24.6 9 26.6 13.6Z" fill="#F29A3F" stroke="#F29A3F" strokeWidth="0.8" strokeLinejoin="round" />
      <ellipse cx="14" cy="9" rx="6.6" ry="5.8" fill={`url(#${id}b)`} />
      <g clipPath={`url(#${id}c)`} fill="#6B2FB3" opacity="0.92">
        <path d="M9.4 2 12 2 9.6 16H7Z" />
        <path d="M14.6 2 17.2 2 14.8 16H12.2Z" />
        <path d="M19.8 2 22.4 2 20 16H17.4Z" />
      </g>
      <ellipse cx="11.4" cy="6.4" rx="1.6" ry="1" transform="rotate(-24 11.4 6.4)" fill="#FFFFFF" opacity="0.55" />
    </>
  ),
}

/** Spinne am Faden (Schmuckstück zu Halloween) */
const spinne: Bild = {
  b: 24,
  h: 21,
  inhalt: () => (
    <>
      <g fill="none" strokeWidth="1.15" strokeLinecap="round" strokeLinejoin="round" style={{ stroke: "var(--deko-silhouette)" }}>
        <path d="M10 9.4Q6 5.6 3.4 8.4M9.8 10.8Q5 10 2.6 12.8M9.8 12.2Q5.2 13.4 3.8 16.8M10.4 13.6Q7 16.6 6.6 20" />
        <path d="M14 9.4Q18 5.6 20.6 8.4M14.2 10.8Q19 10 21.4 12.8M14.2 12.2Q18.8 13.4 20.2 16.8M13.6 13.6Q17 16.6 17.4 20" />
      </g>
      <circle cx="12" cy="13" r="4" style={silhouette} />
      <circle cx="12" cy="8.2" r="2.7" style={silhouette} />
      <circle cx="10.8" cy="11.4" r="1" fill="#FFFFFF" opacity="0.18" />
      <circle cx="11" cy="7.9" r="0.85" fill="#FFFFFF" />
      <circle cx="13" cy="7.9" r="0.85" fill="#FFFFFF" />
      <circle cx="11.1" cy="8.1" r="0.4" fill="#2A1B3D" />
      <circle cx="13.1" cy="8.1" r="0.4" fill="#2A1B3D" />
    </>
  ),
}

/** Raute aus dem Logo der CHS als Anhänger */
function raute(farbe: string): Bild {
  return {
    b: 22,
    h: 25,
    inhalt: () => (
      <>
        <circle cx="11" cy="2" r="1.3" fill="none" stroke="var(--deko-faden)" strokeWidth="0.9" />
        <path d="M11 4 20 13.5 11 23 2 13.5Z" fill={farbe} stroke={farbe} strokeWidth="1.8" strokeLinejoin="round" />
        <path d="M11 4 2 13.5H11Z" fill="#FFFFFF" opacity="0.16" />
        <path d="M11 23 20 13.5H11Z" fill="#000000" opacity="0.16" />
        <path d="M11 8.2 16 13.5 11 18.8 6 13.5Z" fill="none" stroke="#FFFFFF" strokeWidth="0.9" strokeLinejoin="round" opacity="0.6" />
      </>
    ),
  }
}

/** Die vier Rauten aus dem Logo der CHS: oben Kunst und Medien, unten Mode und Wirtschaft (Schmuckstück) */
const rauten: Bild = {
  b: 24,
  h: 24,
  inhalt: () => (
    <>
      {(
        [
          [7, 6, "#F59D15"],
          [17, 6, "#E74131"],
          [7, 16, "#32435D"],
          [17, 16, "#008C9D"],
        ] as const
      ).map(([x, y, farbe]) => (
        <g key={farbe} transform={`rotate(45 ${x} ${y})`}>
          <rect x={x - 3.2} y={y - 3.2} width="6.4" height="6.4" rx="0.7" fill={farbe} />
          <rect x={x - 3.2} y={y - 3.2} width="6.4" height="3.2" rx="0.7" fill="#FFFFFF" opacity="0.18" />
        </g>
      ))}
    </>
  ),
}

// ---------------------------------------------------------------------------
// Was im Hintergrund fällt oder schwebt: schlicht und flach, weil es klein und oft da ist
// ---------------------------------------------------------------------------

const schneeRund: Bild = {
  b: 10,
  h: 10,
  inhalt: () => (
    <>
      <circle cx="5" cy="5" r="4.6" style={{ fill: "var(--deko-schnee)" }} opacity="0.35" />
      <circle cx="5" cy="5" r="3" style={{ fill: "var(--deko-schnee)" }} />
    </>
  ),
}

const schneeStern: Bild = {
  b: 12,
  h: 12,
  gedreht: true,
  inhalt: () => (
    <g strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" fill="none" style={{ stroke: "var(--deko-schnee)" }}>
      {[0, 1, 2, 3, 4, 5].map((k) => (
        <path key={k} d="M6 0.8V6M4.7 2.1 6 3.4 7.3 2.1" transform={`rotate(${k * 60} 6 6)`} />
      ))}
    </g>
  ),
}

function laub(farbe: string, tief: string): Bild {
  return {
    b: 12,
    h: 16,
    inhalt: () => (
      <>
        <path d="M6 1.2C10.6 3.6 11 10.4 6 15 1 10.4 1.4 3.6 6 1.2Z" fill={farbe} />
        <path d="M6 1.2C10.6 3.6 11 10.4 6 15Z" fill={tief} opacity="0.45" />
        <path d="M6 0V13.4M6 5.6 8.4 4.2M6 5.6 3.6 4.2M6 9 8.8 7.6M6 9 3.2 7.6" stroke={tief} strokeWidth="0.6" strokeLinecap="round" fill="none" />
      </>
    ),
  }
}

function bluetenblatt(farbe: string, tief: string): Bild {
  return {
    b: 10,
    h: 12,
    inhalt: () => (
      <>
        <path d="M5 11.4C0.6 8.6 0.4 3.4 3.2 0.8L5 2.2 6.8 0.8C9.6 3.4 9.4 8.6 5 11.4Z" fill={farbe} />
        <path d="M5 11.4C3.6 9.4 3.4 6 5 2.2 6.6 6 6.4 9.4 5 11.4Z" fill={tief} opacity="0.5" />
      </>
    ),
  }
}

const blase: Bild = {
  b: 16,
  h: 16,
  inhalt: () => (
    <>
      <circle cx="8" cy="8" r="7.2" strokeWidth="0.9" style={{ fill: "var(--deko-blase)", stroke: "var(--deko-blase-rand)" }} />
      <path d="M4 6.4C4.6 4.6 6 3.6 7.6 3.4" strokeWidth="1.2" strokeLinecap="round" fill="none" style={{ stroke: "var(--deko-blase-glanz)" }} />
      <circle cx="11.6" cy="11.4" r="0.8" style={{ fill: "var(--deko-blase-glanz)" }} opacity="0.7" />
    </>
  ),
}

const gluehwurm: Bild = {
  b: 14,
  h: 14,
  inhalt: () => (
    <>
      <circle cx="7" cy="7" r="6.6" fill="#FFE27A" opacity="0.16" />
      <circle cx="7" cy="7" r="3.6" fill="#FFE27A" opacity="0.3" />
      <circle cx="7" cy="7" r="1.7" fill="#FFF3B8" />
    </>
  ),
}

const fledermausFlug: Bild = {
  b: 20,
  h: 11,
  inhalt: () => <path d={fledermausPfad} style={silhouette} />,
}

function rauteKlein(farbe: string): Bild {
  return {
    b: 10,
    h: 10,
    inhalt: () => <rect x="1.8" y="1.8" width="6.4" height="6.4" rx="0.8" fill={farbe} transform="rotate(45 5 5)" />,
  }
}

// ---------------------------------------------------------------------------
// Die sechs Dekorationen
// ---------------------------------------------------------------------------

/** Wie sich die Teile im Hintergrund bewegen */
export type WetterArt = "fallen" | "taumeln" | "wehen" | "steigen" | "fliegen" | "schweben" | "gluehen"

export type Thema = {
  name: string
  /** Ein Satz für die Auswahl (Hinweis am Knopf) */
  text: string
  /** Kleine Teile für den schmalen Streifen über den Knöpfen, der Reihe nach */
  klein: Bild[]
  /** Große Anhänger für den freien Teil der Kopfzeile, der Reihe nach */
  gross: Bild[]
  /** Das Schmuckstück: am Computer im freien Rand rechts, am Handy der erste große Anhänger */
  schmuck: Bild
  /** Symbol für die Auswahl in den Einstellungen */
  symbol: Bild
  /** Kleine Perlen auf der Schnur, wo über einem Knopf kein Teil Platz hat */
  perlen: string[]
  /** So weit schwingen die kleinen Teile von selbst (Grad) */
  winkel: number
  /** Was im Hintergrund unterwegs ist */
  wetter: { art: WetterArt; teile: Bild[]; /** Nur im dunklen Modus: andere Teile (Glühwürmchen statt Seifenblasen) */ dunkel?: { art: WetterArt; teile: Bild[] } }
}

const ahornOrange = ahorn("#EF7F2F", "#B4501A", true)
const kugelBlau = kugel("#8CCBFF", "#2F7FD6", "#174F96")

export const themen: Record<Deko, Thema> = {
  zweige: {
    name: dekoNamen.zweige,
    text: "Wimpel und Rauten in den vier Farben der Schulzweige, dazu das Logo der CHS als Anhänger",
    klein: [wimpel("#008C9D"), wimpel("#E74131"), wimpel("#F59D15"), wimpel("#32435D")],
    gross: [raute("#008C9D"), raute("#E74131"), raute("#F59D15"), raute("#3D5273")],
    schmuck: rauten,
    symbol: rauten,
    perlen: ["#008C9D", "#E74131", "#F59D15", "#5E7396"],
    winkel: 3,
    wetter: { art: "schweben", teile: [rauteKlein("#008C9D"), rauteKlein("#E74131"), rauteKlein("#F59D15"), rauteKlein("#5E7396")] },
  },
  halloween: {
    name: dekoNamen.halloween,
    text: "Kürbis-Laternen, Gespenster, Fledermäuse und eine Spinne am Faden",
    klein: [fledermaus(1), kuerbisKlein],
    gross: [kuerbis, gespenst, hexenhut, fledermaus(1.55), bonbon],
    schmuck: spinne,
    symbol: kuerbis,
    perlen: ["#FF8A1F", "#8A4AD6"],
    winkel: 7,
    wetter: { art: "fliegen", teile: [fledermausFlug] },
  },
  winter: {
    name: dekoNamen.winter,
    text: "Lichterkette, Christbaumkugeln, ein Schneemann und leise fallender Schnee",
    klein: [flocke, lampe("#FFC94A", "#FFF0B8"), flocke, lampe("#FF6B6B", "#FFD0D0"), flocke, lampe("#5CCB8A", "#D2F5E0"), flocke, lampe("#6BB6FF", "#D6ECFF")],
    gross: [kugelBlau, stern, faeustling, tanne, kugel("#FF9C9C", "#E5484D", "#A92129"), kristall],
    schmuck: schneemann,
    symbol: kugelBlau,
    perlen: ["#FFC94A", "#FF6B6B", "#5CCB8A", "#6BB6FF"],
    winkel: 5,
    wetter: { art: "fallen", teile: [schneeRund, schneeRund, schneeStern] },
  },
  fruehling: {
    name: dekoNamen.fruehling,
    text: "Kirschblüten, Glockenblumen, eine Biene und ein Schmetterling, dazu wehen Blütenblätter",
    klein: [blatt, bluete("#F7A8C4", "#EE8DB0"), blatt, bluete("#FFFFFF", "#F0B9CC")],
    gross: [kirschbluete("#FBB6CE", "#EE8DB0", "#E8598C"), glockenblume, blattzweig, biene, kirschbluete("#FFFFFF", "#F0B9CC", "#F28FB1")],
    schmuck: schmetterling,
    symbol: kirschbluete("#FBB6CE", "#EE8DB0", "#E8598C"),
    perlen: ["#F7A1BE", "#6CC28A", "#FFD25A"],
    winkel: 6,
    wetter: { art: "wehen", teile: [bluetenblatt("#F9B4CC", "#EE8DB0"), bluetenblatt("#FFDCE8", "#F4A9C4"), bluetenblatt("#F7A1BE", "#E47FA4")] },
  },
  sommer: {
    name: dekoNamen.sommer,
    text: "Wimpelkette, Lampions, Eis und Wassermelone, dazu Seifenblasen und abends Glühwürmchen",
    klein: [wimpel("#FFC23D"), wimpel("#2BB3C0"), wimpel("#FF7A6B"), wimpel("#7BC67E")],
    gross: [lampion("#FFB3A8", "#FF7A6B", "#D9503F", "#FFC23D"), eis, melone, wasserball, lampion("#8FE3EA", "#2BB3C0", "#16828E", "#FF7A6B"), seestern],
    schmuck: sonne,
    symbol: sonne,
    perlen: ["#FFC23D", "#2BB3C0", "#FF7A6B", "#7BC67E"],
    winkel: 3,
    wetter: { art: "steigen", teile: [blase], dunkel: { art: "gluehen", teile: [gluehwurm] } },
  },
  herbst: {
    name: dekoNamen.herbst,
    text: "Ahorn- und Eichenblätter, Eicheln, Kastanien und ein Pilz, dazu fällt buntes Laub",
    klein: [ahorn("#E8762B", "#B4501A", false), ahorn("#C8402F", "#8F2418", false), ahorn("#E2B12A", "#A97A0E", false)],
    gross: [eichel, eichenblatt("#E2B12A", "#A97A0E"), pilz, ahorn("#C8402F", "#8F2418", true), kastanie, eichenblatt("#D9682A", "#9C4212")],
    schmuck: ahornOrange,
    symbol: ahornOrange,
    perlen: ["#E8762B", "#C8402F", "#E2B12A"],
    winkel: 6,
    wetter: { art: "taumeln", teile: [laub("#E8762B", "#B4501A"), laub("#C8402F", "#8F2418"), laub("#E2B12A", "#A97A0E"), laub("#D9892B", "#A35E12")] },
  },
}
// ===== KI ENDE: Bilder der Dekoration (ganze Datei) =====
