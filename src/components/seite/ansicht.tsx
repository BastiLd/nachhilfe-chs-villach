"use client"

// Zeichnet eine eigene Seite (lib/seite.ts) aus ihren Bausteinen: auf /regeln für alle und als Vorschau im Editor.
//
// Bewegung läuft über Motion: Jeder Baustein kann beim Hineinscrollen erscheinen, beim Scrollen leicht mitwandern
// und auf die Maus reagieren. „Weniger Bewegung“ am Gerät schaltet Verschieben und Drehen ab (MotionProvider),
// Ein- und Ausblenden bleibt. In der Vorschau spielen die Animationen sofort ab (dort gibt es kein Scrollen).

import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react"
import Link from "next/link"
import { animate, motion, useInView, useScroll, useSpring, useTransform, type TargetAndTransition, type Transition } from "motion/react"
import { Check, CircleCheck, Info, Quote, ShieldCheck, TriangleAlert } from "lucide-react"

import { ChsBand } from "@/components/dashboard/page-header"
import { pastell, type Pastell } from "@/components/ds"
import { Button } from "@/components/ui/button"
import { useWenigerBewegung } from "@/hooks/use-weniger-bewegung"
import { bloeckeVon, kartenTeile, leseZeile, sichererLink, type BlockStil, type EigeneSeite, type SeitenBlock, type ZahlKachel } from "@/lib/seite"
import { cn } from "@/lib/utils"

// ---------------------------------------------------------------------------
// Text mit einfacher Formatierung
// ---------------------------------------------------------------------------

/** Eine Zeile mit **fett**, *kursiv*, __unterstrichen__ und [Links](/seite). `aufFarbe`: Links in der Schriftfarbe des Kastens. */
export function Zeile({ text, aufFarbe }: { text: string; aufFarbe?: boolean }) {
  const linkKlasse = cn("font-bold underline underline-offset-2", aufFarbe ? "" : "text-marke-tief")
  return (
    <>
      {leseZeile(text).map((t, i) => {
        if (t.art === "fett") return <strong key={i}>{t.text}</strong>
        if (t.art === "kursiv") return <em key={i}>{t.text}</em>
        if (t.art === "unter") return <u key={i} className="underline-offset-2">{t.text}</u>
        if (t.art === "link")
          return t.href.startsWith("/") ? (
            <Link key={i} href={t.href} className={linkKlasse}>
              {t.text}
            </Link>
          ) : (
            <a key={i} href={t.href} target="_blank" rel="noreferrer" className={linkKlasse}>
              {t.text}
            </a>
          )
        return <span key={i}>{t.text}</span>
      })}
    </>
  )
}

// ---------------------------------------------------------------------------
// Aussehen eines Bausteins
// ---------------------------------------------------------------------------

const flaechen: Record<NonNullable<BlockStil["hintergrund"]>, string> = {
  kein: "",
  karte: "bg-card ring-1 ring-linie/70",
  marke: "bg-marke text-primary-foreground",
  akzent: "bg-cta text-auf-cta",
  dunkel: "bg-[#22303F] text-white",
  minze: "bg-minze/60",
  pfirsich: "bg-pfirsich/60",
  lila: "bg-lila/60",
  himmel: "bg-himmel/60",
  butter: "bg-butter/70",
  rosa: "bg-rosa/60",
  // Beginnt beim dunkleren Türkis der Hauptfarbe (#007987): Auf dem Logo-Türkis #008C9D hätte weiße Schrift nur 4,0 : 1
  verlauf: "bg-[linear-gradient(135deg,#007987,var(--chs-blau))] text-white",
  eigen: "",
}

