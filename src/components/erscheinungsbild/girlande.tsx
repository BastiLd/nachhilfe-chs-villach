"use client"

// ===== KI START: Saison-Dekoration (ganze Datei) =====
// Dekoration der Schule (CHS-Zweige, Halloween, Winter, Frühling, Sommer, Herbst): eine Girlande wie im Klassenzimmer,
// oben an der Kopfzeile, und dazu passend leises Wetter im Hintergrund (deko-wetter.tsx).
//
// Die Girlande verdeckt nie etwas: Sie misst die Kopfzeile aus. Über Knöpfen und Schrift hängen nur kleine Teile
// im schmalen freien Streifen (oder, wo auch dafür kein Platz ist, eine Perle auf der Schnur). Wo die Kopfzeile frei
// ist, hängen große gezeichnete Anhänger an längeren Fäden. Am Computer baumelt zusätzlich ein Schmuckstück im
// freien Rand rechts (Schneemann, Sonne, Spinne …), am Handy ist es der erste große Anhänger.
// Ändert sich die Kopfzeile (anderer Name, andere Schrift, schmaleres Fenster, Menü eingeklappt), wird neu gemessen.
//
// Alles schwingt: im Ruhezustand leise per CSS, und wenn die Maus vorbeifährt oder ein Windstoß durch die Girlande
// läuft, als echtes Pendel (deko-bewegung.ts).
// Nichts davon nimmt Klicks an. Bei „Weniger Bewegung“ hängt alles still, und das Wetter fehlt ganz.
// Die Zeichnungen stehen in deko-bilder.tsx.

import { useEffect, useId, useRef, useState, type CSSProperties } from "react"

import { hinUndHer, mehrmals, SCHWUENGE, starteDekoBewegung, type DekoBewegung } from "@/components/erscheinungsbild/deko-bewegung"
import { ganzesBild, themen, type Bild, type BildLage, type Deko, type Thema } from "@/components/erscheinungsbild/deko-bilder"
import { Wetter, WETTER_STIL } from "@/components/erscheinungsbild/deko-wetter"
import { useWenigerBewegung } from "@/hooks/use-weniger-bewegung"
import { usePfad } from "@/hooks/use-pfad"
import { cn } from "@/lib/utils"

/** Name und ein Satz je Dekoration (für die Auswahl in den Einstellungen) */
export const dekoInfo = Object.fromEntries(Object.entries(themen).map(([art, t]) => [art, { name: t.name, text: t.text }])) as Record<Deko, { name: string; text: string }>

// Farben, die im Hellen und Dunkeln verschieden sein müssen (Silhouetten, Faden, Flocken, Ränder weißer Teile)
const FARBEN_HELL = {
  "--deko-silhouette": "#2A1B3D",
  "--deko-faden": "rgb(27 31 59 / 0.4)",
  "--deko-flocke": "#5E9BD3",
  "--deko-rand": "#B5C9E0",
  "--deko-rand-geist": "#B9A6DC",
  "--deko-gesicht": "#5A2D0C",
  "--deko-schnee": "#9FC1E6",
  "--deko-blase": "rgb(120 190 230 / 0.12)",
  "--deko-blase-rand": "rgb(60 140 190 / 0.5)",
  "--deko-blase-glanz": "#FFFFFF",
  "--deko-glanz": "rgb(255 184 77 / 0.75)",
} as CSSProperties
const FARBEN_DUNKEL = {
  "--deko-silhouette": "#C9B6EC",
  "--deko-faden": "rgb(243 241 255 / 0.45)",
  "--deko-flocke": "#CFE6FF",
  "--deko-rand": "transparent",
  "--deko-rand-geist": "transparent",
  "--deko-gesicht": "#FFE27A",
  // Gedämpft: Der Schnee soll hinter weißer Schrift als Hintergrund lesbar bleiben, nicht wie Punkte auf Buchstaben
  "--deko-schnee": "#A9C3E6",
  "--deko-blase": "rgb(190 230 255 / 0.08)",
  "--deko-blase-rand": "rgb(200 235 255 / 0.55)",
  "--deko-blase-glanz": "#FFFFFF",
  "--deko-glanz": "rgb(255 226 150 / 0.8)",
} as CSSProperties
const alsCss = (farben: CSSProperties) =>
  Object.entries(farben)
    .map(([k, w]) => `${k}:${w}`)
    .join(";")

