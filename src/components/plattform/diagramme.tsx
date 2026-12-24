"use client"

// ===== KI START: Diagramme der Statistik mit Physik (ganze Datei) =====
// Linie, Balken, kleine Linie und Tabelle für Plattform → Statistik.
//  - Eine Linie verhält sich wie eine Saite: Sie liegt zuerst flach am Boden und schnellt von links nach rechts hoch.
//    Wechselt der Zeitraum, schwingt sie aus der alten in die neue Form, statt umzuspringen.
//  - Balken wachsen mit Feder, die Zahlen daneben zählen mit. Beim Zeigen hebt sich die Zeile.
//  - Jedes Diagramm zeigt genau eine Zahlenreihe in der Hauptfarbe der Schule: keine Legende nötig, der Titel sagt, was
//    gezeigt wird. Alle Werte stehen auch in der Tabelle.
//  - „Weniger Bewegung“: Alles steht sofort in seiner Endform da.

import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type RefObject } from "react"
import { animate, AnimatePresence, motion } from "motion/react"

import { wenigerBewegung } from "@/components/bewegung/feder"
import { beimAuftritt } from "@/components/bewegung/welle"
import { Hochzaehlen } from "@/components/dashboard/hochzaehlen"
import { useBreite } from "@/components/finanzen/teile"
import { cn } from "@/lib/utils"

export type Zeile = { name: string; n: number }

export const zahl = (n: number) => Math.round(n).toLocaleString("de-AT")

// ---------------------------------------------------------------------------
// Die Saite: weiche Übergänge zwischen zwei Kurven
// ---------------------------------------------------------------------------

/** `t`: Ort von links (0) nach rechts (1), `y`: Höhe in Einheiten der Zeichnung */
type Punkt = { t: number; y: number }

/** Dauer der ganzen Schwingung und Verzögerung vom linken zum rechten Rand, in Sekunden */
const DAUER = 1.25
const VERSATZ = 0.35

/** Gedämpfte Feder von 0 nach 1, schwingt etwa 9 % über das Ziel hinaus */
const schwung = (s: number) => (s <= 0 ? 0 : 1 - Math.exp(-7.6 * s) * (Math.cos(10 * s) + 0.76 * Math.sin(10 * s)))

/** Höhe einer Kurve an der Stelle t; zwischen zwei Punkten gerade verbunden */
function ablesen(kurve: Punkt[], t: number) {
  const i = kurve.findIndex((p) => p.t >= t)
  if (i < 0) return kurve[kurve.length - 1].y
  if (i === 0) return kurve[0].y
  const a = kurve[i - 1]
  const b = kurve[i]
  return a.y + ((b.y - a.y) * (t - a.t)) / (b.t - a.t || 1)
}

/** Bewegt eine Kurve zu ihrer neuen Form. `zeichne` schreibt jede Zwischenform direkt ins SVG (ohne React). */
function useSaite(ref: RefObject<HTMLElement | SVGElement | null>, ziel: Punkt[], boden: number, zeichne: (kurve: Punkt[]) => void) {
  const stand = useRef<Punkt[] | null>(null)
  /** Erst wenn die Karte aufgetreten ist, geht jede weitere Änderung sofort los */
  const aufgetreten = useRef(false)
  useLayoutEffect(() => {
    const el = ref.current
    if (!el) return
    const setze = (kurve: Punkt[]) => {
      stand.current = kurve
      zeichne(kurve)
    }
    const alt = stand.current
    if (wenigerBewegung()) return setze(ziel)
    // Verschieden viele Tage: Beide Kurven an allen Stellen beider vergleichen, dann stimmt jede Ecke
    const stellen = alt ? [...new Set([...alt, ...ziel].map((p) => p.t))].sort((a, b) => a - b) : ziel.map((p) => p.t)
    const wege = stellen.map((t) => {
      const von = alt ? ablesen(alt, t) : boden
      return { t, von, weg: ablesen(ziel, t) - von }
    })
    const bild = (s: number) => setze(wege.map((w) => ({ t: w.t, y: w.von + w.weg * schwung(s - w.t * VERSATZ) })))
    let lauf: ReturnType<typeof animate> | undefined
    const los = (ms: number) => {
      aufgetreten.current = true
      lauf = animate(0, DAUER, { duration: DAUER, delay: ms / 1000, ease: "linear", onUpdate: bild, onComplete: () => setze(ziel) })
    }
    bild(0)
    let ende: (() => void) | undefined
    if (aufgetreten.current) los(0)
    else ende = beimAuftritt(el as HTMLElement, (ms) => (ms === null ? setze(ziel) : los(ms + 140)))
    return () => {
      ende?.()
      lauf?.stop()
    }
  }, [ref, ziel, boden, zeichne])
}