/** Relative Helligkeit nach WCAG (0 = schwarz, 1 = weiß); null bei einer ungültigen Farbe */
function helligkeit(hex: string): number | null {
  const m = /^#([0-9a-f]{6})$/i.exec(hex)
  if (!m) return null
  const n = parseInt(m[1], 16)
  const [r, g, b] = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((w) => {
    const s = w / 255
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4
  })
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

/** Schrift auf einer eigenen Farbe: Weiß oder fast Schwarz, je nachdem, was mehr Kontrast hat (bei Mitteltönen wie dem Logo-Türkis gewinnt Dunkel) */
function schriftAuf(hex: string) {
  const l = helligkeit(hex)
  if (l === null) return "#22303F"
  const mitWeiss = 1.05 / (l + 0.05)
  const mitDunkel = (l + 0.05) / (0.0086 + 0.05) // #0F1820
  return mitDunkel >= mitWeiss ? "#0F1820" : "#ffffff"
}

/** Steht die Schrift des Bausteins auf einer kräftigen Farbe (dann erben Links und Symbole die Schriftfarbe)? */
const aufFarbe = (s: BlockStil) => s.hintergrund === "marke" || s.hintergrund === "akzent" || s.hintergrund === "dunkel" || s.hintergrund === "verlauf" || s.hintergrund === "eigen"

const start: Record<NonNullable<BlockStil["animation"]>, TargetAndTransition | undefined> = {
  keine: undefined,
  einblenden: { opacity: 0 },
  unten: { opacity: 0, y: 28 },
  links: { opacity: 0, x: -44 },
  rechts: { opacity: 0, x: 44 },
  zoom: { opacity: 0, scale: 0.86 },
  kippen: { opacity: 0, rotateX: -55, transformPerspective: 900 },
  feder: { opacity: 0, y: 44, scale: 0.92 },
}
const ziel: TargetAndTransition = { opacity: 1, x: 0, y: 0, scale: 1, rotateX: 0 }

const maus: Record<NonNullable<BlockStil["maus"]>, TargetAndTransition | undefined> = {
  nichts: undefined,
  heben: { y: -5 },
  wachsen: { scale: 1.025 },
  neigen: { rotate: -1.2, scale: 1.01 },
  leuchten: { boxShadow: "0 0 0 3px var(--ds-primaer-hell), 0 14px 40px rgb(0 121 135 / 0.28)" },
}

/** Rahmen eines Bausteins: Breite, Ausrichtung, Hintergrund, Abstand und die Bewegung */
function Huelle({ stil, vorschau, children }: { stil: BlockStil; vorschau?: boolean; children: ReactNode }) {
  const hg = stil.hintergrund ?? "kein"
  const mitFlaeche = hg !== "kein"
  const eigen: CSSProperties | undefined = hg === "eigen" && stil.farbe ? { backgroundColor: stil.farbe, color: schriftAuf(stil.farbe) } : undefined
  const anfang = start[stil.animation ?? "keine"]
  const uebergang: Transition =
    stil.animation === "feder" ? { type: "spring", stiffness: 260, damping: 14, delay: (stil.verzoegerung ?? 0) / 10 } : { duration: 0.55, ease: [0.22, 1, 0.36, 1], delay: (stil.verzoegerung ?? 0) / 10 }
  const bewegung = anfang ? (vorschau ? { initial: anfang, animate: ziel } : { initial: anfang, whileInView: ziel, viewport: { once: !stil.jedesMal, amount: 0.2 } }) : {}

  const kasten = (
    <motion.div
      {...bewegung}
      transition={uebergang}
      whileHover={maus[stil.maus ?? "nichts"]}
      style={eigen}
      className={cn(
        "grid grid-cols-1",
        stil.breite === "schmal" ? "max-w-xl" : stil.breite === "voll" ? "max-w-none" : "max-w-3xl",
        stil.ausrichtung === "mitte" ? "mx-auto justify-items-center text-center" : stil.ausrichtung === "rechts" ? "ml-auto justify-items-end text-right" : "",
        mitFlaeche && "rounded-card p-5 md:p-6",
        flaechen[hg],
        stil.schatten && "shadow-schwebend",
        mitFlaeche && !stil.schatten && hg === "karte" && "shadow-weich"
      )}
    >
      {children}
    </motion.div>
  )
  // Alles außer „voll“ liegt in derselben Spalte: Ein mittig gesetzter Knopf steht so genau unter der Mitte der Karten darüber
  const abstand = cn(stil.abstand === "eng" ? "py-0" : stil.abstand === "weit" ? "py-6" : "py-1.5", stil.breite !== "voll" && "max-w-3xl")
  if (!vorschau && stil.mitwandern && stil.mitwandern !== "nein") return <Mitwandern staerke={stil.mitwandern === "stark" ? 46 : 20} className={abstand}>{kasten}</Mitwandern>
  return <div className={abstand}>{kasten}</div>
}

/** Verschiebt den Inhalt beim Scrollen leicht gegen die Seite: wirkt, als läge er auf einer anderen Ebene */
function Mitwandern({ staerke, className, children }: { staerke: number; className?: string; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null)
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "end start"] })
  const y = useSpring(useTransform(scrollYProgress, [0, 1], [staerke, -staerke]), { stiffness: 120, damping: 24 })
  return (
    <div ref={ref} className={className}>
      <motion.div style={{ y }}>{children}</motion.div>
    </div>
  )
}