/** Dauer einer endlosen Animation, deren einzelner Schwung `sekunden` dauert (ein Durchlauf fasst viele zusammen: siehe SCHWUENGE) */
const lang = (sekunden: number) => `${Number((sekunden * SCHWUENGE).toFixed(3))}s`

// Bewegung und Farben als kleines Stylesheet: Es gibt sie nur, solange eine Dekoration aktiv ist
const STIL = `
:root:not(.dark) .deko{${alsCss(FARBEN_HELL)}}
:root.dark .deko{${alsCss(FARBEN_DUNKEL)}}
${hinUndHer("deko-wiegen", "transform:rotate(var(--deko-winkel))", "transform:rotate(calc(var(--deko-winkel) * -1))")}
@keyframes deko-herein{from{opacity:0;translate:0 -18px}to{opacity:1;translate:0 0}}
@keyframes deko-schnur{from{opacity:0}to{opacity:1}}
${hinUndHer("deko-funkeln", "opacity:.72", "opacity:1")}
@keyframes deko-drehen{to{transform:rotate(360deg)}}
${mehrmals("deko-kerze", [[0, "opacity:1"], [0.38, "opacity:.8"], [0.52, "opacity:.96"], [0.71, "opacity:.76"]], 8)}
${hinUndHer("deko-fluegel", "transform:scaleX(1)", "transform:scaleX(.4)")}
${hinUndHer("deko-summen", "transform:rotate(-6deg) scaleY(1)", "transform:rotate(6deg) scaleY(.78)")}
.deko-schnur{animation:deko-schnur .5s ease-out both}
.deko-platz{position:absolute;display:flex;width:0;justify-content:center;animation:deko-herein .75s var(--feder) both;animation-delay:calc(var(--deko-k,0) * 28ms)}
.deko-pendel{flex:none;transform-origin:50% 0;will-change:transform}
.deko-wiegen{display:flex;flex-direction:column;align-items:center;transform-origin:50% 0;animation:deko-wiegen calc(var(--deko-takt) * ${SCHWUENGE}) ease-in-out var(--deko-verzug) infinite}
.deko-faden{display:block;width:1px;flex:none;background:var(--deko-faden)}
.deko-perle{position:absolute;width:4.4px;height:4.4px;margin-left:-2.2px;border-radius:50%;box-shadow:inset 0 -1px 0 rgb(0 0 0 / .18),inset 0 1px 0 rgb(255 255 255 / .45);animation:deko-schnur .5s ease-out both}
.deko-bild{display:block;flex:none;overflow:visible;transition:scale .5s var(--feder),filter .35s ease}
.deko-pendel[data-nah] .deko-bild{scale:1.12;filter:brightness(1.06) drop-shadow(0 0 5px var(--deko-glanz))}
.deko-stapel{position:relative}
.deko-stapel>svg{position:absolute;top:0;left:0;display:block;overflow:visible}
.deko-funkeln{animation:deko-funkeln ${lang(1.3)} ease-in-out infinite}
.deko-platz:nth-child(2n) .deko-funkeln{animation-delay:-1.3s}
.deko-pendel[data-nah] .deko-funkeln{animation-duration:${lang(0.25)}}
.deko-drehen{animation:deko-drehen 28s linear infinite}
:root.dark .deko-kerze{animation:deko-kerze ${1.9 * 8}s ease-in-out infinite}
.deko-fluegel{animation:deko-fluegel ${lang(1.5)} ease-in-out infinite}
.deko-pendel[data-nah] .deko-fluegel{animation-duration:${lang(0.22)}}
.deko-summen{transform-box:fill-box;transform-origin:50% 100%}
.deko-pendel[data-nah] .deko-summen{animation:deko-summen ${lang(0.09)} linear infinite}
${WETTER_STIL}
@media (prefers-reduced-motion:reduce){.deko *,.deko{animation:none!important;transition:none!important}}
`

