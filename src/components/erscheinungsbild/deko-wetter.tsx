"use client"

// ===== KI START: Wetter der Dekoration (ganze Datei) =====
// Was zur Dekoration leise im Hintergrund unterwegs ist: Schnee im Winter, taumelndes Laub im Herbst, wehende
// Blütenblätter im Frühling, Seifenblasen im Sommer (im dunklen Modus Glühwürmchen), Fledermäuse zu Halloween und
// schwebende Rauten bei den CHS-Zweigen.
//
// Die Ebene liegt HINTER allem (z-index -1): Karten, Schrift, Kopfzeile und Menü sind immer davor, zu sehen ist das
// Wetter nur dort, wo der Hintergrund der Seite frei ist. Es nimmt keine Klicks an und wird nicht gedruckt.
//
// Sparsam gebaut, denn es läuft dauernd. Bewegt wird nur, was die Grafikkarte allein kann (`translate`, `transform`,
// `rotate`, `scale`, `opacity`), und mit so wenigen Animationen wie möglich: Zeichnet die Seite ohnehin gerade neu
// (die Glocke läutet, ein Menü klappt auf), rechnet der Browser jede laufende Animation mit. Gemessen kostete der
// erste Entwurf (drei verschachtelte bewegte Elemente je Flocke) rund 15 % eines Prozessorkerns, darum:
//  - Schnee: Die Flocken selbst ruhen. Bewegt werden nur fünf Schichten (fern bis nah), in denen sie liegen. Jede
//    Schicht ist zwei Bildschirme hoch, unten dasselbe Muster wie oben: So fällt sie endlos, ohne Sprung.
//  - Alles andere: je Teil EIN Element mit drei Animationen auf verschiedenen Eigenschaften. Es fällt (`translate`),
//    schaukelt (`transform`) und flattert, wabert oder glimmt (`rotate`, `scale` oder `opacity`).
//  - Hin und Her (Schaukeln, Flattern, Glimmen) läuft als ein langer Durchlauf mit vielen Schwüngen statt als
//    `alternate`: Jeder neue Durchlauf einer CSS-Animation weckt in dieser App den Hauptfaden (siehe SCHWUENGE in
//    deko-bewegung.ts).
//  - Aus demselben Grund fasst auch der Weg durchs Bild mehrere zusammen: Ein Blatt fällt in einem Durchlauf achtmal
//    und springt dazwischen, außerhalb des Bildes, in einem Schritt nach oben zurück (siehe WEGE in deko-bewegung.ts).
// Um jedes Teil sitzt ein ruhendes Element, das der Maus ausweicht (siehe deko-bewegung.ts).
// Kein Zufall beim Zeichnen: Lage, Größe und Takt jedes Teils werden aus seiner Nummer gerechnet. So sieht es bei
// jedem Aufbau gleich aus und springt nie um.

import { useId, type CSSProperties, type Ref } from "react"

import { hinUndHer, SCHWUENGE, vonVorn, WEGE } from "@/components/erscheinungsbild/deko-bewegung"
import { ganzesBild, type Bild, type Thema, type WetterArt } from "@/components/erscheinungsbild/deko-bilder"
import { cn } from "@/lib/utils"

type Werte = {
  anzahl: number
  /** Sekunden für einen Weg über den Bildschirm: [weit weg, ganz nah] */
  dauer: [number, number]
  /** Schaukeln zur Seite in Pixeln */
  weite: [number, number]
  /** Sekunden für einmal Schaukeln */
  takt: [number, number]
  /** Sekunden für die dritte Bewegung (ein Schwung beim Flattern, Wabern oder Flügelschlag, einmal Aufglimmen und Verlöschen) */
  kreis: [number, number]
  groesse: [number, number]
  deckkraft: [number, number]
  /** Wie weit es auf dem Weg zur Seite treibt (Anteil der Bildschirmbreite in Prozent) */
  schub: [number, number]
  /** Neigung beim Schaukeln in Grad */
  neigung: number
}

