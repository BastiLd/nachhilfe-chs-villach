"use client"

// Einnahmen und Ausgaben je Monat im Schuljahr: Einnahmen als Stapel nach oben (Werbung, Lizenzen jährlich,
// Lizenzen einmalig), Ausgaben nach unten, alles auf EINER Euro-Achse. Kommende Monate sind schraffiert (Prognose).
// Bedienung: Maus oder Finger auf einen Monat, oder Tab und dann Pfeiltasten. Die Tabelle daneben zeigt alle Werte.

import { useId, useRef, useState } from "react"
import { motion } from "motion/react"

import { Farbfeld, SERIEN, useBreite, type SerieKey } from "@/components/finanzen/teile"
import { useWenigerBewegung } from "@/hooks/use-weniger-bewegung"
import { einnahmenVon, type MonatsWert } from "@/lib/finanzen"
import { euro, monatKurz, monatLang, NBSP } from "@/lib/finanzen-daten"
import { cn } from "@/lib/utils"

const HOEHE = 240
/** Platz über dem Diagramm für „Prognose“ und den Wert über dem laufenden Monat */
const OBEN = 28
/** Band der Monatsnamen (gehört zur festen Höhe, damit nichts abgeschnitten wird) */
const UNTEN = 28
const RECHTS = 4
/** Fuge in der Farbe der Karte zwischen gestapelten Teilen */
const FUGE = 2
const RUND = 4

const EINNAHMEN: SerieKey[] = ["werbung", "jaehrlich", "einmalig"]
const farbeVon = (k: SerieKey) => SERIEN.find((s) => s.key === k)?.farbe ?? "currentColor"

/** Runde Schrittweite (Cent), sodass über null höchstens vier Schritte liegen */
function schrittweite(max: number) {
  const stufen = [10, 20, 25, 50, 100, 200, 250, 500, 1000, 2000, 2500, 5000, 10000].map((e) => e * 100)
  return stufen.find((s) => max / s <= 4) ?? 1_000_000
}

/**
 * Balken als Pfad: an der Nulllinie eckig, am Datenende 4 px rund (nach oben oder unten). Immer derselbe Aufbau
 * der Befehle, auch bei Höhe 0: So kann Motion zwischen zwei Höhen weich überblenden.
 */
function balken(x: number, w: number, y0: number, y1: number, rund: boolean) {
  const h = Math.abs(y1 - y0)
  const r = rund ? Math.min(RUND, h, w / 2) : 0
  const yr = y1 < y0 ? y1 + r : y1 - r
  const f = (n: number) => n.toFixed(2)
  return `M${f(x)},${f(y0)} L${f(x)},${f(yr)} Q${f(x)},${f(y1)} ${f(x + r)},${f(y1)} L${f(x + w - r)},${f(y1)} Q${f(x + w)},${f(y1)} ${f(x + w)},${f(yr)} L${f(x + w)},${f(y0)} Z`
}

function zusammenfassung(m: MonatsWert) {
  const zusatz = m.art === "prognose" ? " (Prognose)" : m.art === "laufend" ? " (bisher)" : ""
  const ein = einnahmenVon(m)
  return `${monatLang(m.monat)}${zusatz}: Einnahmen ${euro(ein)}, davon Werbung ${euro(m.werbung)}, Lizenzen jährlich ${euro(m.jaehrlich)}, Lizenzen einmalig ${euro(m.einmalig)}. Ausgaben ${euro(m.kosten)}. Ergebnis ${euro(ein - m.kosten, { vorzeichen: true })}.`
}