const sauber = (id: string) => id.replace(/[^a-zA-Z0-9_-]/g, "")

/**
 * Eine Zeichnung als SVG. Jede bekommt eigene Namen für ihre Farbverläufe (useId), damit sich keine in die Quere kommen.
 * `lebendig` (nur in der echten Girlande): Lagen, die sich dauernd bewegen (Sonnenstrahlen, Flügel, Lampenglas,
 * Kerzenschein), werden eigene SVGs hinter und vor dem Rest. So bewegt sie die Grafikkarte, ohne neu zu zeichnen.
 */
function Zeichnung({ bild, mass = 1, lebendig = false, className }: { bild: Bild; mass?: number; lebendig?: boolean; className?: string }) {
  const id = sauber(useId())
  const flaeche = { viewBox: `0 0 ${bild.b} ${bild.h}`, width: bild.b * mass, height: bild.h * mass }
  if (lebendig && (bild.hinten || bild.vorn)) {
    const lage = (l: BildLage | undefined) =>
      l ? (
        <svg {...flaeche} className={l.klasse} style={l.ursprung ? { transformOrigin: l.ursprung } : undefined}>
          {l.inhalt(id)}
        </svg>
      ) : null
    return (
      <span className={cn("deko-bild deko-stapel", className)} style={{ width: flaeche.width, height: flaeche.height }}>
        {lage(bild.hinten)}
        <svg {...flaeche}>{bild.inhalt(id)}</svg>
        {lage(bild.vorn)}
      </span>
    )
  }
  return (
    <svg {...flaeche} className={cn("deko-bild", className)}>
      {ganzesBild(bild, id)}
    </svg>
  )
}

// ---------------------------------------------------------------------------
// Vermessen: Wo ist in der Kopfzeile Platz?
// ---------------------------------------------------------------------------

type Platz = {
  /** Eindeutig für Stelle, Bild und Größe: Ändert sich etwas davon, fällt ein neues Teil herein */
  id: string
  k: number
  /** Mitte, in Pixeln vom linken Rand der Girlande */
  x: number
  bild: Bild | null
  /** Nur für Perlen */
  farbe?: string
  mass: number
  faden: number
  gross: boolean
  /** So weit darf das Teil nach links und nach rechts ausschwingen (Bogenmaß), ohne etwas zu verdecken */
  schwung: [number, number]
}

type Lage = {
  links: number
  breite: number
  teilung: number
  /** Tiefster Punkt der Schnur: Dort hängen die Teile */
  oben: number
  kopfUnten: number
  plaetze: Platz[]
}

/** So viel soll ein großer Anhänger samt Faden herunterhängen und wie groß darf er sein: wechselt, damit es lebendig aussieht */
const WUNSCH: [number, number][] = [
  [54, 1.22],
  [37, 0.95],
  [58, 1.15],
  [44, 1.05],
  [56, 1.25],
  [35, 0.9],
]

/** Alles in der Kopfzeile, was nicht verdeckt werden darf: Knöpfe, Links, Bilder und jede Zeile Schrift */
function hindernisse(kopf: HTMLElement) {
  const liste: { l: number; r: number; o: number }[] = []
  const merke = (r: DOMRect) => {
    if (r.width > 1.5 && r.height > 1.5) liste.push({ l: r.left, r: r.right, o: r.top })
  }
  for (const el of kopf.querySelectorAll("button, a, input, select, img, [role='button']")) merke(el.getBoundingClientRect())
  const lauf = document.createTreeWalker(kopf, NodeFilter.SHOW_TEXT)
  const bereich = document.createRange()
  while (lauf.nextNode()) {
    const knoten = lauf.currentNode
    if (!knoten.textContent?.trim() || knoten.parentElement?.closest("button, a")) continue
    bereich.selectNodeContents(knoten)
    for (const r of bereich.getClientRects()) merke(r)
    // Schrift in einem Schildchen (z. B. die Rolle neben dem Namen): Das ganze Schildchen zählt, nicht nur die Buchstaben
    const schild = knoten.parentElement
    if (schild && schild !== kopf) {
      const r = schild.getBoundingClientRect()
      if (r.width < bereich.getBoundingClientRect().width + 48) merke(r)
    }
  }
  return liste
}