const werte: Record<WetterArt, Werte> = {
  fallen: { anzahl: 40, dauer: [21, 9.5], weite: [6, 20], takt: [2.6, 5.2], kreis: [0, 0], groesse: [0.55, 1.5], deckkraft: [0.5, 1], schub: [0, 0], neigung: 0 },
  taumeln: { anzahl: 18, dauer: [20, 11], weite: [22, 58], takt: [1.9, 3.4], kreis: [1.5, 2.9], groesse: [1, 1.9], deckkraft: [0.75, 1], schub: [-4, 10], neigung: 34 },
  wehen: { anzahl: 22, dauer: [17, 9], weite: [10, 30], takt: [1.6, 3], kreis: [1.2, 2.4], groesse: [0.9, 1.7], deckkraft: [0.7, 1], schub: [12, 30], neigung: 22 },
  steigen: { anzahl: 14, dauer: [28, 15], weite: [8, 22], takt: [2.4, 4.6], kreis: [1.3, 2.3], groesse: [0.7, 2.2], deckkraft: [0.6, 1], schub: [-6, 6], neigung: 0 },
  fliegen: { anzahl: 6, dauer: [26, 13], weite: [8, 22], takt: [1.1, 2.1], kreis: [0.2, 0.3], groesse: [0.9, 2], deckkraft: [0.35, 0.8], schub: [-6, 6], neigung: 0 },
  schweben: { anzahl: 12, dauer: [42, 26], weite: [10, 26], takt: [3.2, 6], kreis: [5, 9], groesse: [0.8, 1.8], deckkraft: [0.35, 0.7], schub: [-5, 5], neigung: 10 },
  gluehen: { anzahl: 14, dauer: [40, 24], weite: [14, 34], takt: [2.6, 5], kreis: [2.2, 4.4], groesse: [0.7, 1.5], deckkraft: [0.75, 1], schub: [-8, 8], neigung: 0 },
}

/** Die dritte Bewegung je Art (Name der Animation). Schnee hat keine: Er fällt in Schichten (siehe `Schnee`). */
const DRITTE: Record<WetterArt, string | undefined> = {
  fallen: undefined,
  taumeln: "deko-taumeln",
  wehen: "deko-taumeln",
  schweben: "deko-taumeln",
  steigen: "deko-wabern",
  gluehen: "deko-glimmen",
  fliegen: "deko-flattern",
}

/** So viele Schichten hat der Schnee (von fern, klein und langsam bis nah, groß und schnell) */
const SCHICHTEN = 5

/** Ein Flügelschlag der Fledermäuse dauert nur 0,2 bis 0,3 Sekunden: Ein Durchlauf fasst deshalb mehr davon zusammen */
const FLUEGELSCHLAEGE = SCHWUENGE * 2

/** Immer dieselbe Zahl zwischen 0 und 1 für dasselbe Teil (ganzzahlig gerechnet: in jedem Browser gleich) */
function wuerfel(k: number, salz: number) {
  let t = (Math.imul(k + 1, 374761393) + Math.imul(salz, 668265263)) | 0
  t = Math.imul(t ^ (t >>> 13), 1274126177)
  t ^= t >>> 16
  return (t >>> 0) / 4294967296
}

const zwischen = ([a, b]: [number, number], t: number) => a + (b - a) * t
const sauber = (id: string) => id.replace(/[^a-zA-Z0-9_-]/g, "")
/** Gleichmäßig über die Breite verteilt (goldener Schnitt), nicht in Klumpen */
const streuung = (k: number) => (k * 0.618034 + 0.11) % 1

/**
 * Schnee in Schichten: Jede Flocke gehört nach ihrer Größe in eine Schicht. Die Schicht fällt und schaukelt, die
 * Flocken darin ruhen (jede liegt zweimal da, einen Bildschirm tiefer noch einmal: siehe oben).
 */
