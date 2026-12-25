"use client"

// Experten-Einstellungen des Erscheinungsbilds: Vorlagen (Halloween, Winter …), Farben im Detail, Schrift und Form,
// Dekoration, Design teilen. Alles ändert nur den Entwurf; gespeichert wird erst mit „Übernehmen“.

import { useId, useState, useSyncExternalStore } from "react"
import { AnimatePresence, motion, useSpring } from "motion/react"
import { Ban, Check, CircleAlert, CircleCheck, Moon, RotateCcw, Wand2 } from "lucide-react"

import { Schalter, SchalterZeile, Segmente } from "@/components/bausteine"
import { FarbEingabe } from "@/components/erscheinungsbild/farbwahl"
import { DekoSymbol, dekoInfo } from "@/components/erscheinungsbild/girlande"
import { DesignTeilen } from "@/components/erscheinungsbild/teilen"
import { VorlagenBild } from "@/components/erscheinungsbild/vorschau"
import { Button } from "@/components/ui/button"
import { useWenigerBewegung } from "@/hooks/use-weniger-bewegung"
import {
  aufraeumen,
  dekoArten,
  effektiveWerte,
  farbRollenName,
  kontrastText,
  passendeVorlage,
  titelSchriftInfo,
  titelSchriften,
  vorlagen,
  type Aussehen,
  type AussehenBasis,
  type AussehenExperte,
  type FarbRolle,
  type KnopfArt,
  type Pruefung,
  type SchattenArt,
  type Vorlage,
} from "@/lib/design-vorlagen"
import { cn } from "@/lib/utils"

type Props = {
  a: Aussehen
  basis: AussehenBasis
  /** Entwurf ändern (auf dem jeweils letzten Stand aufbauen) */
  aendern: (f: (alt: Aussehen) => Aussehen) => void
  /** Weicht der Entwurf vom gespeicherten Aussehen ab? */
  geaendert: boolean
  mitSchrift: boolean
  onMitSchrift: (an: boolean) => void
  onVorlage: (v: Vorlage) => void
  heute: string
}

const rollenText: Record<FarbRolle, string> = {
  tinte: "Fließtext und Überschriften",
  gedaempft: "Erklärungen, Zeiten, Nebensachen",
  papier: "Grund hinter allen Karten",
  karte: "Karten, Fenster und Menüs",
  vertieft: "Felder, Chips und Kästen in Karten",
  linie: "Rahmen und Trennlinien",
  seitenleiste: "Menü links. Bleibt dunkel, die Schrift darauf ist weiß.",
  seitenleisteAkzent: "Streifen am offenen Menüpunkt",
}

const gruppen: { titel: string; text: string; rollen: FarbRolle[] }[] = [
  { titel: "Schrift", text: "Nur wenn ihr wollt: Standard ist Tinte, ein dunkles Blau.", rollen: ["tinte", "gedaempft"] },
  { titel: "Flächen", text: "Grund, Karten, vertiefte Flächen und Linien.", rollen: ["papier", "karte", "vertieft", "linie"] },
  { titel: "Seitenleiste", text: "Das dunkle Menü links, am Handy das ausklappbare Menü.", rollen: ["seitenleiste", "seitenleisteAkzent"] },
]

// Gibt es am Gerät eine runde Schrift? (Apple ja, Windows nur mit Office.) Gemessen wird die Breite eines Probetexts:
// Ist sie gleich wie mit der Ersatzschrift, fehlt die Schrift. Einmal je Seite gerechnet, auf dem Server „ja“.
let rundeSchrift: boolean | null = null
function rundeSchriftDa() {
  if (rundeSchrift !== null) return rundeSchrift
  const c = document.createElement("canvas").getContext("2d")
  if (!c) return (rundeSchrift = true)
  const breite = (font: string) => {
    c.font = font
    return c.measureText("Ag Überschrift 0123 Wm").width
  }
  const ersatz = [breite("700 40px monospace"), breite("700 40px serif")]
  rundeSchrift = ["ui-rounded", '"SF Pro Rounded"', '"Arial Rounded MT Bold"', '"Varela Round"'].some((f) => breite(`700 40px ${f}, monospace`) !== ersatz[0] || breite(`700 40px ${f}, serif`) !== ersatz[1])
  return rundeSchrift
}
const nieAendern = () => () => {}
function useRundeSchrift() {
  return useSyncExternalStore(nieAendern, rundeSchriftDa, () => true)
}