const halb = (n: number) => Math.round(n * 2) / 2

function vermesse(el: HTMLElement, thema: Thema): Lage {
  const w = el.getBoundingClientRect()
  const handy = window.matchMedia("(max-width: 767.98px)").matches
  const teilung = handy ? 46 : 64
  const oben = handy ? 2.5 : 3
  const kopf = document.querySelector<HTMLElement>("[data-kopf]")
  const kopfUnten = kopf ? kopf.getBoundingClientRect().bottom - w.top : 0
  const sperren = kopf ? hindernisse(kopf) : []
  /** So weit darf an der Stelle `x` etwas herunterhängen, wenn es nach beiden Seiten `seite` Pixel braucht */
  const frei = (x: number, seite: number) => {
    // Ohne Kopfzeile (kommt in der App nicht vor): nur der schmale Streifen
    let tief = kopf ? kopfUnten - 10 : 15
    for (const s of sperren) if (s.l < w.left + x + seite && s.r > w.left + x - seite) tief = Math.min(tief, s.o - w.top)
    return tief
  }

  /**
   * So weit darf ein Teil ausschwingen, das an der Stelle `x` insgesamt `tief` Pixel herunterhängt: bis zum nächsten
   * Knopf oder Wort daneben und bis zum Rand des Fensters. So verdeckt auch ein kräftig angestoßener Anhänger nichts
   * und wird nirgends abgeschnitten.
   */
  const schwung = (x: number, breite: number, tief: number): [number, number] => {
    // Halbe Breite, wenn die Maus nah ist: Dann ist das Teil 12 % größer (siehe STIL)
    const halbe = (breite / 2) * 1.12
    let links = x - halbe
    let rechts = w.width - x - halbe
    for (const s of sperren) {
      // Was erst unter dem Teil beginnt, steht ihm nicht im Weg
      if (s.o - w.top >= oben + tief - 1) continue
      if (s.l - w.left >= x + halbe - 0.5) rechts = Math.min(rechts, s.l - w.left - x - halbe)
      else if (s.r - w.left <= x - halbe + 0.5) links = Math.min(links, x - halbe - (s.r - w.left))
    }
    // Die Unterkante wandert beim Winkel a um tief · sin(a) zur Seite; mehr als rund 35 Grad schwingt nichts
    const winkel = (platz: number) => Math.round(Math.asin(Math.min(0.58, Math.max(0.05, (platz - 1.5) / Math.max(tief, 1)))) * 100) / 100
    return [winkel(links), winkel(rechts)]
  }

  const plaetze: Platz[] = []
  let ende = w.width

  // Schmuckstück im freien Rand rechts (am Computer ist der Rand 40 px breit: Es hängt in seiner Mitte)
  if (!handy) {
    const s = thema.schmuck
    const x = w.width - 20
    const platz = frei(x, s.b / 2 + 3) - 5
    if (platz >= 40) {
      const gesamt = Math.min(platz, 58)
      const mass = Math.min(1, (gesamt - 8) / s.h)
      plaetze.push({ id: "schmuck", k: 0, x, bild: s, mass: halb(mass * 50) / 50, faden: halb(gesamt - s.h * mass), gross: true, schwung: schwung(x, s.b * mass, gesamt) })
      ende = x - s.b / 2 - 6
    }
  }

  let grosse = 0
  for (let k = 0; teilung / 2 + k * teilung < ende - 4; k++) {
    const x = teilung / 2 + k * teilung
    const klein = thema.klein[k % thema.klein.length]
    // Am Handy ist das Schmuckstück der erste große Anhänger (dort gibt es keinen freien Rand)
    const gross = handy && grosse === 0 ? thema.schmuck : thema.gross[(handy ? grosse - 1 : grosse) % thema.gross.length]
    const platzGross = Math.min(frei(x, gross.b / 2 + 12), x + gross.b / 2 + 12 > ende ? 0 : 99) - 4
    if (platzGross >= 22) {
      const [wunsch, groesse] = WUNSCH[grosse % WUNSCH.length]
      const gesamt = Math.min(platzGross, wunsch)
      const mass = halb(Math.max(0.6, Math.min(groesse, (gesamt - 4) / gross.h)) * 50) / 50
      const faden = halb(Math.max(3, gesamt - gross.h * mass))
      plaetze.push({ id: `${k}g${grosse}`, k, x, bild: gross, mass, faden, gross: true, schwung: schwung(x, gross.b * mass, faden + gross.h * mass) })
      grosse++
      continue
    }
    // Kleines Teil: Faden 1,5 px, darunter das Bild, 1,5 px Luft zum Knopf
    const faden = klein.h < 12 ? 0 : 1.5
    const mass = halb(Math.min(1, (frei(x, klein.b / 2 + 2) - 1.5 - oben - faden) / klein.h) * 50) / 50
    if (mass >= 0.58) plaetze.push({ id: `${k}k${Math.round(mass * 20)}`, k, x, bild: klein, mass, faden, gross: false, schwung: schwung(x, klein.b * mass, faden + klein.h * mass) })
    else plaetze.push({ id: `${k}p`, k, x, bild: null, farbe: thema.perlen[k % thema.perlen.length], mass: 1, faden: 0, gross: false, schwung: [0, 0] })
  }
  return { links: halb(w.left), breite: Math.ceil(w.width), teilung, oben, kopfUnten: halb(kopfUnten), plaetze }
}