function Schnee({ teile, id, className }: { teile: Bild[]; id: string; className?: string }) {
  const w = werte.fallen
  const schichten: number[][] = Array.from({ length: SCHICHTEN }, () => [])
  for (let k = 0; k < w.anzahl; k++) schichten[Math.min(SCHICHTEN - 1, Math.floor(wuerfel(k, 1) * SCHICHTEN))].push(k)
  return (
    <div data-art="fallen" className={cn("absolute inset-0", className)}>
      {schichten.map((flocken, s) => {
        const naehe = (s + 0.5) / SCHICHTEN
        const dauer = zwischen(w.dauer, naehe)
        const takt = zwischen(w.takt, wuerfel(s, 3))
        const stil = {
          "--dauer": `${dauer.toFixed(1)}s`,
          "--verzug": `${(-wuerfel(s, 2) * dauer).toFixed(1)}s`,
          "--weite": `${zwischen(w.weite, naehe).toFixed(0)}px`,
          "--neigung": "0deg",
          "--takt": `${takt.toFixed(2)}s`,
          "--takt-verzug": `${(-wuerfel(s, 5) * takt * 2).toFixed(2)}s`,
        } as CSSProperties
        return (
          <div key={s} className="deko-ebene" style={stil}>
            {[0, 1].map((kachel) =>
              flocken.map((k, i) => {
                const bild = teile[k % teile.length]
                const tiefe = wuerfel(k, 1)
                const mass = zwischen(w.groesse, tiefe)
                return (
                  <span
                    key={`${kachel}-${k}`}
                    data-weicht=""
                    // Am Handy nur jede zweite Flocke (in beiden Kacheln dieselben, sonst spränge das Muster)
                    className={cn("deko-flocke", i % 2 === 1 && "deko-zweite")}
                    style={{ left: `${(streuung(k) * 100).toFixed(1)}%`, top: `${(wuerfel(k, 6) * 95 + kachel * 100).toFixed(1)}vh`, opacity: Number(zwischen(w.deckkraft, tiefe).toFixed(2)) }}
                  >
                    <svg
                      viewBox={`0 0 ${bild.b} ${bild.h}`}
                      width={bild.b * mass}
                      height={bild.h * mass}
                      className="deko-kreisel"
                      style={bild.gedreht ? { rotate: `${Math.round(wuerfel(k, 7) * 60)}deg` } : undefined}
                    >
                      {ganzesBild(bild, `${id}s${kachel}x${k}`)}
                    </svg>
                  </span>
                )
              })
            )}
          </div>
        )
      })}
    </div>
  )
}

function Schicht({ art, teile, id, className }: { art: WetterArt; teile: Bild[]; id: string; className?: string }) {
  const w = werte[art]
  return (
    <div data-art={art} className={cn("absolute inset-0", className)}>
      {Array.from({ length: w.anzahl }, (_, k) => {
        const bild = teile[k % teile.length]
        // „Tiefe“: Große Teile sind nah (schneller, kräftiger), kleine weit weg (langsam, blass)
        const tiefe = wuerfel(k, 1)
        const mass = zwischen(w.groesse, tiefe)
        const dauer = zwischen(w.dauer, tiefe)
        const takt = zwischen(w.takt, wuerfel(k, 3))
        const quer = art === "fliegen"
        const anteil = streuung(k)
        // Was zur Seite treibt, beginnt weiter links. Fledermäuse fliegen quer: Bei ihnen ist die Höhe verteilt.
        const platz = { left: quer ? 0 : `${(art === "wehen" ? anteil * 125 - 28 : anteil * 100).toFixed(1)}%`, top: quer ? `${(8 + anteil * 70).toFixed(1)}%` : 0 }
        const stil = {
          "--dauer": `${dauer.toFixed(1)}s`,
          "--verzug": `${(-wuerfel(k, 2) * dauer).toFixed(1)}s`,
          "--schub": `${zwischen(w.schub, wuerfel(k, 6)).toFixed(1)}vw`,
          "--weite": `${zwischen(w.weite, wuerfel(k, 4)).toFixed(0)}px`,
          "--neigung": `${w.neigung}deg`,
          "--takt": `${takt.toFixed(2)}s`,
          "--takt-verzug": `${(-wuerfel(k, 5) * takt * 2).toFixed(2)}s`,
          "--kreis": `${zwischen(w.kreis, wuerfel(k, 7)).toFixed(2)}s`,
          "--dritte": DRITTE[art],
        } as CSSProperties
        return (
          <span key={k} data-weicht="" className={cn("deko-weicht", k % 2 === 1 && "deko-zweite")} style={{ ...platz, opacity: Number(zwischen(w.deckkraft, tiefe).toFixed(2)) }}>
            <span className={cn("deko-teil", quer && k % 2 === 1 && "deko-rueckwaerts")} style={stil}>
              <svg viewBox={`0 0 ${bild.b} ${bild.h}`} width={bild.b * mass} height={bild.h * mass} className="deko-kreisel">
                {ganzesBild(bild, `${id}${art}${k}`)}
              </svg>
            </span>
          </span>
        )
      })}
    </div>
  )
}