// ---------------------------------------------------------------------------
// Liniendiagramm
// ---------------------------------------------------------------------------

const H = 222
const LINKS = 34
const RECHTS = 10
const UNTEN = 22
/** Platz über der Linie für das Schild mit dem Wert, damit es nie auf der Linie liegt */
const OBEN = 34

/** Obergrenze der Achse: eine runde Zahl, deren Hälfte auch eine ganze Zahl ist (halbe Aufrufe gibt es nicht) */
function obergrenze(max: number) {
  if (max <= 1) return 1
  const pot = 10 ** Math.floor(Math.log10(max))
  return (pot === 1 ? [2, 4, 6, 8, 10] : [1, 2, 3, 4, 6, 8, 10]).map((f) => f * pot).find((v) => v >= max) ?? max
}

/** Liniendiagramm mit einer Reihe; beim Darüberfahren oder Antippen zeigt ein Schild den Tag und den Wert */
export function Linie({ zeilen }: { zeilen: Zeile[] }) {
  const kasten = useRef<HTMLDivElement>(null)
  // Gezeichnet wird in echten Pixeln: So ist die Schrift am Handy gleich groß wie am Computer
  const breite = useBreite(kasten)
  return (
    <div ref={kasten} className="relative" style={{ height: H }}>
      {breite ? <Verlauf zeilen={zeilen} breite={breite} kasten={kasten} /> : null}
    </div>
  )
}