const gleich = (a: Lage, b: Lage) =>
  a.links === b.links &&
  a.breite === b.breite &&
  a.teilung === b.teilung &&
  a.kopfUnten === b.kopfUnten &&
  a.plaetze.length === b.plaetze.length &&
  a.plaetze.every((p, i) => {
    const q = b.plaetze[i]
    return p.id === q.id && p.x === q.x && p.mass === q.mass && p.faden === q.faden && p.schwung[0] === q.schwung[0] && p.schwung[1] === q.schwung[1]
  })

/** Schnur: Bögen von Aufhängung zu Aufhängung, tiefster Punkt bei `oben` */
function schnurPfad(lage: Lage) {
  const bogen = lage.oben * 2 - 0.5
  let d = "M0 0.5"
  for (let k = 0; k * lage.teilung < lage.breite; k++) d += ` Q${k * lage.teilung + lage.teilung / 2} ${bogen} ${(k + 1) * lage.teilung} 0.5`
  return d
}

/**
 * Die Dekoration der ganzen App: Girlande fest oben über der Kopfzeile, neben der Seitenleiste (folgt ihr beim Ein-
 * und Ausklappen), und das Wetter hinter allem.
 * Muss im DOM nach der Seitenleiste stehen (Geschwister), damit „peer-data-[state=collapsed]“ greift.
 */