function Lage({ art, teile, id, className }: { art: WetterArt; teile: Bild[]; id: string; className?: string }) {
  return art === "fallen" ? <Schnee teile={teile} id={id} className={className} /> : <Schicht art={art} teile={teile} id={id} className={className} />
}

/** Die Ebene hinter der App. `ref` braucht die Girlande, damit die Teile der Maus ausweichen können. */
export function Wetter({ thema, ref }: { thema: Thema; ref?: Ref<HTMLDivElement> }) {
  const id = sauber(useId())
  const { art, teile, dunkel } = thema.wetter
  return (
    <div ref={ref} aria-hidden="true" className="deko deko-wetter nicht-drucken">
      <Lage art={art} teile={teile} id={`${id}h`} className={dunkel ? "dark:hidden" : undefined} />
      {dunkel ? <Lage art={dunkel.art} teile={dunkel.teile} id={`${id}d`} className="hidden dark:block" /> : null}
    </div>
  )
}

/** Regeln für die Ebene (kommen mit in das kleine Stylesheet der Girlande) */
export const WETTER_STIL = `
.deko-wetter{position:fixed;inset:0;z-index:-1;overflow:hidden;pointer-events:none;contain:strict}
[data-app-huelle] [data-slot="sidebar-inset"]{background-color:transparent}
${vonVorn("deko-fallen", "translate:0 -12vh", "translate:var(--schub) 112vh")}
${vonVorn("deko-steigen", "translate:0 112vh", "translate:var(--schub) -14vh")}
${vonVorn("deko-fliegen", "translate:-14vw 0", "translate:114vw var(--schub)")}
${vonVorn("deko-schneien", "translate:0 -100vh", "translate:0 0")}
${hinUndHer("deko-schaukeln", "transform:translateX(calc(var(--weite) * -1)) rotate(calc(var(--neigung) * -1))", "transform:translateX(var(--weite)) rotate(var(--neigung))")}
${hinUndHer("deko-huepfen", "transform:translateY(calc(var(--weite) * -1))", "transform:translateY(var(--weite))")}
${hinUndHer("deko-taumeln", "rotate:1 .4 0 -62deg", "rotate:1 .4 0 62deg")}
${hinUndHer("deko-wabern", "scale:1 1", "scale:1.07 .93")}
${hinUndHer("deko-flattern", "scale:1 1", "scale:1 .5", FLUEGELSCHLAEGE)}
${hinUndHer("deko-glimmen", "opacity:.2", "opacity:1")}
.deko-weicht,.deko-flocke{position:absolute;transition:translate .9s var(--feder-weich)}
.deko-flocke{will-change:transform}
.deko-ebene{position:absolute;top:0;left:0;width:100%;height:0;will-change:transform;animation:deko-schneien calc(var(--dauer) * ${WEGE}) linear var(--verzug) infinite,deko-schaukeln calc(var(--takt) * ${SCHWUENGE}) ease-in-out var(--takt-verzug) infinite}
.deko-teil{display:block;will-change:transform;animation-name:deko-fallen,deko-schaukeln,var(--dritte,none);animation-duration:calc(var(--dauer) * ${WEGE}),calc(var(--takt) * ${SCHWUENGE}),calc(var(--kreis) * ${SCHWUENGE});animation-timing-function:linear,ease-in-out,ease-in-out;animation-delay:var(--verzug),var(--takt-verzug),var(--takt-verzug);animation-iteration-count:infinite}
.deko-kreisel{display:block;overflow:visible}
[data-art="steigen"] .deko-teil,[data-art="gluehen"] .deko-teil{animation-name:deko-steigen,deko-schaukeln,var(--dritte,none)}
[data-art="gluehen"] .deko-teil{animation-duration:calc(var(--dauer) * ${WEGE}),calc(var(--takt) * ${SCHWUENGE}),calc(var(--kreis) * ${SCHWUENGE / 2})}
[data-art="fliegen"] .deko-teil{transform-origin:50% 20%;animation-name:deko-fliegen,deko-huepfen,var(--dritte,none);animation-duration:calc(var(--dauer) * ${WEGE}),calc(var(--takt) * ${SCHWUENGE}),calc(var(--kreis) * ${FLUEGELSCHLAEGE})}
[data-art="fliegen"] .deko-rueckwaerts{animation-direction:reverse,normal,normal}
@media (max-width:767px){.deko-zweite{display:none}}
`
// ===== KI ENDE: Wetter der Dekoration (ganze Datei) =====
