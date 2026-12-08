// ===== KI START: Saison-Girlande (ganze Datei) =====
// Dekoration der Schule (CHS-Zweige, Halloween, Winter, Frühling, Sommer, Herbst): eine Girlande wie im Klassenzimmer, oben an der
// Kopfzeile. Sie hängt nur im schmalen freien Streifen über den Knöpfen der Kopfzeile (am Computer 15 px) und verdeckt
// deshalb nie Inhalt. Am Computer baumelt zusätzlich ein Anhänger im freien Rand rechts. Am Handy ist über den Knöpfen
// kaum Platz: Dort hängt eine kurze Girlande in der Ecke, mit zwei größeren Teilen über dem Titel (dort ist es frei).
// Reines SVG und CSS, nichts zum Anklicken. Jedes Teil schwingt leicht wie ein Pendel (nur transform, läuft auf der
// Grafikkarte). Bei „Weniger Bewegung“ hängt alles still.

import type { CSSProperties, ReactNode } from "react"

import { dekoNamen, type DekoArt } from "@/lib/design-vorlagen"
import { cn } from "@/lib/utils"

type Teil =
  | "fledermaus"
  | "kuerbis"
  | "flocke"
  | "lampe-gelb"
  | "lampe-rot"
  | "lampe-gruen"
  | "lampe-blau"
  | "bluete-rosa"
  | "bluete-weiss"
  | "blatt"
  | "wimpel-gelb"
  | "wimpel-tuerkis"
  | "wimpel-koralle"
  | "wimpel-gruen"
  | "wimpel-mode"
  | "wimpel-wirtschaft"
  | "wimpel-medien"
  | "wimpel-kunst"
  | "ahorn-orange"
  | "ahorn-rot"
  | "ahorn-gelb"

type Anhaenger = "spinne" | "flocke" | "bluete" | "sonne" | "eichel" | "rauten"

export const dekoInfo: Record<Exclude<DekoArt, "keine">, { name: string; text: string; teile: Teil[]; anhaenger: Anhaenger; winkel: number }> = {
  zweige: { name: dekoNamen.zweige, text: "Wimpel in den vier Farben der Schulzweige und die Rauten aus dem Logo der CHS", teile: ["wimpel-wirtschaft", "wimpel-medien", "wimpel-kunst", "wimpel-mode"], anhaenger: "rauten", winkel: 3 },
  halloween: { name: dekoNamen.halloween, text: "Fledermäuse, Kürbisse und eine Spinne", teile: ["fledermaus", "kuerbis"], anhaenger: "spinne", winkel: 7 },
  winter: { name: dekoNamen.winter, text: "Schneeflocken und eine Lichterkette", teile: ["flocke", "lampe-gelb", "flocke", "lampe-rot", "flocke", "lampe-gruen", "flocke", "lampe-blau"], anhaenger: "flocke", winkel: 5 },
  fruehling: { name: dekoNamen.fruehling, text: "Blüten und frische Blätter", teile: ["blatt", "bluete-rosa", "blatt", "bluete-weiss"], anhaenger: "bluete", winkel: 6 },
  sommer: { name: dekoNamen.sommer, text: "Bunte Wimpelkette und eine Sonne", teile: ["wimpel-gelb", "wimpel-tuerkis", "wimpel-koralle", "wimpel-gruen"], anhaenger: "sonne", winkel: 3 },
  herbst: { name: dekoNamen.herbst, text: "Ahornblätter und eine Eichel", teile: ["ahorn-orange", "ahorn-rot", "ahorn-gelb"], anhaenger: "eichel", winkel: 6 },
}

// Farben, die im Hellen und Dunkeln verschieden sein müssen, kommen aus Variablen (Silhouetten, Faden, Flocken)
const silhouette: CSSProperties = { fill: "var(--deko-silhouette)" }
const faden: CSSProperties = { stroke: "var(--deko-faden)" }
const flockeFarbe: CSSProperties = { stroke: "var(--deko-flocke)" }