export function Girlande({ art }: { art: Deko }) {
  const thema = themen[art]
  const ruhig = useWenigerBewegung()
  const pfad = usePfad()
  const wurzel = useRef<HTMLDivElement>(null)
  const wetter = useRef<HTMLDivElement>(null)
  const anhaenger = useRef(new Map<string, HTMLElement>())
  const bewegung = useRef<DekoBewegung | null>(null)
  const [lage, setLage] = useState<Lage | null>(null)
  // Beim ersten Erscheinen fallen die Teile der Reihe nach herein, später (nach neuem Vermessen) sofort
  const [eingezogen, setEingezogen] = useState(false)

  // Vermessen: beim Start und immer, wenn sich die Kopfzeile ändert
  useEffect(() => {
    const el = wurzel.current
    if (!el) return
    let geplant = 0
    let warten = 0
    let versuche = 0
    let kopf: Element | null = null
    let teile = new Set<Element>()
    const messen = () => {
      geplant = 0
      const jetzt = document.querySelector("[data-kopf]")
      if (jetzt !== kopf) {
        // Die Kopfzeile kommt manchmal erst nach der Hülle: dann erst hier beobachten
        if (kopf) groesse.unobserve(kopf)
        inhalt.disconnect()
        kopf = jetzt
        if (kopf) {
          groesse.observe(kopf)
          inhalt.observe(kopf, { childList: true, subtree: true, characterData: true })
        }
      }
      // Auch alles, was IN der Kopfzeile steht, einzeln beobachten: Wechselt die Schule nur die Schrift der Überschrift
      // (Experten-Einstellungen) oder wird ein Knopf weich breiter, bleibt die Kopfzeile selbst gleich groß, und im
      // Dokument ändert sich nichts. Der Name reicht dann aber weiter nach rechts, und die Girlande hinge noch nach dem
      // alten Maß. Jede solche Änderung macht eines der Kästchen darin größer oder kleiner: Das meldet der Beobachter.
      const drin = new Set<Element>()
      if (kopf) for (const teil of kopf.querySelectorAll("*")) if (teil instanceof HTMLElement) drin.add(teil)
      for (const teil of teile) if (!drin.has(teil)) groesse.unobserve(teil)
      for (const teil of drin) if (!teile.has(teil)) groesse.observe(teil)
      teile = drin
      if (!kopf && versuche++ < 40) warten = window.setTimeout(planen, 150)
      const neu = vermesse(el, thema)
      setLage((alt) => (alt && gleich(alt, neu) ? alt : neu))
    }
    const planen = () => {
      if (!geplant) geplant = requestAnimationFrame(messen)
    }
    const groesse = new ResizeObserver(planen)
    const inhalt = new MutationObserver(planen)
    groesse.observe(el)
    // Die Schrift der Überschrift lädt nach: Danach ist der Name breiter oder schmaler
    document.fonts?.ready.then(planen).catch(() => {})
    planen()
    return () => {
      groesse.disconnect()
      inhalt.disconnect()
      cancelAnimationFrame(geplant)
      window.clearTimeout(warten)
    }
  }, [thema, pfad])

  // Physik (Pendel, Maus, Rollen): nur ohne „Weniger Bewegung“
  useEffect(() => {
    if (ruhig) return
    const b = starteDekoBewegung()
    bewegung.current = b
    return () => {
      b.ende()
      bewegung.current = null
    }
  }, [ruhig])

  // Nach jedem Vermessen: der Physik sagen, was wo hängt
  useEffect(() => {
    const b = bewegung.current
    const el = wurzel.current
    if (!b || !el || !lage) return
    const r = el.getBoundingClientRect()
    const liste = []
    for (const p of lage.plaetze) {
      const teil = anhaenger.current.get(p.id)
      if (!teil || !p.bild) continue
      liste.push({
        id: p.id,
        el: teil,
        x: r.left + p.x,
        y: r.top + lage.oben,
        laenge: p.faden + (p.bild.h * p.mass) / 2,
        breite: (p.bild.b * p.mass) / 2,
        links: p.schwung[0],
        rechts: p.schwung[1],
        // Ein Windstoß bewegt die leichten kleinen Teile stärker als die großen Anhänger
        wind: ((p.gross ? Math.max(2.4, thema.winkel * 0.7) : thema.winkel * 1.1) * Math.PI) / 180,
      })
    }
    b.setze(liste, r.top + lage.kopfUnten)
    b.setzeWetter(wetter.current)
  }, [lage, ruhig, thema])

  // Einmal, wenn alles hereingefallen ist: kurz nachschwingen lassen
  const bereit = lage !== null
  useEffect(() => {
    if (!bereit) return
    const t1 = window.setTimeout(() => bewegung.current?.anstossen(0.9), 420)
    const t2 = window.setTimeout(() => setEingezogen(true), 1600)
    return () => {
      window.clearTimeout(t1)
      window.clearTimeout(t2)
    }
  }, [bereit])

  return (
    <>
      <style>{STIL}</style>
      {ruhig ? null : <Wetter ref={wetter} thema={thema} />}
      <div
        ref={wurzel}
        aria-hidden="true"
        className="deko nicht-drucken pointer-events-none fixed top-0 right-0 left-0 z-[31] h-16 overflow-hidden transition-[left] duration-200 ease-linear md:left-(--sidebar-width) md:h-kopf md:peer-data-[state=collapsed]:left-(--sidebar-width-icon)"
      >
        {lage ? (
          <>
            <svg width={lage.breite} height="10" className="deko-schnur absolute top-0 left-0 block">
              <path d={schnurPfad(lage)} fill="none" strokeWidth="1.2" strokeLinecap="round" style={{ stroke: "var(--deko-faden)" }} />
              {Array.from({ length: Math.ceil(lage.breite / lage.teilung) + 1 }, (_, k) => (
                <circle key={k} cx={k * lage.teilung} cy="0.9" r="1.4" style={{ fill: "var(--deko-faden)" }} />
              ))}
            </svg>
            {lage.plaetze.map((p) =>
              p.bild ? (
                <span key={p.id} className="deko-platz" style={{ left: p.x, top: lage.oben, "--deko-k": eingezogen ? 0 : p.id === "schmuck" ? lage.plaetze.length : p.k } as CSSProperties}>
                  <span
                    ref={(teil) => {
                      if (teil) anhaenger.current.set(p.id, teil)
                      else anhaenger.current.delete(p.id)
                    }}
                    className="deko-pendel"
                  >
                    <span
                      className="deko-wiegen"
                      style={
                        {
                          // Große Anhänger schaukeln von selbst nur wenig (sie sind lang), jeder in eigenem Takt
                          "--deko-winkel": `${p.gross ? Math.max(1.6, thema.winkel * 0.45) : thema.winkel}deg`,
                          "--deko-takt": `${(p.gross ? 3.7 : 3.2) + (p.k % 3) * (p.gross ? 0.5 : 0.35)}s`,
                          "--deko-verzug": `${-((p.k * 0.53) % 3.2).toFixed(2)}s`,
                        } as CSSProperties
                      }
                    >
                      {p.faden ? <span className="deko-faden" style={{ height: p.faden }} /> : null}
                      <Zeichnung bild={p.bild} mass={p.mass} lebendig />
                    </span>
                  </span>
                </span>
              ) : (
                <span key={p.id} className="deko-perle" style={{ left: p.x, top: lage.oben - 2.2, background: p.farbe }} />
              )
            )}
          </>
        ) : null}
      </div>
    </>
  )
}