// ---------------------------------------------------------------------------
// Die einzelnen Bausteine
// ---------------------------------------------------------------------------

const kachelFarbe: Record<ZahlKachel["farbe"], string> = pastell
/** Farben der Karten einer Liste, der Reihe nach */
const kartenReihe: Pastell[] = ["minze", "himmel", "butter", "lila", "pfirsich", "rosa"]

/** Zählt eine Zahl von 0 hoch, sobald sie zu sehen ist („100 %“, „12“, „3 Fächer“). Anderes („1:1“) bleibt stehen. */
function Zahl({ wert, hochzaehlen }: { wert: string; hochzaehlen: boolean }) {
  const ref = useRef<HTMLSpanElement>(null)
  const zuSehen = useInView(ref, { once: true, amount: 0.6 })
  const ruhig = useWenigerBewegung()
  const teile = /^(\D*?)(\d{1,6})(\D*)$/.exec(wert.trim())
  const endwert = teile ? Number(teile[2]) : 0
  const zaehlt = hochzaehlen && !ruhig && !!teile && endwert > 0
  const [stand, setStand] = useState<number | null>(null)
  useEffect(() => {
    if (!zaehlt || !zuSehen) return
    const lauf = animate(0, endwert, { duration: 1.1, ease: "easeOut", onUpdate: (v) => setStand(Math.round(v)) })
    return () => lauf.stop()
  }, [zaehlt, zuSehen, endwert])
  return (
    <span ref={ref} className="tabular-nums">
      {zaehlt && teile ? `${teile[1]}${stand ?? 0}${teile[3]}` : wert}
    </span>
  )
}

const toene = {
  info: { icon: Info, klasse: "bg-himmel/60", symbol: "text-auf-himmel" },
  achtung: { icon: TriangleAlert, klasse: "bg-butter/70", symbol: "text-auf-butter" },
  gut: { icon: CircleCheck, klasse: "bg-minze/60", symbol: "text-auf-minze" },
  datenschutz: { icon: ShieldCheck, klasse: "bg-lila/60", symbol: "text-auf-lila" },
} as const