export function MonatsDiagramm({ werte }: { werte: MonatsWert[] }) {
  const rahmen = useRef<HTMLDivElement>(null)
  const breite = useBreite(rahmen)
  const weniger = useWenigerBewegung()
  // Kennung der Schraffur-Muster (nur Buchstaben und Ziffern, damit url(#…) sicher greift)
  const muster = `prognose-${useId().replace(/[^a-zA-Z0-9]/g, "")}`
  const [aktiv, setAktiv] = useState<number | null>(null)
  const laufend = Math.max(0, werte.findIndex((m) => m.art === "laufend"))

  const maxEin = Math.max(...werte.map(einnahmenVon), 1)
  const maxAus = Math.max(...werte.map((m) => m.kosten), 0)
  const schritt = schrittweite(Math.max(maxEin, maxAus))
  const oben = Math.ceil(maxEin / schritt) * schritt
  const unten = maxAus > 0 ? Math.ceil(maxAus / schritt) * schritt : 0
  const ticks: number[] = []
  for (let t = oben; t >= -unten; t -= schritt) ticks.push(t)
  // Breite der Achsenbeschriftung aus dem längsten Text (etwa 6,3 px je Zeichen bei 11 px Schrift)
  const links = Math.max(36, Math.round(Math.max(...ticks.map((t) => euro(t).length)) * 6.3 + 10))

  const w = breite ?? 0
  const plotH = HOEHE - OBEN - UNTEN
  const y = (cent: number) => OBEN + ((oben - cent) / (oben + unten || 1)) * plotH
  const y0 = y(0)
  const band = (w - links - RECHTS) / werte.length
  const bw = Math.max(6, Math.min(24, band * 0.56))
  const kurzNamen = band < 24
  const ersteProg = werte.findIndex((m) => m.art === "prognose")

  const feder = weniger ? { duration: 0 } : { type: "spring" as const, stiffness: 230, damping: 28 }

  function tasten(e: React.KeyboardEvent) {
    const jetzt = aktiv ?? laufend
    const ziel = e.key === "ArrowRight" ? Math.min(werte.length - 1, jetzt + 1) : e.key === "ArrowLeft" ? Math.max(0, jetzt - 1) : e.key === "Home" ? 0 : e.key === "End" ? werte.length - 1 : null
    if (ziel === null) return
    e.preventDefault()
    setAktiv(ziel)
  }

  const gezeigt = aktiv !== null ? werte[aktiv] : null
  // Breit: der Hinweis steht neben der Spalte (links davon in der rechten Hälfte). Schmal (Handy): oben über die ganze
  // Breite, damit er nie aus der Karte ragt.
  const breitTip = w >= 520
  const tipLinks = aktiv !== null && aktiv < werte.length / 2
  const tipStil: React.CSSProperties =
    aktiv === null || !breitTip
      ? { left: 4, right: 4 }
      : tipLinks
        ? { left: Math.max(0, Math.min(links + (aktiv + 1) * band + 6, w - 244)) }
        : { right: Math.max(0, Math.min(w - (links + aktiv * band) + 6, w - 244)) }

  return (
    <div className="grid grid-cols-1 gap-3">
      <ul className="flex flex-wrap gap-x-4 gap-y-1.5 text-small" aria-label="Legende">
        {SERIEN.map((s) => (
          <li key={s.key} className="flex items-center gap-1.5">
            <Farbfeld farbe={s.farbe} />
            {s.name}
          </li>
        ))}
        <li className="flex items-center gap-1.5 text-muted-foreground">
          <Farbfeld farbe="var(--muted-foreground)" muster />
          schraffiert: Prognose
        </li>
      </ul>

      <div
        ref={rahmen}
        tabIndex={0}
        role="group"
        aria-roledescription="Diagramm"
        aria-label="Einnahmen und Ausgaben je Monat. Mit den Pfeiltasten links und rechts von Monat zu Monat."
        onKeyDown={tasten}
        onFocus={() => setAktiv((a) => a ?? laufend)}
        onBlur={() => setAktiv(null)}
        onPointerLeave={(e) => {
          if (e.pointerType === "mouse") setAktiv(null)
        }}
        className="relative rounded-tile outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
        style={{ height: HOEHE }}
      >
        {w > 0 ? (
          <svg width={w} height={HOEHE} viewBox={`0 0 ${w} ${HOEHE}`} aria-hidden="true" className="block overflow-visible">
            {/* Schraffur je Reihe für die Prognose: schräge Streifen in der Reihenfarbe auf einem Hauch derselben Farbe.
                Hell wie dunkel erkennbar „noch nicht da“ (blasse Deckkraft wirkte auf dunklem Grund schlammig braun). */}
            <defs>
              {SERIEN.map((s) => (
                <pattern key={s.key} id={`${muster}-${s.key}`} width={5} height={5} patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
                  <rect width={5} height={5} fill={s.farbe} fillOpacity={0.18} />
                  <rect width={2} height={5} fill={s.farbe} />
                </pattern>
              ))}
            </defs>

            {/* Prognose-Bereich: leicht hinterlegt und beschriftet */}
            {ersteProg >= 0 ? (
              <>
                <rect x={links + ersteProg * band + 2} y={OBEN - 8} width={(werte.length - ersteProg) * band - 2} height={plotH + 8} rx={10} fill="var(--muted)" fillOpacity={0.55} />
                <text x={links + ersteProg * band + 10} y={OBEN - 14} fontSize={11} fontWeight={700} className="fill-muted-foreground">
                  Prognose
                </text>
              </>
            ) : null}

            {/* Hervorhebung des gewählten Monats */}
            {aktiv !== null ? <rect x={links + aktiv * band + 1} y={OBEN - 8} width={band - 2} height={plotH + 8} rx={8} fill="var(--muted)" /> : null}

            {/* Raster: Haarlinien, die Nulllinie etwas kräftiger */}
            {ticks.map((t) => (
              <g key={t}>
                <line x1={links} x2={w - RECHTS} y1={y(t)} y2={y(t)} stroke={t === 0 ? "var(--muted-foreground)" : "var(--border)"} strokeOpacity={t === 0 ? 0.55 : 1} strokeWidth={1} shapeRendering="crispEdges" />
                <text x={links - 8} y={y(t)} dy="0.32em" textAnchor="end" fontSize={11} className="fill-muted-foreground tabular-nums">
                  {euro(t)}
                </text>
              </g>
            ))}

            {werte.map((m, i) => {
              const x = links + i * band + (band - bw) / 2
              const prognose = m.art === "prognose"
              const teile = EINNAHMEN.map((k) => ({ k, wert: m[k as "werbung" | "jaehrlich" | "einmalig"] }))
              const oberstes = teile.reduce((idx, t, j) => (t.wert > 0 ? j : idx), -1)
              let summe = 0
              // Prognose: Schraffur mit feiner Kante in der Reihenfarbe; sonst volle Farbe
              const flaeche = (k: SerieKey) => (prognose ? { fill: `url(#${muster}-${k})`, stroke: farbeVon(k), strokeWidth: 1 } : { fill: farbeVon(k) })
              return (
                <g key={m.monat}>
                  {teile.map((t, j) => {
                    // 1 px Abstand zur Nulllinie, damit die Linie zwischen Einnahmen und Ausgaben sichtbar bleibt
                    const unterkante = summe === 0 ? y0 - 1 : y(summe)
                    summe += t.wert
                    let oberkante = y(summe)
                    if (j !== oberstes) oberkante = Math.min(unterkante, oberkante + FUGE)
                    const ziel = t.wert > 0 ? balken(x, bw, unterkante, oberkante, j === oberstes) : balken(x, bw, unterkante, unterkante, false)
                    return (
                      <motion.path
                        key={t.k}
                        {...flaeche(t.k)}
                        // Ohne Wert keine Kante (sonst bliebe eine Linie auf der Null stehen)
                        strokeOpacity={t.wert > 0 ? 1 : 0}
                        initial={weniger ? false : { d: balken(x, bw, y0 - 1, y0 - 1, false) }}
                        animate={{ d: ziel }}
                        transition={{ ...feder, delay: weniger ? 0 : i * 0.03 }}
                      />
                    )
                  })}
                  <motion.path
                    {...flaeche("kosten")}
                    strokeOpacity={m.kosten > 0 ? 1 : 0}
                    initial={weniger ? false : { d: balken(x, bw, y0 + 1, y0 + 1, false) }}
                    animate={{ d: m.kosten > 0 ? balken(x, bw, y0 + 1, y(-m.kosten), true) : balken(x, bw, y0 + 1, y0 + 1, false) }}
                    transition={{ ...feder, delay: weniger ? 0 : i * 0.03 }}
                  />
                </g>
              )
            })}

            {/* Wert über dem laufenden Monat (nur wenn er Platz hat) */}
            {band >= 34 && werte[laufend] ? (
              <text x={links + laufend * band + band / 2} y={y(einnahmenVon(werte[laufend])) - 7} textAnchor="middle" fontSize={11} fontWeight={700} className="fill-foreground tabular-nums">
                {euro(einnahmenVon(werte[laufend]))}
              </text>
            ) : null}

            {/* Monatsnamen */}
            {werte.map((m, i) => (
              <text
                key={m.monat}
                x={links + i * band + band / 2}
                y={HOEHE - 9}
                textAnchor="middle"
                fontSize={kurzNamen ? 10.5 : 11}
                fontWeight={i === laufend ? 800 : 500}
                className={i === laufend ? "fill-foreground" : "fill-muted-foreground"}
              >
                {kurzNamen ? monatKurz(m.monat).charAt(0) : monatKurz(m.monat)}
              </text>
            ))}

            {/* Trefferflächen: ganze Spalte, größer als der Balken */}
            {werte.map((m, i) => (
              <rect
                key={m.monat}
                x={links + i * band}
                y={0}
                width={band}
                height={HOEHE}
                fill="transparent"
                onPointerEnter={(e) => {
                  if (e.pointerType === "mouse") setAktiv(i)
                }}
                onPointerDown={() => setAktiv(i)}
              />
            ))}
          </svg>
        ) : null}

        {/* Hinweis beim Darüberfahren: Werte vorne, Namen dahinter; steht neben der Spalte, nie darüber */}
        {gezeigt && aktiv !== null && w > 0 ? (
          <div
            className={cn(
              "pointer-events-none absolute top-1 z-10 rounded-[12px] bg-popover px-3 py-2.5 text-xs text-popover-foreground shadow-schwebend ring-1 ring-linie",
              breitTip ? "w-max max-w-[15rem]" : "w-auto"
            )}
            style={tipStil}
          >
            <p className="mb-1.5 font-bold">
              {monatLang(gezeigt.monat)}
              {gezeigt.art !== "vorbei" ? <span className="font-medium text-muted-foreground">{gezeigt.art === "prognose" ? `${NBSP}· Prognose` : `${NBSP}· bisher`}</span> : null}
            </p>
            <ul className="grid grid-cols-1 gap-1">
              {SERIEN.map((s) => {
                const wert = s.key === "kosten" ? -gezeigt.kosten : gezeigt[s.key as "werbung" | "jaehrlich" | "einmalig"]
                return (
                  <li key={s.key} className="flex items-center gap-2">
                    <span aria-hidden="true" className="h-0.5 w-3 shrink-0 rounded-full" style={{ background: s.farbe }} />
                    <span className="min-w-14 text-right font-bold tabular-nums">{euro(wert)}</span>
                    <span className="text-muted-foreground">{s.name}</span>
                  </li>
                )
              })}
            </ul>
            <p className="mt-1.5 flex items-center justify-between gap-3 border-t border-linie pt-1.5">
              <span className="text-muted-foreground">Ergebnis</span>
              <span className="font-bold tabular-nums">{euro(einnahmenVon(gezeigt) - gezeigt.kosten, { vorzeichen: true })}</span>
            </p>
          </div>
        ) : null}

        <p className="sr-only" aria-live="polite">
          {gezeigt ? zusammenfassung(gezeigt) : ""}
        </p>
      </div>
    </div>
  )
}