/** Eine Farbe in den Experten-Einstellungen ändern. Die dunkle Fassung wird dann wieder passend abgeleitet. */
function mitFarbe(a: Aussehen, rolle: FarbRolle, wert: string | null, basis: AussehenBasis): Aussehen {
  const x: AussehenExperte = a.experte ?? {}
  const hell = { ...x.hell }
  const dunkel = { ...x.dunkel }
  if (wert) hell[rolle] = wert
  else delete hell[rolle]
  delete dunkel[rolle]
  return aufraeumen({ ...a, experte: { ...x, hell, dunkel } }, basis)
}

function mitExperte(a: Aussehen, teil: Partial<AussehenExperte>, basis: AussehenBasis): Aussehen {
  return aufraeumen({ ...a, experte: { ...a.experte, ...teil } }, basis)
}

export function ExpertenBereich({ a, basis, aendern, geaendert, mitSchrift, onMitSchrift, onVorlage, heute }: Props) {
  const schriftId = useId()
  const rundDa = useRundeSchrift()
  const x = a.experte
  const passend = passendeVorlage(a, basis)
  const werte = effektiveWerte(a, basis)
  const vorlageAktiv = passend?.id ?? null
  const angepasst = !passend && x?.vorlage ? x.vorlage : null

  return (
    <div className="@container grid grid-cols-1 gap-8 pt-2">
      {/* --- Vorlagen --- */}
      <Abschnitt titel="Vorlagen" text="Ein Klick setzt Farben, Schrift und Dekoration auf einmal. Danach lässt sich alles einzeln anpassen.">
        <ul className="grid grid-cols-2 gap-3 @lg:grid-cols-3 @xl:grid-cols-4">
          {vorlagen.map((v) => (
            <li key={v.id} className="grid">
              <VorlagenKarte vorlage={v} basis={basis} mitSchrift={mitSchrift} aktiv={vorlageAktiv === v.id} angepasst={angepasst === v.id} onWaehlen={() => onVorlage(v)} />
            </li>
          ))}
        </ul>
        <div className="rounded-tile bg-vertieft/60 p-3 @lg:p-4">
          <SchalterZeile
            titel="Schriftfarbe der Vorlage übernehmen"
            text="Aus: Die Schrift bleibt in der gewohnten Farbe. An: Die Vorlage färbt auch die Schrift, zum Beispiel bei Halloween tiefes Lila und im Dunkeln Kürbis-Creme. Bei „Hoher Kontrast“ gehört die kräftige Schrift immer dazu."
            an={mitSchrift}
            onChange={onMitSchrift}
          />
        </div>
      </Abschnitt>

      {/* --- Farben im Detail --- */}
      <Abschnitt titel="Farben im Detail" text="Schalter an, Farbe wählen. Für den dunklen Modus rechnet die App passende dunkle Töne selbst aus.">
        <div className="grid grid-cols-1 gap-6">
          {gruppen.map((g) => (
            <div key={g.titel} className="grid grid-cols-1 gap-2.5">
              <p className="grid gap-0.5">
                <span className="text-label text-muted-foreground uppercase">{g.titel}</span>
                <span className="text-xs text-muted-foreground">{g.text}</span>
              </p>
              <ul className="grid grid-cols-1 gap-2.5 @xl:grid-cols-2">
                {g.rollen.map((rolle) => (
                  <li key={rolle} className="grid">
                    <FarbZeile
                      rolle={rolle}
                      eigen={!!x?.hell?.[rolle]}
                      dunkelEigen={!!x?.dunkel?.[rolle]}
                      hell={werte.hell[rolle]}
                      dunkel={werte.dunkel[rolle]}
                      onWert={(w) => aendern((alt) => mitFarbe(alt, rolle, w, basis))}
                    />
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </Abschnitt>

      {/* --- Schrift und Form --- */}
      <Abschnitt titel="Schrift und Form" text="Nur Schriften, die bei der App liegen oder auf jedem Gerät sind. Es wird nichts von fremden Servern geladen.">
        <div className="grid grid-cols-1 gap-2">
          <span className="text-label text-muted-foreground uppercase" id={schriftId}>
            Überschriften
          </span>
          <div role="group" aria-labelledby={schriftId} className="grid grid-cols-2 gap-2 @lg:grid-cols-3 @3xl:grid-cols-5">
            {titelSchriften.map((s) => {
              const an = (x?.titelSchrift ?? "opensans") === s
              const info = titelSchriftInfo[s]
              return (
                <button
                  key={s}
                  type="button"
                  aria-pressed={an}
                  onClick={() => aendern((alt) => mitExperte(alt, { titelSchrift: s }, basis))}
                  className={cn(
                    "grid min-h-20 content-start gap-0.5 rounded-tile bg-card p-3 text-left ring-1 ring-linie transition-[box-shadow,background-color] outline-none hover:bg-vertieft/50 focus-visible:ring-3 focus-visible:ring-ring/50",
                    an && "bg-marke-hell/60 ring-2 ring-marke hover:bg-marke-hell/60"
                  )}
                >
                  <span className="text-[1.6rem] leading-8 font-extrabold" style={{ fontFamily: info.stapel }} aria-hidden="true">
                    Ag
                  </span>
                  <span className="flex items-center gap-1 text-small font-bold">
                    {info.name}
                    {s === "opensans" ? <span className="font-medium text-muted-foreground">(Standard)</span> : null}
                  </span>
                  <span className="text-xs text-muted-foreground">{s === "rund" && !rundDa ? "Fehlt auf diesem Gerät, hier erscheint Jakarta" : info.text}</span>
                </button>
              )
            })}
          </div>
        </div>
        <div className="grid grid-cols-1 gap-5 @xl:grid-cols-2">
          <div className="grid grid-cols-1 content-start gap-2">
            <span className="text-label text-muted-foreground uppercase">Schatten</span>
            <Segmente<SchattenArt>
              label="Schatten unter Karten"
              werte={[
                { key: "weich", label: "Weich" },
                { key: "flach", label: "Flach" },
                { key: "kraeftig", label: "Kräftig" },
              ]}
              aktiv={x?.schatten ?? "weich"}
              onChange={(schatten) => aendern((alt) => mitExperte(alt, { schatten }, basis))}
            />
          </div>
          <div className="grid grid-cols-1 content-start gap-2">
            <span className="text-label text-muted-foreground uppercase">Knöpfe</span>
            <Segmente<KnopfArt>
              label="Form der Knöpfe"
              werte={[
                { key: "3d", label: "3D mit Kante" },
                { key: "flach", label: "Flach" },
              ]}
              aktiv={x?.knoepfe ?? "3d"}
              onChange={(knoepfe) => aendern((alt) => mitExperte(alt, { knoepfe }, basis))}
            />
          </div>
        </div>
      </Abschnitt>

      {/* --- Dekoration --- */}
      <Abschnitt titel="Dekoration" text="Eine Girlande oben an der Kopfzeile, die mitschwingt, wenn die Maus vorbeifährt. Dahinter leises Wetter: Schnee, Laub oder Blüten, nie über Inhalten. Bei „Weniger Bewegung“ am Gerät hängt sie still und das Wetter bleibt aus.">
        <div role="group" aria-label="Dekoration" className="grid grid-cols-2 gap-2 @lg:grid-cols-3 @3xl:grid-cols-6">
          {dekoArten.map((d) => {
            const an = (x?.deko ?? "keine") === d
            const info = d === "keine" ? null : dekoInfo[d]
            return (
              <button
                key={d}
                type="button"
                aria-pressed={an}
                data-tipp={info?.text ?? "Keine Dekoration"}
                onClick={() => aendern((alt) => mitExperte(alt, { deko: d }, basis))}
                className={cn(
                  "flex min-h-14 items-center gap-2.5 rounded-tile bg-card px-3 py-2 text-left ring-1 ring-linie transition-[box-shadow,background-color] outline-none hover:bg-vertieft/50 focus-visible:ring-3 focus-visible:ring-ring/50",
                  an && "bg-marke-hell/60 ring-2 ring-marke hover:bg-marke-hell/60"
                )}
              >
                <span className="flex size-8 shrink-0 items-center justify-center rounded-[9px] bg-vertieft">
                  {d === "keine" ? <Ban className="size-4 text-muted-foreground" aria-hidden="true" /> : <DekoSymbol art={d} className="size-6" />}
                </span>
                <span className="text-small font-bold">{info?.name ?? "Keine"}</span>
              </button>
            )
          })}
        </div>
      </Abschnitt>

      {/* --- Teilen --- */}
      <Abschnitt titel="Design teilen" text="Als Datei sichern oder an eine andere Schule weitergeben. Eingelesen wird nur in den Entwurf.">
        <DesignTeilen a={a} basis={basis} geaendert={geaendert} heute={heute} vorlageName={vorlagen.find((v) => v.id === (passend?.id ?? x?.vorlage))?.name} onEinlesen={(neu) => aendern(() => neu)} />
      </Abschnitt>

      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-linie pt-5">
        <p className="text-small text-muted-foreground">Zurück zum Aussehen, mit dem die App kommt: CHS-Türkis, CHS-Orange, 10 px Rundung, ohne Dekoration.</p>
        <Button type="button" variant="outline" onClick={() => aendern(() => ({ ...basis }))}>
          <RotateCcw />
          Alles auf Standard
        </Button>
      </div>
    </div>
  )
}

function Abschnitt({ titel, text, children }: { titel: string; text: string; children: React.ReactNode }) {
  return (
    <section className="grid grid-cols-1 gap-4 border-t border-linie pt-6 first:border-t-0 first:pt-0">
      <div className="grid grid-cols-1 gap-0.5">
        <h3 className="font-heading text-h3">{titel}</h3>
        <p className="text-small text-muted-foreground">{text}</p>
      </div>
      {children}
    </section>
  )
}

// ===== KI START: Vorlagen-Karte kippt in 3D =====
// Die Karte neigt sich mit Federn zur Maus hin (wie ein Kärtchen, das man in der Hand dreht) und schnappt beim
// Verlassen zurück. Gewählt: Häkchen springt mit Drehung herein. „Weniger Bewegung“ und Touch: kein Kippen.
function VorlagenKarte({ vorlage, basis, mitSchrift, aktiv, angepasst, onWaehlen }: { vorlage: Vorlage; basis: AussehenBasis; mitSchrift: boolean; aktiv: boolean; angepasst: boolean; onWaehlen: () => void }) {
  const ruhig = useWenigerBewegung()
  const kippX = useSpring(0, { stiffness: 320, damping: 22 })
  const kippY = useSpring(0, { stiffness: 320, damping: 22 })
  return (
    <motion.button
      type="button"
      aria-pressed={aktiv}
      aria-label={`Vorlage ${vorlage.name}: ${vorlage.text}${aktiv ? " (gewählt)" : angepasst ? " (gewählt und angepasst)" : ""}`}
      onClick={onWaehlen}
      onPointerMove={(ev) => {
        if (ruhig || ev.pointerType !== "mouse") return
        const r = ev.currentTarget.getBoundingClientRect()
        kippY.set(((ev.clientX - r.left) / r.width - 0.5) * 14)
        kippX.set(-((ev.clientY - r.top) / r.height - 0.5) * 12)
      }}
      onPointerLeave={() => {
        kippX.set(0)
        kippY.set(0)
      }}
      whileTap={ruhig ? undefined : { scale: 0.96 }}
      style={{ rotateX: kippX, rotateY: kippY, transformPerspective: 700 }}
      className={cn(
        "relative grid content-start gap-2 rounded-tile bg-card p-2.5 text-left shadow-[0_3px_0_var(--ds-linie)] ring-1 ring-linie transition-shadow outline-none hover:shadow-[0_4px_0_var(--ds-linie),0_14px_26px_rgb(34_48_63/0.1)] focus-visible:ring-3 focus-visible:ring-ring/50",
        aktiv && "ring-2 ring-marke"
      )}
    >
      <VorlagenBild vorlage={vorlage} basis={basis} mitSchrift={mitSchrift} />
      <span className="grid gap-0.5 px-0.5">
        <span className="flex flex-wrap items-center gap-1.5 text-small font-bold">
          {vorlage.name}
          {angepasst ? <span className="rounded-[6px] bg-vertieft px-1.5 py-px text-[0.68rem] font-bold text-muted-foreground">angepasst</span> : null}
        </span>
        <span className="text-xs leading-snug text-muted-foreground">{vorlage.text}</span>
      </span>
      <AnimatePresence>
        {aktiv || angepasst ? (
          <motion.span
            key="haken"
            initial={ruhig ? { opacity: 0 } : { scale: 0, rotate: -40 }}
            animate={ruhig ? { opacity: 1 } : { scale: 1, rotate: 0 }}
            exit={ruhig ? { opacity: 0 } : { scale: 0, rotate: 20 }}
            transition={{ type: "spring", stiffness: 520, damping: 20 }}
            className={cn("absolute -top-2 -right-2 flex size-7 items-center justify-center rounded-[9px] shadow-[0_2px_0_rgb(0_0_0/0.2)]", aktiv ? "bg-marke text-primary-foreground" : "bg-vertieft text-muted-foreground ring-1 ring-linie")}
            aria-hidden="true"
          >
            <Check className="size-4" strokeWidth={3} />
          </motion.span>
        ) : null}
      </AnimatePresence>
    </motion.button>
  )
}
// ===== KI ENDE: Vorlagen-Karte kippt in 3D =====

/** Eine Farbe im Detail: Schalter „eigene Farbe“, Farbfeld, Hex-Code und die dunkle Fassung zum Ansehen */
function FarbZeile({ rolle, eigen, dunkelEigen, hell, dunkel, onWert }: { rolle: FarbRolle; eigen: boolean; dunkelEigen: boolean; hell: string; dunkel: string; onWert: (w: string | null) => void }) {
  const name = farbRollenName[rolle]
  const dunkelText = dunkelEigen ? "aus der Vorlage" : eigen ? "automatisch passend" : "Standard"
  return (
    <div className={cn("grid h-full grid-cols-1 content-start gap-2.5 rounded-tile p-3 ring-1 transition-colors", eigen ? "bg-card ring-linie" : "bg-vertieft/50 ring-transparent")}>
      <div className="flex items-start justify-between gap-3">
        <span className="grid gap-0.5">
          <span className="font-bold">{name}</span>
          <span className="text-xs text-muted-foreground">{rollenText[rolle]}</span>
        </span>
        <Schalter an={eigen} label={`Eigene Farbe: ${name}`} onChange={(an) => onWert(an ? hell : null)} />
      </div>
      {eigen ? (
        <FarbEingabe label={name} wert={hell} onChange={(w) => onWert(w)} />
      ) : (
        <span className="flex h-10 items-center gap-2 text-small text-muted-foreground">
          <span className="size-6 rounded-[7px] ring-1 ring-black/10 dark:ring-white/15" style={{ background: hell }} aria-hidden="true" />
          Standard ({hell})
        </span>
      )}
      <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
        <Moon className="size-3.5" aria-hidden="true" />
        Dunkel:
        <span className="size-3.5 rounded-[4px] ring-1 ring-black/15 dark:ring-white/20" style={{ background: dunkel }} aria-hidden="true" />
        <span className="font-mono">{dunkel}</span>· {dunkelText}
      </span>
    </div>
  )
}

/** So viele Stellen zeigt die Liste, bevor sie einklappt (der Rest auf Wunsch) */
const KURZE_LISTE = 4

/**
 * Zusammenfassung der Lesbarkeit: was zu wenig Kontrast hat, mit Reparatur; auf Wunsch alle Prüfungen als Tabelle.
 * „Alle passend machen“ steht gleich unter der Zusammenfassung, damit er auch bei vielen Stellen sofort erreichbar ist.
 */
export function Lesbarkeit({ pruefungen, onBeheben, onAlleBeheben }: { pruefungen: Pruefung[]; onBeheben: (id: string) => void; onAlleBeheben: () => void }) {
  const [alle, setAlle] = useState(false)
  const [ganzeListe, setGanzeListe] = useState(false)
  const probleme = pruefungen.filter((p) => !p.ok)
  const behebbar = probleme.filter((p) => p.behebbar)
  const titel = [...new Set(pruefungen.map((p) => p.titel))]
  const sichtbar = ganzeListe ? probleme : probleme.slice(0, KURZE_LISTE)
  const modusText = (m: Pruefung["modus"]) => (m === "hell" ? "Hell" : "Dunkel")
  return (
    <section aria-label="Lesbarkeit" className="grid grid-cols-1 gap-2.5 rounded-tile bg-vertieft/60 p-3">
      <span className="text-label text-muted-foreground uppercase">Lesbarkeit</span>
      <div className="grid grid-cols-1 gap-2">
        {/* Angesagt wird nur diese Zeile, nicht die ganze Liste bei jeder Bewegung im Farbfeld */}
        <p aria-live="polite" className="flex items-start gap-2 text-small font-bold">
          {probleme.length === 0 ? (
            <>
              <CircleCheck className="mt-0.5 size-4 shrink-0 text-gut-text" aria-hidden="true" />
              Alles gut lesbar, hell und dunkel.
            </>
          ) : (
            <>
              <CircleAlert className="mt-0.5 size-4 shrink-0 text-achtung-text" aria-hidden="true" />
              {probleme.length === 1 ? "Eine Stelle hat zu wenig Kontrast." : `${probleme.length} Stellen haben zu wenig Kontrast.`}
            </>
          )}
        </p>
        {behebbar.length > 1 ? (
          <Button type="button" size="sm" className="h-10 w-fit" onClick={onAlleBeheben}>
            <Wand2 />
            Alle passend machen
          </Button>
        ) : null}
        {probleme.length ? (
          <ul className="grid grid-cols-1 gap-1.5">
            {sichtbar.map((p) => (
              <li key={p.id} className="flex items-center justify-between gap-2 rounded-[10px] bg-card px-2.5 py-1.5 text-small">
                <span className="min-w-0">
                  {p.titel}
                  <span className="block text-xs text-muted-foreground">
                    {modusText(p.modus)} · {kontrastText(p.verhaeltnis)}, nötig {kontrastText(p.minimum)}
                    {p.behebbar ? null : " · nur von Hand (Flächen anpassen)"}
                  </span>
                </span>
                {p.behebbar ? (
                  <Button type="button" size="sm" variant="outline" className="h-10 shrink-0" onClick={() => onBeheben(p.id)}>
                    Beheben
                    <span className="sr-only">
                      : {p.titel}, {modusText(p.modus).toLowerCase()}
                    </span>
                  </Button>
                ) : null}
              </li>
            ))}
          </ul>
        ) : null}
        {probleme.length > KURZE_LISTE ? (
          <button
            type="button"
            aria-expanded={ganzeListe}
            onClick={() => setGanzeListe((o) => !o)}
            className="inline-flex min-h-10 w-fit items-center rounded-[8px] text-small font-bold text-marke-tief underline-offset-2 outline-none hover:underline focus-visible:ring-3 focus-visible:ring-ring/50"
          >
            {ganzeListe ? "Weniger zeigen" : probleme.length - KURZE_LISTE === 1 ? "Eine weitere Stelle zeigen" : `${probleme.length - KURZE_LISTE} weitere Stellen zeigen`}
          </button>
        ) : null}
      </div>
      <button type="button" aria-expanded={alle} onClick={() => setAlle((o) => !o)} className="inline-flex min-h-10 w-fit items-center rounded-[8px] text-small font-bold text-marke-tief underline-offset-2 outline-none hover:underline focus-visible:ring-3 focus-visible:ring-ring/50">
        {alle ? "Prüfungen ausblenden" : `Alle ${titel.length * 2} Prüfungen ansehen`}
      </button>
      {alle ? (
        <table className="w-full text-left text-xs">
          <thead>
            <tr className="text-muted-foreground">
              <th className="py-1 font-bold">Was</th>
              <th className="py-1 font-bold">Hell</th>
              <th className="py-1 font-bold">Dunkel</th>
            </tr>
          </thead>
          <tbody>
            {titel.map((t) => (
              <tr key={t} className="border-t border-linie/70">
                <td className="py-1.5 pr-2">{t}</td>
                {(["hell", "dunkel"] as const).map((m) => {
                  const p = pruefungen.find((q) => q.titel === t && q.modus === m)!
                  return (
                    <td key={m} className="py-1.5 whitespace-nowrap tabular-nums">
                      <span className={cn("inline-flex items-center gap-1 font-bold", p.ok ? "text-gut-text" : "text-achtung-text")}>
                        {p.ok ? <CircleCheck className="size-3.5" aria-hidden="true" /> : <CircleAlert className="size-3.5" aria-hidden="true" />}
                        {kontrastText(p.verhaeltnis)}
                        <span className="sr-only">{p.ok ? "(ausreichend)" : "(zu wenig)"}</span>
                      </span>
                    </td>
                  )
                })}
              </tr>
            ))}
          </tbody>
        </table>
      ) : null}
    </section>
  )
}