function Inhalt({ b }: { b: SeitenBlock }) {
  const farbig = aufFarbe(b.stil)
  switch (b.art) {
    case "ueberschrift":
      return b.stufe === 2 ? (
        <h2 className="font-heading text-h2">
          <Zeile text={b.text} aufFarbe={farbig} />
        </h2>
      ) : (
        <h3 className="font-heading text-h3">
          <Zeile text={b.text} aufFarbe={farbig} />
        </h3>
      )
    case "text":
      return (
        <p className="text-body leading-[1.65]">
          <Zeile text={b.text} aufFarbe={farbig} />
        </p>
      )
    case "liste": {
      if (b.form === "karten")
        return (
          <ul className={cn("grid w-full grid-cols-1 gap-3 text-left @md:grid-cols-2", b.punkte.length % 3 === 0 && "@5xl:grid-cols-3")}>
            {b.punkte.map((p, i) => {
              const { titel, text } = kartenTeile(p)
              return (
                <li
                  key={i}
                  data-neigung=""
                  className={cn("grid grid-cols-1 content-start gap-1 rounded-tile p-4 pb-5 shadow-[inset_0_-3px_0_rgb(34_48_63/0.07)]", b.punkte.length % 3 ? "@md:last:odd:col-span-2" : "@md:@max-5xl:last:odd:col-span-2", pastell[kartenReihe[i % kartenReihe.length]])}
                >
                  {titel ? <p className="font-heading text-h3">{titel}</p> : null}
                  <p className="text-small leading-normal text-foreground">
                    <Zeile text={text} />
                  </p>
                </li>
              )
            })}
          </ul>
        )
      if (b.form === "nummern")
        return (
          <ol className="grid w-full grid-cols-1 text-left">
            {/* Schritte an einer Linie: So liest man sie als Weg, nicht als Aufzählung */}
            {b.punkte.map((p, i) => (
              <li key={i} className="group/schritt relative flex items-start gap-3.5 pb-4 last:pb-0">
                <span aria-hidden="true" className={cn("absolute top-9 bottom-0 left-[1.0625rem] w-0.5 rounded-full group-last/schritt:hidden", farbig ? "bg-current/25" : "bg-linie")} />
                <span aria-hidden="true" className={cn("flex size-9 shrink-0 items-center justify-center rounded-[11px] font-heading text-[1.0625rem] font-extrabold tabular-nums", farbig ? "bg-current/20" : "knete springt-auf bg-marke-hell text-marke-tief")}>
                  {i + 1}
                </span>
                <span className="min-w-0 pt-1.5 leading-[1.6]">
                  <span className="sr-only">{i + 1}. </span>
                  <Zeile text={p} aufFarbe={farbig} />
                </span>
              </li>
            ))}
          </ol>
        )
      return (
        <ul className="grid w-full grid-cols-1 gap-2.5 text-left">
          {b.punkte.map((p, i) => (
            <li key={i} className="flex items-start gap-3">
              <span
                aria-hidden="true"
                className={cn(
                  "mt-0.5 flex shrink-0 items-center justify-center font-bold",
                  b.form === "punkte" ? "mt-2.5 size-2 rounded-full" : "size-6 rounded-[8px]",
                  farbig ? "bg-current/20" : b.form === "punkte" ? "bg-marke" : "bg-marke-hell text-marke-tief"
                )}
              >
                {b.form === "haken" ? <Check className="size-4" /> : null}
              </span>
              <span className="min-w-0 leading-[1.6]">
                <Zeile text={p} aufFarbe={farbig} />
              </span>
            </li>
          ))}
        </ul>
      )
    }
    case "hinweis": {
      const t = toene[b.ton]
      return (
        <div className={cn("flex w-full gap-3 rounded-tile p-4 text-left", t.klasse)}>
          <t.icon className={cn("mt-0.5 size-5 shrink-0", t.symbol)} aria-hidden="true" />
          <div className="grid grid-cols-1 gap-1">
            {b.titel ? <p className="font-bold">{b.titel}</p> : null}
            <p className="leading-[1.6]">
              <Zeile text={b.text} />
            </p>
          </div>
        </div>
      )
    }
    case "knopf": {
      const variante = b.form === "akzent" ? "cta" : b.form === "umriss" ? "outline" : b.form === "leise" ? "ghost" : "default"
      const href = sichererLink(b.href)
      const knopf = (inhalt: ReactNode) => (
        <motion.span whileTap={{ scale: 0.96 }} className="inline-flex">
          <Button asChild={!!href} size={b.gross ? "xl" : "lg"} variant={variante} disabled={!href}>
            {inhalt}
          </Button>
        </motion.span>
      )
      if (!href) return knopf(b.text)
      return knopf(
        href.startsWith("/") ? (
          <Link href={href}>{b.text}</Link>
        ) : (
          <a href={href} target="_blank" rel="noreferrer">
            {b.text}
          </a>
        )
      )
    }
    case "zahlen":
      return (
        // Spalten nach der Breite der Seite selbst (nicht des Fensters): So stimmt auch die schmale Handy-Vorschau im Editor
        <ul className={cn("grid w-full grid-cols-1 gap-klein", b.kacheln.length >= 3 ? "@md:grid-cols-3" : b.kacheln.length === 2 ? "@sm:grid-cols-2" : "")}>
          {b.kacheln.map((k, i) => (
            <motion.li
              key={i}
              whileHover={{ y: -4, rotate: i % 2 ? 0.8 : -0.8 }}
              transition={{ type: "spring", stiffness: 320, damping: 18 }}
              className={cn(
                "grid grid-cols-1 gap-1 text-left",
                b.form === "kachel" ? "rounded-tile bg-card p-5 shadow-[0_5px_0_var(--ds-linie),0_14px_28px_rgb(34_48_63/0.06)] ring-1 ring-linie" : "rounded-tile p-5 dark:bg-vertieft dark:text-foreground",
                b.form === "gross" && kachelFarbe[k.farbe],
                // Drei und mehr untereinander (schmal): Zahl links, Erklärung rechts, sonst wird die Reihe sehr hoch
                b.kacheln.length >= 3 && "@max-md:grid-cols-[minmax(5.5rem,auto)_minmax(0,1fr)] @max-md:items-center @max-md:gap-x-4 @max-md:py-4"
              )}
            >
              <span className={cn("font-heading text-h1 leading-none whitespace-nowrap @2xl:text-display", b.form === "kachel" && "text-marke-tief")}>
                <Zahl wert={k.wert} hochzaehlen={b.hochzaehlen} />
              </span>
              <span className={cn("text-small", b.form === "kachel" && "text-muted-foreground")}>{k.text}</span>
            </motion.li>
          ))}
        </ul>
      )
    case "bild":
      if (!b.daten) return null
      return (
        // Hochgeladene Bilder liegen als data:-Adresse vor: next/image kann damit nichts anfangen
        // eslint-disable-next-line @next/next/no-img-element
        <img src={b.daten} alt={b.alt} className={cn("h-auto max-w-full", b.form === "rund" ? "aspect-square w-48 rounded-full object-cover" : b.form === "breit" ? "aspect-[21/9] w-full rounded-card object-cover" : "rounded-card")} />
      )
    case "zitat":
      return (
        <figure className="grid grid-cols-1 gap-2">
          <Quote className={cn("size-8", farbig ? "opacity-70" : "text-marke", b.stil.ausrichtung === "mitte" && "mx-auto")} aria-hidden="true" />
          <blockquote className="font-heading text-h2 leading-snug">
            <Zeile text={b.text} aufFarbe={farbig} />
          </blockquote>
          {b.von ? <figcaption className={cn("text-small", !farbig && "text-muted-foreground")}>{b.von}</figcaption> : null}
        </figure>
      )
    case "trenner":
      if (b.form === "band") return <ChsBand className="mx-auto my-3 w-28!" />
      if (b.form === "punkte")
        return (
          <div aria-hidden="true" className="my-3 flex justify-center gap-2.5">
            {["bg-(--chs-tuerkis)", "bg-(--chs-rot)", "bg-(--chs-orange)"].map((f) => (
              <span key={f} className={cn("size-2 rounded-full", f)} />
            ))}
          </div>
        )
      if (b.form === "welle")
        return (
          <svg aria-hidden="true" viewBox="0 0 240 12" preserveAspectRatio="none" className="my-3 h-3 w-full text-linie">
            <path d="M0 6 Q10 0 20 6 T40 6 T60 6 T80 6 T100 6 T120 6 T140 6 T160 6 T180 6 T200 6 T220 6 T240 6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
          </svg>
        )
      return <hr className="my-3 border-linie" />
  }
}