// ---------------------------------------------------------------------------
// Für die Einstellungen: kleine Vorschau und Symbol
// ---------------------------------------------------------------------------

const MINI_TEILUNG = 64
/** So viele Bögen zeichnet die kleine Girlande; zu sehen ist davon, was in die Vorschau passt */
const MINI_BOEGEN = 26

/**
 * Kleine, ruhige Girlande für Vorschauen (ohne Bewegung). `dunkel` wählt die Farben der dunklen Fassung, `klein` die
 * Größe für die Vorlagen-Bildchen. Sie reicht immer über die ganze Breite, und kein Teil ist am Rand abgeschnitten.
 */
export function MiniGirlande({ art, dunkel, klein = false, className }: { art: Deko; dunkel: boolean; klein?: boolean; className?: string }) {
  const thema = themen[art]
  // Maßstab gegenüber der echten Girlande: Die Vorschau ist eine verkleinerte App, die Vorlagen-Bildchen sind noch kleiner
  const massstab = klein ? 0.465 : 0.62
  const lage: Lage = { links: 0, breite: MINI_TEILUNG * MINI_BOEGEN, teilung: MINI_TEILUNG, oben: 3, kopfUnten: 0, plaetze: [] }
  return (
    <div aria-hidden="true" className={cn("pointer-events-none absolute inset-x-0 top-0 h-12 overflow-hidden [container-type:inline-size]", className)} style={dunkel ? FARBEN_DUNKEL : FARBEN_HELL}>
      <div className="relative h-20 origin-top-left" style={{ width: lage.breite, scale: massstab }}>
        <svg width={lage.breite} height="10" className="absolute top-0 left-0 block">
          <path d={schnurPfad(lage)} fill="none" strokeWidth="1.3" strokeLinecap="round" style={{ stroke: "var(--deko-faden)" }} />
          {Array.from({ length: MINI_BOEGEN + 1 }, (_, k) => (
            <circle key={k} cx={k * MINI_TEILUNG} cy="0.9" r="1.5" style={{ fill: "var(--deko-faden)" }} />
          ))}
        </svg>
        {Array.from({ length: MINI_BOEGEN }, (_, k) => {
          // Ab dem dritten Bogen ist in den Vorschauen oben frei: Dort hängen große Anhänger
          const gross = k >= 2
          const bild = gross ? thema.gross[(k - 2) % thema.gross.length] : thema.klein[k % thema.klein.length]
          const [wunsch, groesse] = WUNSCH[k % WUNSCH.length]
          const mass = gross ? groesse * 0.92 : 1
          const faden = gross ? Math.max(3, wunsch * 0.8 - bild.h * mass) : bild.h < 12 ? 0 : 1.5
          const x = MINI_TEILUNG / 2 + k * MINI_TEILUNG
          const halbe = Math.ceil((bild.b * mass) / 2) + 1
          // Ein Teil, das nicht mehr ganz hineinpasst, fehlt lieber ganz, als halb abgeschnitten zu sein: Seine Höhe
          // ist 0, sobald die Vorschau (100cqw) schmaler ist als seine rechte Kante.
          const rechts = Math.ceil((x + halbe) * massstab) + 2
          return (
            <span
              key={k}
              className="absolute top-[3px] flex flex-col items-center overflow-hidden"
              style={{ left: x - halbe, width: halbe * 2, height: `clamp(0px, calc((100cqw - ${rechts}px) * 999), 80px)` }}
            >
              {faden ? <span className="block w-px flex-none" style={{ height: faden, background: "var(--deko-faden)" }} /> : null}
              <Zeichnung bild={bild} mass={mass} className="flex-none" />
            </span>
          )
        })}
      </div>
    </div>
  )
}