function Verlauf({ zeilen, breite, kasten }: { zeilen: Zeile[]; breite: number; kasten: RefObject<HTMLDivElement | null> }) {
  const [i, setI] = useState<number | null>(null)
  const linie = useRef<SVGPathElement>(null)
  const flaeche = useRef<SVGPathElement>(null)
  const letzter = useRef<SVGCircleElement>(null)

  const { kurve, oben, max } = useMemo(() => {
    const max = Math.max(0, ...zeilen.map((z) => z.n))
    const oben = obergrenze(max)
    return { max, oben, kurve: zeilen.map((z, k) => ({ t: k / Math.max(1, zeilen.length - 1), y: OBEN + (1 - z.n / oben) * (H - OBEN - UNTEN) })) }
  }, [zeilen])
  const boden = H - UNTEN
  const xBei = useCallback((t: number) => LINKS + t * (breite - LINKS - RECHTS), [breite])

  const zeichne = useCallback(
    (k: Punkt[]) => {
      const pfad = k.map((p, nr) => `${nr ? "L" : "M"}${xBei(p.t).toFixed(1)} ${p.y.toFixed(1)}`).join(" ")
      linie.current?.setAttribute("d", pfad)
      flaeche.current?.setAttribute("d", `${pfad} L${xBei(1)} ${boden} L${xBei(0)} ${boden} Z`)
      letzter.current?.setAttribute("cy", k[k.length - 1].y.toFixed(1))
    },
    [boden, xBei]
  )
  useSaite(kasten, kurve, boden, zeichne)

  // Der Zeitraum kann sich ändern, während das Schild offen ist
  const n = i === null ? null : Math.min(i, zeilen.length - 1)
  const wahl = n === null ? null : zeilen[n]
  const marken = [0, Math.floor((zeilen.length - 1) / 2), zeilen.length - 1]
  const xk = n === null ? 0 : xBei(kurve[n].t)

  const uhr = useRef(0)
  useEffect(() => () => window.clearTimeout(uhr.current), [])
  function verlasse(e: React.PointerEvent<SVGSVGElement>) {
    window.clearTimeout(uhr.current)
    // Nach dem Antippen bleibt das Schild noch kurz stehen: Vorher war der Finger davor
    if (e.pointerType === "mouse") setI(null)
    else uhr.current = window.setTimeout(() => setI(null), 2600)
  }

  function bewege(e: React.PointerEvent<SVGSVGElement>) {
    window.clearTimeout(uhr.current)
    const r = e.currentTarget.getBoundingClientRect()
    const px = ((e.clientX - r.left) / r.width) * breite
    setI(Math.max(0, Math.min(zeilen.length - 1, Math.round(((px - LINKS) / (breite - LINKS - RECHTS)) * (zeilen.length - 1)))))
  }

  const nach = { type: "spring", stiffness: 700, damping: 42 } as const
  return (
    <>
      <svg
        viewBox={`0 0 ${breite} ${H}`}
        className="block size-full touch-pan-y overflow-visible text-marke dark:text-(--ds-primaer)"
        role="img"
        aria-label={`Verlauf über ${zeilen.length} Tage, höchster Wert ${zahl(max)}`}
        onPointerMove={bewege}
        onPointerDown={bewege}
        onPointerLeave={verlasse}
        // Aus dem Antippen wurde ein Scrollen
        onPointerCancel={() => setI(null)}
      >
        {/* Fängt die Maus auch dort, wo nichts gezeichnet ist */}
        <rect width={breite} height={H} fill="transparent" />
        {(oben === 1 ? [0, 1] : [0, 0.5, 1]).map((t) => {
          const y = OBEN + (1 - t) * (H - OBEN - UNTEN)
          return (
            <g key={t}>
              <line x1={LINKS} x2={breite - RECHTS} y1={y} y2={y} className="stroke-linie" strokeWidth={1} />
              <text key={oben} x={LINKS - 6} y={y + 4} textAnchor="end" className="blendet-ein fill-(--ds-gedaempft) text-xs tabular-nums">
                {zahl(oben * t)}
              </text>
            </g>
          )
        })}
        {marken.map((k, nr) => (
          <text key={`${nr}-${zeilen[k]?.name}`} x={xBei(kurve[k].t)} y={H - 5} textAnchor={nr === 0 ? "start" : nr === 2 ? "end" : "middle"} className="blendet-ein fill-(--ds-gedaempft) text-xs">
            {zeilen[k]?.name}
          </text>
        ))}
        <path ref={flaeche} fill="currentColor" opacity={0.12} />
        <path ref={linie} fill="none" stroke="currentColor" strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" />
        {/* Der letzte Tag: hier endet die Linie */}
        <circle ref={letzter} cx={xBei(1)} r={4} fill="currentColor" className="stroke-(--ds-karte)" strokeWidth={2} />
        <AnimatePresence>
          {wahl && n !== null ? (
            <motion.g key="kreuz" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.12 }}>
              <motion.line initial={false} animate={{ x1: xk, x2: xk }} transition={nach} y1={OBEN - 8} y2={boden} className="stroke-(--ds-tinte)" strokeWidth={1} />
              <motion.circle initial={false} animate={{ cx: xk, cy: kurve[n].y }} transition={nach} r={5.5} fill="currentColor" className="stroke-(--ds-karte)" strokeWidth={2} />
            </motion.g>
          ) : null}
        </AnimatePresence>
      </svg>
      <AnimatePresence>
        {wahl && n !== null ? (
          <motion.div
            key="schild"
            aria-hidden="true"
            // Das Schild steht mittig über dem Tag; am Rand rückt es so weit nach innen, dass es im Bild bleibt
            initial={{ opacity: 0, scale: 0.7, left: `${(xk / breite) * 100}%`, x: `${-(xk / breite) * 100}%` }}
            animate={{ opacity: 1, scale: 1, left: `${(xk / breite) * 100}%`, x: `${-(xk / breite) * 100}%` }}
            exit={{ opacity: 0, scale: 0.8, transition: { duration: 0.12 } }}
            transition={{ ...nach, scale: { type: "spring", stiffness: 520, damping: 20 }, opacity: { duration: 0.1 } }}
            className="pointer-events-none absolute -top-1 origin-bottom rounded-[6px] border-2 border-tinte/85 bg-card px-2 py-0.5 text-xs whitespace-nowrap shadow-[2px_2px_0_var(--ds-tinte)] dark:border-linie dark:shadow-none"
          >
            <b className="tabular-nums">{zahl(wahl.n)}</b> <span className="text-muted-foreground">am {wahl.name}</span>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </>
  )
}

// ---------------------------------------------------------------------------
// Kleine Linie
// ---------------------------------------------------------------------------

const FB = 96
const FH = 32

/** Kleine Linie ohne Achsen neben einer großen Zahl */
export function Funke({ werte }: { werte: number[] }) {
  const svg = useRef<SVGSVGElement>(null)
  const linie = useRef<SVGPathElement>(null)
  const punkt = useRef<SVGCircleElement>(null)
  const schluessel = werte.join()
  const kurve = useMemo(() => {
    const zahlen = schluessel.split(",").map(Number)
    const max = Math.max(1, ...zahlen)
    return zahlen.map((w, i) => ({ t: i / Math.max(1, zahlen.length - 1), y: FH - 4 - (w / max) * (FH - 8) }))
  }, [schluessel])
  const zeichne = useMemo(
    () => (k: Punkt[]) => {
      linie.current?.setAttribute("d", k.map((p, i) => `${i ? "L" : "M"}${(3 + p.t * (FB - 7)).toFixed(1)} ${p.y.toFixed(1)}`).join(" "))
      punkt.current?.setAttribute("cy", k[k.length - 1].y.toFixed(1))
    },
    []
  )
  useSaite(svg, kurve, FH - 4, zeichne)
  return (
    <svg ref={svg} width={FB} height={FH} viewBox={`0 0 ${FB} ${FH}`} aria-hidden="true" className="shrink-0 overflow-visible text-marke dark:text-(--ds-primaer)">
      <path ref={linie} fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
      <circle ref={punkt} cx={FB - 4} r={3.5} fill="currentColor" className="stroke-(--ds-karte)" strokeWidth={1.5} />
    </svg>
  )
}