/** Ein Teil der Girlande: Breite und Höhe in Pixeln (am Computer), Faden oben in der Mitte */
const teile: Record<Teil, { b: number; h: number; box: string; inhalt: ReactNode }> = {
  fledermaus: {
    b: 15,
    h: 10.5,
    box: "0 -2 20 14",
    inhalt: (
      <>
        <line x1="10" y1="-2" x2="10" y2="1.4" strokeWidth="0.9" style={faden} />
        <path
          d="M8.9 0.7 9.5 2 10.5 2 11.1 0.7 11.5 2.6C12.4 2.4 13 2.2 13.6 1.8 15.6 2.8 17.6 2.4 19.4 1.2 18.6 2.8 18.4 4.2 18.6 5.8 17.6 5 16.6 5 15.8 5.8 15.2 5.2 14 5.4 13.6 6.8 13 6.2 12.2 6.2 11.6 6.6 11.2 8 10.6 9.4 10 10.6 9.4 9.4 8.8 8 8.4 6.6 7.8 6.2 7 6.2 6.4 6.8 6 5.4 4.8 5.2 4.2 5.8 3.4 5 2.4 5 1.4 5.8 1.6 4.2 1.4 2.8 0.6 1.2 2.4 2.4 4.4 2.8 6.4 1.8 7 2.2 7.6 2.4 8.5 2.6Z"
          style={silhouette}
        />
        <circle cx="9.3" cy="3.5" r="0.55" fill="#FFB347" />
        <circle cx="10.7" cy="3.5" r="0.55" fill="#FFB347" />
      </>
    ),
  },
  kuerbis: {
    b: 11,
    h: 11.5,
    box: "0 -2 14 14.6",
    inhalt: (
      <>
        <line x1="7" y1="-2" x2="7" y2="0.6" strokeWidth="0.9" style={faden} />
        <path d="M6.3 1.8C6.4 0.9 6.9 0.3 7.7 0L8.2 0.6C7.7 0.9 7.5 1.4 7.6 2Z" fill="#4E7A33" />
        <ellipse cx="4.5" cy="7.1" rx="3.5" ry="4.3" fill="#E8701A" />
        <ellipse cx="9.5" cy="7.1" rx="3.5" ry="4.3" fill="#E8701A" />
        <ellipse cx="7" cy="7" rx="3.1" ry="4.8" fill="#FF8A2B" />
        <path d="M4.2 5.6 5.6 5.6 4.9 4.4ZM8.4 5.6 9.8 5.6 9.1 4.4ZM4.2 7.8 5 8.6 5.9 8 7 8.8 8.1 8 9 8.6 9.8 7.8 9.2 9.6 4.8 9.6Z" fill="#5A2D0C" />
      </>
    ),
  },
  flocke: {
    b: 11,
    h: 11.5,
    box: "0 -2 14 14.6",
    inhalt: (
      <>
        <line x1="7" y1="-2" x2="7" y2="1.2" strokeWidth="0.9" style={faden} />
        <g strokeWidth="1.15" strokeLinecap="round" style={flockeFarbe}>
          <path d="M7 1.4V12.2M2.3 4.1 11.7 9.5M2.3 9.5 11.7 4.1" />
          <path d="M5.6 2.4 7 3.6 8.4 2.4M5.6 11.2 7 10 8.4 11.2M2.7 5.9 4.4 5.6 3.7 4M11.3 7.7 9.6 8 10.3 9.6M2.7 7.7 4.4 8 3.7 9.6M11.3 5.9 9.6 5.6 10.3 4" fill="none" />
        </g>
      </>
    ),
  },
  "lampe-gelb": lampe("#FFC94A"),
  "lampe-rot": lampe("#FF6B6B"),
  "lampe-gruen": lampe("#5CCB8A"),
  "lampe-blau": lampe("#6BB6FF"),
  "bluete-rosa": bluete("#F7A8C4", "#EE8DB0"),
  "bluete-weiss": bluete("#FFFFFF", "#F0B9CC"),
  blatt: {
    b: 8,
    h: 11.5,
    box: "0 -2 10 14.6",
    inhalt: (
      <>
        <line x1="5" y1="-2" x2="5" y2="0.8" strokeWidth="0.9" style={faden} />
        <path d="M5 0.8C8.6 2.8 8.8 8.6 5 12 1.2 8.6 1.4 2.8 5 0.8Z" fill="#6CC28A" />
        <path d="M5 2.2V10.6" stroke="#3F8F5C" strokeWidth="0.7" strokeLinecap="round" />
      </>
    ),
  },
  "wimpel-gelb": wimpel("#FFC23D"),
  "wimpel-tuerkis": wimpel("#2BB3C0"),
  "wimpel-koralle": wimpel("#FF7A6B"),
  "wimpel-gruen": wimpel("#7BC67E"),
  // Die vier Schulzweige der CHS (genau die Farben von chs-villach.at)
  "wimpel-mode": wimpel("#32435D"),
  "wimpel-wirtschaft": wimpel("#008C9D"),
  "wimpel-medien": wimpel("#E74131"),
  "wimpel-kunst": wimpel("#F59D15"),
  "ahorn-orange": ahorn("#E8762B"),
  "ahorn-rot": ahorn("#C8402F"),
  "ahorn-gelb": ahorn("#E2B12A"),
}