/** Dieselben Zahlen als Tabelle: für Screenreader, zum Nachlesen und wenn Farben nicht helfen */
export function MonatsTabelle({ werte }: { werte: MonatsWert[] }) {
  const summe = (f: (m: MonatsWert) => number) => werte.filter((m) => m.art !== "prognose").reduce((s, m) => s + f(m), 0)
  const zelle = "px-2.5 py-2 text-right tabular-nums whitespace-nowrap"
  // Am Handy bleibt der Monat stehen, während die Zahlen daneben vorbeigleiten
  const steht = "sticky left-0 z-1 bg-card py-2 pr-2.5 text-left"
  return (
    // Der Rahmen bei Tastatur-Auswahl sitzt außen: Der Rollbereich läuft rechts weich aus und nähme ihn mit
    <div className="-mx-2 rounded-[6px] px-2 has-[[data-quer]:focus-visible]:ring-3 has-[[data-quer]:focus-visible]:ring-ring/50">
    <div data-quer="" tabIndex={0} role="region" aria-label="Tabelle Einnahmen und Ausgaben, waagrecht rollbar" className="overflow-x-auto outline-none">
      <table className="w-full min-w-[40rem] text-small">
        <caption className="sr-only">Einnahmen und Ausgaben je Monat im Schuljahr, in Euro</caption>
        <thead>
          <tr className="border-b border-linie text-label text-muted-foreground uppercase">
            <th scope="col" data-steht="" className={steht}>
              Monat
            </th>
            <th scope="col" className={zelle}>
              Werbung
            </th>
            <th scope="col" className={zelle}>
              Lizenzen jährlich
            </th>
            <th scope="col" className={zelle}>
              Lizenzen einmalig
            </th>
            <th scope="col" className={zelle}>
              Einnahmen
            </th>
            <th scope="col" className={zelle}>
              Ausgaben
            </th>
            <th scope="col" className={cn(zelle, "pr-0")}>
              Ergebnis
            </th>
          </tr>
        </thead>
        <tbody>
          {werte.map((m) => (
            <tr key={m.monat} className={cn("border-b border-linie/70", m.art === "prognose" && "text-muted-foreground", m.art === "laufend" && "font-bold")}>
              <th scope="row" data-steht="" className={cn(steht, "font-bold whitespace-nowrap")}>
                {monatLang(m.monat)}
                {m.art !== "vorbei" ? (
                  <span className="font-medium text-muted-foreground max-sm:block max-sm:text-xs">
                    <span className="max-sm:hidden">{NBSP}· </span>
                    {m.art === "prognose" ? "Prognose" : "bisher"}
                  </span>
                ) : null}
              </th>
              <td className={zelle}>{euro(m.werbung)}</td>
              <td className={zelle}>{euro(m.jaehrlich)}</td>
              <td className={zelle}>{euro(m.einmalig)}</td>
              <td className={zelle}>{euro(einnahmenVon(m))}</td>
              <td className={zelle}>{euro(-m.kosten)}</td>
              <td className={cn(zelle, "pr-0")}>{euro(einnahmenVon(m) - m.kosten, { vorzeichen: true })}</td>
            </tr>
          ))}
        </tbody>
        <tfoot>
          <tr className="font-bold">
            <th scope="row" data-steht="" className={steht}>
              Bisher im Schuljahr
            </th>
            <td className={zelle}>{euro(summe((m) => m.werbung))}</td>
            <td className={zelle}>{euro(summe((m) => m.jaehrlich))}</td>
            <td className={zelle}>{euro(summe((m) => m.einmalig))}</td>
            <td className={zelle}>{euro(summe(einnahmenVon))}</td>
            <td className={zelle}>{euro(-summe((m) => m.kosten))}</td>
            <td className={cn(zelle, "pr-0")}>{euro(summe((m) => einnahmenVon(m) - m.kosten), { vorzeichen: true })}</td>
          </tr>
        </tfoot>
      </table>
    </div>
    </div>
  )
}