// ---------------------------------------------------------------------------
// Balken und Tabelle
// ---------------------------------------------------------------------------

/**
 * Ein Balken, der beim Auftreten wächst und bei jeder Änderung zur neuen Länge federt. `anteil` von 0 bis 1.
 * Bei null bleibt nur ein kleiner grauer Ansatz stehen: Ein farbiger Rest sähe aus, als wäre schon etwas da.
 */
export function Balkenstueck({ anteil, nr = 0 }: { anteil: number; nr?: number }) {
  return (
    <span
      className={cn(
        "waechst block h-4 rounded-r-[4px] [print-color-adjust:exact] transition-[width,filter,background-color] duration-700 ease-feder-weich group-hover/zeile:brightness-110",
        anteil > 0 ? "bg-marke dark:bg-(--ds-primaer)" : "bg-linie"
      )}
      style={{ width: anteil > 0 ? `${Math.max(1.5, anteil * 100)}%` : "0.375rem", "--nr": nr } as React.CSSProperties}
    />
  )
}

/** Waagrechte Balken, größter oben, Wert steht am Ende jeder Zeile */
export function Balken({ zeilen, rest = 0 }: { zeilen: Zeile[]; rest?: number }) {
  const max = Math.max(1, ...zeilen.map((z) => z.n))
  const summe = Math.max(1, zeilen.reduce((x, z) => x + z.n, 0))
  return (
    <div className="grid grid-cols-1 gap-2">
      <ul className="grid grid-cols-1 gap-0.5">
        <AnimatePresence initial={false} mode="popLayout">
          {zeilen.map((z, nr) => (
            // Ändert sich die Reihung (anderer Zeitraum), tauschen die Zeilen gleitend die Plätze
            <motion.li
              key={z.name}
              layout="position"
              initial={{ opacity: 0, x: -12 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 12 }}
              transition={{ type: "spring", stiffness: 420, damping: 34 }}
              data-tipp={`${zahl(z.n)} (${Math.round((z.n / summe) * 100)} %) · ${z.name}`}
              className="group/zeile -mx-2 grid grid-cols-[minmax(0,9rem)_minmax(0,1fr)_auto] items-center gap-3 rounded-[6px] px-2 py-1 text-small transition-colors hover:bg-vertieft/70"
            >
              <span className="leading-tight break-words hyphens-auto">{z.name}</span>
              <Balkenstueck anteil={z.n / max} nr={nr} />
              <span className="font-bold tabular-nums">
                <Hochzaehlen ziel={z.n} format={zahl} />
              </span>
            </motion.li>
          ))}
        </AnimatePresence>
      </ul>
      {rest > 0 ? <p className="text-xs text-muted-foreground">und {rest} weitere (in der Tabelle)</p> : null}
    </div>
  )
}

/** Alle Werte als Tabelle; die Zeilen rutschen der Reihe nach herein */
export function Tabelle({ zeilen, kopf }: { zeilen: Zeile[]; kopf: string }) {
  return (
    <div tabIndex={0} role="region" aria-label="Werte als Tabelle" className="max-h-72 overflow-y-auto rounded-[6px] border border-linie outline-none focus-visible:ring-2 focus-visible:ring-ring">
      <table className="w-full text-small">
        <thead className="sticky top-0 z-10 bg-vertieft text-left">
          <tr>
            <th className="px-3 py-1.5 font-bold">{kopf}</th>
            <th className="px-3 py-1.5 text-right font-bold">Anzahl</th>
          </tr>
        </thead>
        <tbody>
          {zeilen.map((z, nr) => (
            <tr key={z.name} className="faellt-ein border-t border-linie transition-colors hover:bg-vertieft/60" style={{ "--nr": Math.min(nr, 12) } as React.CSSProperties}>
              <td className="px-3 py-1.5">{z.name}</td>
              <td className="px-3 py-1.5 text-right tabular-nums">{zahl(z.n)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
// ===== KI ENDE: Diagramme der Statistik mit Physik (ganze Datei) =====