function lampe(farbe: string) {
  return {
    b: 7.5,
    h: 11.5,
    box: "0 -2 10 15.4",
    inhalt: (
      <>
        <line x1="5" y1="-2" x2="5" y2="0.4" strokeWidth="0.9" style={faden} />
        {/* Nur das Glas funkelt (Deckkraft), der Sockel bleibt. Der weiche Schein dahinter leuchtet mit. */}
        <g className="deko-funkeln">
          <circle cx="5" cy="6.8" r="5" fill={farbe} opacity="0.28" />
          <path d="M5 2.4C7.7 2.4 8.3 6.3 7.1 9 6.5 10.3 5.7 11 5 11 4.3 11 3.5 10.3 2.9 9 1.7 6.3 2.3 2.4 5 2.4Z" fill={farbe} />
          <ellipse cx="4.1" cy="5.4" rx="0.8" ry="1.5" fill="#FFFFFF" opacity="0.6" />
        </g>
        <rect x="3.6" y="0.2" width="2.8" height="2.4" rx="0.6" fill="#5B6270" />
      </>
    ),
  }
}

function bluete(farbe: string, rand: string) {
  const blaetter = [0, 1, 2, 3, 4].map((k) => {
    const w = ((-90 + k * 72) * Math.PI) / 180
    return <circle key={k} cx={(7 + 2.7 * Math.cos(w)).toFixed(2)} cy={(6.6 + 2.7 * Math.sin(w)).toFixed(2)} r="2.4" fill={farbe} stroke={rand} strokeWidth="0.5" />
  })
  return {
    b: 11,
    h: 11.5,
    box: "0 -2 14 14.6",
    inhalt: (
      <>
        <line x1="7" y1="-2" x2="7" y2="1.6" strokeWidth="0.9" style={faden} />
        {blaetter}
        <circle cx="7" cy="6.6" r="1.7" fill="#FFD25A" />
      </>
    ),
  }
}

function wimpel(farbe: string) {
  return {
    b: 11,
    h: 10.5,
    box: "0 0 12 11.5",
    inhalt: (
      <>
        <path d="M0.6 0.4H11.4L6 11Z" fill={farbe} />
        <path d="M0.6 0.4H11.4L10.6 2H1.4Z" fill="#FFFFFF" opacity="0.35" />
      </>
    ),
  }
}

function ahorn(farbe: string) {
  return {
    b: 11,
    h: 11.5,
    box: "0 -2 14 14.6",
    inhalt: (
      <>
        <line x1="7" y1="-2" x2="7" y2="1" strokeWidth="0.9" style={faden} />
        <path d="M7 1 8 3.4 10.2 2.6 9.6 5 12.6 5.2 10.6 7.2 11.6 8.6 8.4 8.4 7.6 10.2 7.3 12.6H6.7L6.4 10.2 5.6 8.4 2.4 8.6 3.4 7.2 1.4 5.2 4.4 5 3.8 2.6 6 3.4Z" fill={farbe} />
      </>
    ),
  }
}