// ---------------------------------------------------------------------------
// Die ganze Seite
// ---------------------------------------------------------------------------

const seitenFlaeche: Record<EigeneSeite["flaeche"], string> = {
  kein: "",
  punkte: "rounded-band bg-[radial-gradient(var(--ds-linie)_1.5px,transparent_1.5px)] [background-size:22px_22px] p-4 md:p-8",
  verlauf: "rounded-band bg-[linear-gradient(180deg,var(--ds-primaer-hell),transparent_55%)] p-4 md:p-8",
  wellen: "rounded-band bg-[repeating-radial-gradient(circle_at_50%_-20%,transparent_0,transparent_38px,var(--ds-linie)_39px,transparent_41px)] p-4 md:p-8",
}

/** Schmaler Balken oben am Fenster: füllt sich, je weiter man liest */
function LeseBalken() {
  const { scrollYProgress } = useScroll()
  const scaleX = useSpring(scrollYProgress, { stiffness: 160, damping: 28 })
  return <motion.div aria-hidden="true" style={{ scaleX }} className="nicht-drucken fixed inset-x-0 top-0 z-40 h-1 origin-left bg-[linear-gradient(90deg,var(--chs-tuerkis),var(--chs-orange),var(--chs-rot))]" />
}

type Ueberschrift = Extract<SeitenBlock, { art: "ueberschrift" }>