/** Symbol einer Dekoration für die Auswahl (ihr typisches Teil; Farben folgen dem Modus der App). Wackelt, wenn die Maus auf dem Knopf liegt. */
export function DekoSymbol({ art, className }: { art: Deko; className?: string }) {
  const id = sauber(useId())
  const bild = themen[art].symbol
  return (
    <svg
      viewBox={`0 0 ${bild.b} ${bild.h}`}
      aria-hidden="true"
      className={cn(
        "origin-top overflow-visible transition-[rotate,scale] duration-500 ease-feder-wackel motion-reduce:transition-none [button:hover_&]:scale-115 [button:hover_&]:-rotate-10",
        "[--deko-faden:rgb(27_31_59/0.4)] [--deko-flocke:#5E9BD3] [--deko-gesicht:#5A2D0C] [--deko-rand-geist:#B9A6DC] [--deko-rand:#B5C9E0] [--deko-silhouette:#2A1B3D]",
        "dark:[--deko-faden:rgb(243_241_255/0.45)] dark:[--deko-flocke:#CFE6FF] dark:[--deko-gesicht:#FFE27A] dark:[--deko-rand-geist:transparent] dark:[--deko-rand:transparent] dark:[--deko-silhouette:#C9B6EC]",
        className
      )}
    >
      {ganzesBild(bild, id)}
    </svg>
  )
}
// ===== KI ENDE: Saison-Dekoration (ganze Datei) =====