const anhaenger: Record<Anhaenger, { b: number; box: string; drehen?: boolean; inhalt: ReactNode }> = {
  // Die vier Rauten aus dem Logo der CHS: oben Kunst und Medien, unten Mode und Wirtschaft
  rauten: {
    b: 22,
    box: "0 0 22 22",
    inhalt: (
      <>
        <rect x="3.2" y="2.2" width="6" height="6" fill="#F59D15" transform="rotate(45 6.2 5.2)" />
        <rect x="12.8" y="2.2" width="6" height="6" fill="#E74131" transform="rotate(45 15.8 5.2)" />
        <rect x="3.2" y="11.8" width="6" height="6" fill="#32435D" transform="rotate(45 6.2 14.8)" />
        <rect x="12.8" y="11.8" width="6" height="6" fill="#008C9D" transform="rotate(45 15.8 14.8)" />
      </>
    ),
  },
  spinne: {
    b: 20,
    box: "0 0 20 20",
    inhalt: (
      <>
        <g fill="none" strokeWidth="1.1" strokeLinecap="round" style={{ stroke: "var(--deko-silhouette)" }}>
          <path d="M8.2 9.2Q4.6 5.8 2.4 8.2M8 10.4Q3.8 9.8 1.8 12.2M8 11.6Q4 12.8 2.8 15.8M8.6 12.8Q5.6 15.6 5.2 18.6" />
          <path d="M11.8 9.2Q15.4 5.8 17.6 8.2M12 10.4Q16.2 9.8 18.2 12.2M12 11.6Q16 12.8 17.2 15.8M11.4 12.8Q14.4 15.6 14.8 18.6" />
        </g>
        <circle cx="10" cy="12.4" r="3.5" style={silhouette} />
        <circle cx="10" cy="8.2" r="2.3" style={silhouette} />
        <circle cx="9.2" cy="7.9" r="0.6" fill="#FFB347" />
        <circle cx="10.8" cy="7.9" r="0.6" fill="#FFB347" />
      </>
    ),
  },
  flocke: {
    b: 20,
    box: "0 0 20 20",
    drehen: true,
    inhalt: (
      <g strokeWidth="1.4" strokeLinecap="round" fill="none" style={flockeFarbe}>
        <path d="M10 1.5V18.5M2.6 5.75 17.4 14.25M2.6 14.25 17.4 5.75" />
        <path d="M7.8 3 10 5 12.2 3M7.8 17 10 15 12.2 17M3.3 8.4 6 8 4.8 5.4M16.7 11.6 14 12 15.2 14.6M3.3 11.6 6 12 4.8 14.6M16.7 8.4 14 8 15.2 5.4" />
      </g>
    ),
  },
  bluete: {
    b: 20,
    box: "0 0 14 14",
    drehen: true,
    inhalt: bluete("#F7A8C4", "#EE8DB0").inhalt,
  },
  sonne: {
    b: 22,
    box: "0 0 22 22",
    drehen: true,
    inhalt: (
      <>
        <g stroke="#F6A623" strokeWidth="1.6" strokeLinecap="round">
          {[0, 1, 2, 3, 4, 5, 6, 7].map((k) => {
            const w = (k * Math.PI) / 4
            return <line key={k} x1={(11 + 6.6 * Math.cos(w)).toFixed(2)} y1={(11 + 6.6 * Math.sin(w)).toFixed(2)} x2={(11 + 9.4 * Math.cos(w)).toFixed(2)} y2={(11 + 9.4 * Math.sin(w)).toFixed(2)} />
          })}
        </g>
        <circle cx="11" cy="11" r="5.4" fill="#FFC23D" />
        <path d="M8.6 12.2Q11 14.4 13.4 12.2" stroke="#B86A00" strokeWidth="0.9" fill="none" strokeLinecap="round" />
        <circle cx="9.2" cy="10" r="0.7" fill="#B86A00" />
        <circle cx="12.8" cy="10" r="0.7" fill="#B86A00" />
      </>
    ),
  },
  eichel: {
    b: 15,
    box: "0 0 14 17",
    inhalt: (
      <>
        <path d="M7 0.4V2.6" stroke="#6B4423" strokeWidth="1.2" strokeLinecap="round" />
        <path d="M3.4 7.2C3.4 11.6 5.6 14.8 7 15.6 8.4 14.8 10.6 11.6 10.6 7.2Z" fill="#C98A4A" />
        <path d="M5.2 8.6C5.4 11 6.2 12.8 7 13.6" stroke="#E7B27A" strokeWidth="0.8" fill="none" strokeLinecap="round" />
        <path d="M2.2 7.4C2.2 4 4.4 2.4 7 2.4 9.6 2.4 11.8 4 11.8 7.4Z" fill="#7A4E2A" />
        <path d="M3.6 5.2 10.4 5.2M3 6.6 11 6.6" stroke="#5E3A1E" strokeWidth="0.6" />
      </>
    ),
  },
}

const PERIODE = 64 // Abstand der Aufhängungen in Pixeln
const ANZAHL = 40 // reicht für 2560 px Breite