/** Standard-Modus: Jede große Überschrift beginnt ein neues Kapitel */
function kapitelVon(bloecke: SeitenBlock[]) {
  const kapitel: { titel?: Ueberschrift; bloecke: SeitenBlock[] }[] = []
  for (const b of bloecke) {
    if (b.art === "ueberschrift" && b.stufe === 2) kapitel.push({ titel: b, bloecke: [] })
    else if (kapitel.length) kapitel[kapitel.length - 1].bloecke.push(b)
    else kapitel.push({ bloecke: [b] })
  }
  return kapitel
}

/** Der Text des Standard-Modus als ein Blatt: links das Kapitel, rechts, was dazu gilt (am Handy untereinander) */
function Blatt({ bloecke, vorschau }: { bloecke: SeitenBlock[]; vorschau?: boolean }) {
  return (
    <div className="grid grid-cols-1 divide-y divide-linie/70 rounded-band bg-card px-5 shadow-weich ring-1 ring-linie/70 @2xl:px-8">
      {kapitelVon(bloecke).map((k, i) => (
        <section key={k.titel?.id ?? i} className="grid grid-cols-1 gap-x-8 gap-y-2 py-5 @2xl:py-7 @3xl:grid-cols-[13rem_minmax(0,1fr)]">
          {k.titel ? (
            <Huelle stil={k.titel.stil} vorschau={vorschau}>
              <Inhalt b={k.titel} />
            </Huelle>
          ) : null}
          <div className={cn("grid min-w-0 grid-cols-1 content-start gap-2", !k.titel && "@3xl:col-span-2")}>
            {k.bloecke.map((b) => (
              <Huelle key={b.id} stil={b.stil} vorschau={vorschau}>
                <Inhalt b={b} />
              </Huelle>
            ))}
          </div>
        </section>
      ))}
    </div>
  )
}

/**
 * Die Bausteine einer Seite. `vorschau`: im Editor, dann spielen die Animationen sofort ab, und Lesebalken und
 * Mitwandern (beide hängen am Scrollen des Fensters) bleiben weg.
 */
export function SeitenAnsicht({ seite, vorschau }: { seite: EigeneSeite; vorschau?: boolean }) {
  const bloecke = bloeckeVon(seite)
  return (
    <>
      {seite.fortschritt && !vorschau ? <LeseBalken /> : null}
      <div className={cn("@container grid grid-cols-1 gap-2", seitenFlaeche[seite.flaeche])}>
        {seite.modus === "standard" ? (
          bloecke.length ? <Blatt bloecke={bloecke} vorschau={vorschau} /> : null
        ) : (
          bloecke.map((b) =>
            b.art === "bild" && !b.daten ? null : (
              <Huelle key={b.id} stil={b.stil} vorschau={vorschau}>
                <Inhalt b={b} />
              </Huelle>
            )
          )
        )}
      </div>
    </>
  )
}