/** Faden: viele Bögen nebeneinander, tiefster Punkt bei 3 px (einmal gerechnet, immer gleich: kein Zufall beim Zeichnen) */
const fadenPfad = `M0 0.5${Array.from({ length: ANZAHL }, (_, k) => ` Q${k * PERIODE + PERIODE / 2} 5.5 ${(k + 1) * PERIODE} 0.5`).join("")}`

/** Teile etwas kleiner als gezeichnet: So bleibt auch beim Schwingen ein Spalt zu den Knöpfen der Kopfzeile (ab 15,7 px) */
const MASS = 0.88

/** Ein Teil an Position k, mit eigenem Takt (Dauer und Verzögerung aus k gerechnet, damit nichts im Gleichschritt schwingt) */
function TeilBild({ art, k, winkel }: { art: Teil; k: number; winkel: number }) {
  const t = teile[art]
  const b = t.b * MASS
  const h = t.h * MASS
  const dauer = 3.2 + (k % 3) * 0.35
  return (
    <span
      className="deko-teil absolute top-[3px]"
      style={
        {
          left: PERIODE / 2 + k * PERIODE - b / 2,
          width: b,
          height: h,
          "--deko-winkel": `${winkel}deg`,
          animationDuration: `${dauer}s`,
          animationDelay: `${-((k * 0.53) % dauer).toFixed(2)}s`,
        } as CSSProperties
      }
    >
      <svg viewBox={t.box} width={b} height={h} className="block overflow-visible">
        {t.inhalt}
      </svg>
    </span>
  )
}

// Bewegung und Farben (hell/dunkel) als kleines Stylesheet: Es gibt sie nur, solange eine Dekoration aktiv ist
const STIL = `
:root:not(.dark) .deko{--deko-silhouette:#2A1B3D;--deko-faden:rgb(27 31 59 / 0.38);--deko-flocke:#5E9BD3}
:root.dark .deko{--deko-silhouette:#C9B6EC;--deko-faden:rgb(243 241 255 / 0.42);--deko-flocke:#CFE6FF}
@keyframes deko-schwingen{from{transform:rotate(var(--deko-winkel))}to{transform:rotate(calc(var(--deko-winkel) * -1))}}
@keyframes deko-wippen{from{transform:translateY(0) rotate(-4deg)}to{transform:translateY(6px) rotate(4deg)}}
@keyframes deko-drehen{to{transform:rotate(360deg)}}
@keyframes deko-funkeln{0%,100%{opacity:.72}50%{opacity:1}}
.deko-teil{transform-origin:50% 0;animation-name:deko-schwingen;animation-timing-function:ease-in-out;animation-iteration-count:infinite;animation-direction:alternate}
.deko-funkeln{animation:deko-funkeln 2.6s ease-in-out infinite}
.deko-teil:nth-child(2n) .deko-funkeln{animation-delay:-1.3s}
.deko-anhaenger{transform-origin:50% 0;animation:deko-wippen 4.4s ease-in-out infinite alternate}
.deko-drehen{animation:deko-drehen 26s linear infinite}
@media (max-width:1279px){.deko-teil:nth-child(n+23){display:none}}
/* Handy: nur die Teile 2 und 3 (über dem Titel, links davon liegt der Menü-Knopf), dafür fast doppelt so groß.
   Sie enden bei knapp 15 px, die Schrift des Titels beginnt erst bei 20 px. */
@media (max-width:767px){.deko-teil{display:none}.deko-teil:nth-child(3),.deko-teil:nth-child(4){display:block;scale:1.9}}
@media (prefers-reduced-motion:reduce){.deko-teil,.deko-anhaenger,.deko-funkeln,.deko-drehen{animation:none}}
`

/**
 * Die Girlande der ganzen App: fest oben über der Kopfzeile, neben der Seitenleiste (folgt ihr beim Ein- und Ausklappen).
 * Muss im DOM nach der Seitenleiste stehen (Geschwister), damit „peer-data-[state=collapsed]“ greift.
 */
export function Girlande({ art }: { art: Exclude<DekoArt, "keine"> }) {
  const info = dekoInfo[art]
  const a = anhaenger[info.anhaenger]
  return (
    <>
      <style>{STIL}</style>
      <div
        aria-hidden="true"
        className="deko nicht-drucken pointer-events-none fixed top-0 right-0 left-0 z-[31] h-4 overflow-hidden transition-[left] duration-200 ease-linear max-md:right-auto max-md:w-32 md:left-(--sidebar-width) md:peer-data-[state=collapsed]:left-(--sidebar-width-icon)"
      >
        {/* Am Handy kleiner und nur drei Bögen lang (endet an einer Aufhängung): eine kurze Girlande in der Ecke */}
        <div className="relative h-4 w-[2560px] origin-top-left max-md:scale-[0.66]">
          <svg width={PERIODE * ANZAHL} height="8" className="absolute top-0 left-0 block" aria-hidden="true">
            <path d={fadenPfad} fill="none" strokeWidth="1.2" strokeLinecap="round" style={faden} />
            {Array.from({ length: ANZAHL + 1 }, (_, k) => (
              <circle key={k} cx={k * PERIODE} cy="0.9" r="1.4" style={{ fill: "var(--deko-faden)" }} />
            ))}
          </svg>
          {Array.from({ length: ANZAHL }, (_, k) => (
            <TeilBild key={k} art={info.teile[k % info.teile.length]} k={k} winkel={info.winkel} />
          ))}
        </div>
      </div>
      {/* Anhänger im freien Rand rechts neben dem Konto-Knopf (nur am Computer, dort ist der Rand 40 px breit) */}
      <div aria-hidden="true" className="deko nicht-drucken pointer-events-none fixed top-0 right-[10px] z-[31] hidden md:block" style={{ width: a.b }}>
        <div className="deko-anhaenger flex flex-col items-center">
          <span className="block h-7 w-px" style={{ background: "var(--deko-faden)" }} />
          <svg viewBox={a.box} width={a.b} height={a.b} className={cn("-mt-0.5 block overflow-visible", a.drehen && "deko-drehen")}>
            {a.inhalt}
          </svg>
        </div>
      </div>
    </>
  )
}

/** Kleine, ruhige Girlande für Vorschauen (ohne Anhänger, ohne Bewegung). `dunkel` wählt die Farben der dunklen Fassung. */
export function MiniGirlande({ art, dunkel, className }: { art: Exclude<DekoArt, "keine">; dunkel: boolean; className?: string }) {
  const info = dekoInfo[art]
  const farben = (dunkel ? { "--deko-silhouette": "#C9B6EC", "--deko-faden": "rgb(243 241 255 / 0.42)", "--deko-flocke": "#CFE6FF" } : { "--deko-silhouette": "#2A1B3D", "--deko-faden": "rgb(27 31 59 / 0.38)", "--deko-flocke": "#5E9BD3" }) as CSSProperties
  return (
    <div aria-hidden="true" className={cn("pointer-events-none absolute inset-x-0 top-0 h-4 overflow-hidden", className)} style={farben}>
      <div className="relative h-4 w-[640px] origin-top-left scale-[0.62]">
        <svg width={PERIODE * 10} height="8" className="absolute top-0 left-0 block">
          <path d={fadenPfad} fill="none" strokeWidth="1.3" strokeLinecap="round" style={faden} />
        </svg>
        {Array.from({ length: 10 }, (_, k) => {
          const t = teile[info.teile[k % info.teile.length]]
          return (
            <span key={k} className="absolute top-[3px]" style={{ left: PERIODE / 2 + k * PERIODE - t.b / 2, width: t.b, height: t.h }}>
              <svg viewBox={t.box} width={t.b} height={t.h} className="block overflow-visible">
                {t.inhalt}
              </svg>
            </span>
          )
        })}
      </div>
    </div>
  )
}

/** Symbol einer Dekoration für die Auswahl (ein typisches Teil, groß; Farben folgen dem Modus der App) */
export function DekoSymbol({ art, className }: { art: Exclude<DekoArt, "keine">; className?: string }) {
  const symbol: Record<Exclude<DekoArt, "keine">, Teil> = { zweige: "wimpel-medien", halloween: "fledermaus", winter: "flocke", fruehling: "bluete-rosa", sommer: "wimpel-tuerkis", herbst: "ahorn-orange" }
  const t = teile[symbol[art]]
  return (
    <svg
      viewBox={t.box}
      aria-hidden="true"
      className={cn("overflow-visible [--deko-faden:transparent] [--deko-flocke:#5E9BD3] [--deko-silhouette:#2A1B3D] dark:[--deko-flocke:#CFE6FF] dark:[--deko-silhouette:#C9B6EC]", className)}
    >
      {t.inhalt}
    </svg>
  )
}
// ===== KI ENDE: Saison-Girlande (ganze Datei) =====
