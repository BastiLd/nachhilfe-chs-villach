"use client"

// Verwaltung → Einstellungen → Erscheinungsbild. Normal bleibt es einfach: Hauptfarbe, Akzentfarbe (auch eigene, mit
// Kontrast-Prüfung) und Rundung. Hinter „Experten-Einstellungen“ liegt der Rest: Vorlagen wie Halloween, Schrift- und
// Flächenfarben, Überschriften-Schrift, Schatten, flache Knöpfe, Dekoration, Export und Import.
// Alles ist ein Entwurf, bis „Übernehmen“ gedrückt wird; die Vorschau zeigt ihn hell oder dunkel.

import { useId, useMemo, useState, type CSSProperties } from "react"
import { AnimatePresence, motion } from "motion/react"
import { Check, ChevronDown, CircleAlert, Palette, SlidersHorizontal } from "lucide-react"
import { useTheme } from "next-themes"

import { Feld, Hinweis, Segmente } from "@/components/bausteine"
import { Panel } from "@/components/ds"
import { ExpertenBereich, Lesbarkeit } from "@/components/erscheinungsbild/experte"
import { aufklappen, aufklappFeder, einblenden, einblendZeit, Farbwahl, type SchriftPruefung } from "@/components/erscheinungsbild/farbwahl"
import { Vorschau } from "@/components/erscheinungsbild/vorschau"
import { Button } from "@/components/ui/button"
import { Regler } from "@/components/ui/regler"
import { useWenigerBewegung } from "@/hooks/use-weniger-bewegung"
import { einstellungenStandard } from "@/lib/beispiel"
import {
  allesBeheben,
  aufraeumen,
  beheben,
  effektiveWerte,
  gleichesAussehen,
  hatExperte,
  kontrastPruefungen,
  lesbarGegen,
  passendeVorlage,
  SCHRIFT_AUF_AKZENT,
  SCHRIFT_AUF_HAUPT,
  vorlageAnwenden,
  vorlagenFarbe,
  vorlagenSchrift,
  vorlagenSchriftAktiv,
  vorlageVon,
  type Aussehen,
  type Vorlage,
} from "@/lib/design-vorlagen"
import { useBereit, useDaten } from "@/lib/prototype-store"
import { cn } from "@/lib/utils"

// Jede Hauptfarbe trägt weiße Schrift mit mindestens 4,5 : 1 (so bleiben Knöpfe in jeder Wahl gut lesbar)
const hauptfarben = [
  { wert: "#007987", name: "CHS-Türkis" },
  { wert: "#1B6FD1", name: "Seeblau" },
  { wert: "#17804D", name: "Tannengrün" },
  { wert: "#C8324A", name: "Mohnrot" },
  { wert: "#B0569E", name: "Beere" },
]

// Jede Akzentfarbe trägt dunkle Schrift (Tinte) mit mindestens 4,5 : 1
const akzentfarben = [
  { wert: "#F59D15", name: "CHS-Orange" },
  { wert: "#F2B62B", name: "Honig" },
  { wert: "#4CC38A", name: "Minze" },
  { wert: "#F27BA0", name: "Himbeere" },
]

const pruefHaupt: SchriftPruefung = { schrift: SCHRIFT_AUF_HAUPT, name: "Weiße Schrift darauf", richtung: "dunkler", reparatur: "Passend abdunkeln" }
const pruefAkzent: SchriftPruefung = { schrift: SCHRIFT_AUF_AKZENT, name: "Dunkle Schrift darauf", richtung: "heller", reparatur: "Passend aufhellen" }

export function ErscheinungsbildPanel({ gespeichert: roh, marke, onSpeichern }: { gespeichert: Aussehen; marke: React.ReactNode; onSpeichern: (a: Aussehen) => void }) {
  const basis = einstellungenStandard.aussehen
  // Aufgeräumt, damit auch ein von Hand verbogener Speicher (ungültige Farbe) die Felder nicht durcheinanderbringt
  const gespeichert = useMemo(() => aufraeumen(roh, basis), [roh, basis])
  const heute = useDaten().heute
  const ruhig = useWenigerBewegung()
  const expertenId = useId()

  // Entwurf nur, solange etwas verändert ist; sonst gilt, was gespeichert ist
  const [entwurf, setEntwurf] = useState<Aussehen | null>(null)
  const a = entwurf ?? gespeichert
  const geaendert = !gleichesAussehen(a, gespeichert, basis)
  // Auf dem jeweils letzten Entwurf aufbauen: So geht auch bei zwei schnellen Klicks hintereinander keiner verloren
  const aendern = (f: (alt: Aussehen) => Aussehen) => setEntwurf((alt) => f(alt ?? gespeichert))

  const [experte, setExperte] = useState(false)
  // Schriftfarbe der Vorlage: Gilt gerade eine Vorlage, zeigt der Schalter, ob ihre Schrift im Entwurf steckt (auch nach
  // dem Neuladen, nach „Verwerfen“ und nach „Übernehmen“). Sonst merkt er sich den Wunsch für die nächste Vorlage.
  const [schriftWunsch, setSchriftWunsch] = useState(false)
  const mitSchrift = vorlagenSchriftAktiv(a, basis) ?? schriftWunsch
  const [wechsel, setWechsel] = useState(0)

  // Vorschau: folgt der App, bis jemand Hell oder Dunkel wählt (den Modus der App kennt erst der Browser)
  const [modus, setModus] = useState<"hell" | "dunkel" | null>(null)
  const { resolvedTheme } = useTheme()
  const bereit = useBereit()
  const angezeigt = modus ?? (bereit && resolvedTheme === "dark" ? "dunkel" : "hell")

  const pruefungen = useMemo(() => kontrastPruefungen(a, basis), [a, basis])
  const probleme = pruefungen.filter((p) => !p.ok)
  const passend = passendeVorlage(gespeichert, basis)
  const gespeichertVorlage = passend && passend.id !== "standard" ? vorlageVon(passend.id)?.name : null

  // Die Hauptfarbe steht auch als Schrift (Links, Zeile über Titeln): Die Kontrastzeile prüft das wie die Lesbarkeit
  const werte = useMemo(() => effektiveWerte(aufraeumen(a, basis), basis), [a, basis])
  const pruefHauptJetzt: SchriftPruefung = { ...pruefHaupt, alsSchrift: { name: "Als Schrift (Links)", gruende: [werte.hell.papier, werte.hell.karte] } }
  const hauptAusVorlage = vorlagenFarbe(a.hauptfarbe, "haupt")
  const akzentAusVorlage = vorlagenFarbe(a.akzentfarbe, "akzent")
  // Regler in der gerade gewählten Hauptfarbe. Ist sie hell, wäre die gefüllte Spur auf Weiß kaum zu sehen: Darum im
  // hellen Modus eine Fassung mit 4,5 : 1 auf Weiß; der Standard (CHS-Türkis) bleibt dabei unverändert.
  const regler = { "--regler-hell": lesbarGegen(werte.hell.primaer, ["#FFFFFF"], 4.5, "dunkler"), "--regler-dunkel": werte.dunkel.primaer } as CSSProperties

  function vorlageWaehlen(v: Vorlage) {
    setEntwurf(vorlageAnwenden(v, mitSchrift, basis))
    setWechsel((n) => n + 1)
  }

  function schriftUmschalten(an: boolean) {
    setSchriftWunsch(an)
    // Gilt gerade eine Vorlage (auch angepasst), kommt ihre Schriftfarbe sofort dazu oder wieder weg
    const v = vorlageVon(passendeVorlage(a, basis)?.id ?? a.experte?.vorlage)
    if (v?.schrift) aendern((alt) => vorlagenSchrift(alt, v, an, basis))
  }

  return (
    <Panel className="xl:col-span-2" icon={Palette} ton="himmel" title="Erscheinungsbild" description="Farben und Rundung für die ganze App. Gespeichert wird erst mit „Übernehmen“." action={marke}>
      {/* Maßgeblich ist die Breite der Karte: Erst ab genug Platz steht die Vorschau rechts daneben (und bleibt beim Scrollen stehen) */}
      <div className="@container">
        {/* Drei Teile: Grundeinstellungen, Vorschau, Experten. Am Handy in dieser Reihenfolge untereinander (die Vorschau
            steht so nah bei den Farben), am Computer die Vorschau rechts neben beiden. Die zweite Zeile nimmt übrigen
            Platz auf, damit zwischen Grundeinstellungen und Experten nie eine Lücke entsteht. */}
        <div className="grid grid-cols-1 gap-6 @3xl:grid-cols-[minmax(0,1fr)_19rem] @3xl:grid-rows-[auto_1fr] @3xl:gap-x-8 @5xl:grid-cols-[minmax(0,1fr)_22rem]">
          <div className="grid min-w-0 grid-cols-1 content-start gap-5 @3xl:col-start-1 @3xl:row-start-1">
            {/* Eigener Container: Nebeneinander nur, wenn in jeder Spalte alle sechs Felder in eine Reihe passen
                (6 × 44 px + Abstände = 304 px). Sonst rutschte „Eigene Farbe“ allein in eine zweite Zeile, z. B. am
                Laptop mit 1280 px, wo neben der Vorschau nur gut 250 px je Spalte bleiben. */}
            <div className="@container">
              <div className="grid grid-cols-1 gap-5 @min-[39.5rem]:grid-cols-2">
                <Farbwahl
                  titel="Hauptfarbe"
                  farben={hauptfarben}
                  wert={a.hauptfarbe}
                  onChange={(hauptfarbe) => aendern((alt) => ({ ...alt, hauptfarbe }))}
                  pruefung={pruefHauptJetzt}
                  vorlagenFarbe={hauptAusVorlage ? { name: hauptAusVorlage.name, vorlage: hauptAusVorlage.vorlage.name } : null}
                />
                <Farbwahl
                  titel="Akzentfarbe"
                  farben={akzentfarben}
                  wert={a.akzentfarbe}
                  onChange={(akzentfarbe) => aendern((alt) => ({ ...alt, akzentfarbe }))}
                  pruefung={pruefAkzent}
                  vorlagenFarbe={akzentAusVorlage ? { name: akzentAusVorlage.name, vorlage: akzentAusVorlage.vorlage.name } : null}
                />
              </div>
            </div>
            <Feld label={`Rundung der Ecken · ${a.radius} px`}>
              {(id) => (
                <div style={regler} className="[--regler-jetzt:var(--regler-hell)] dark:[--regler-jetzt:var(--regler-dunkel)]">
                  <Regler id={id} wert={a.radius} min={4} max={20} textWert={`${a.radius} Pixel`} farbe="var(--regler-jetzt)" onChange={(radius) => aendern((alt) => ({ ...alt, radius }))} />
                </div>
              )}
            </Feld>
            <Hinweis>
              <p>Die Vorschau zeigt das Ergebnis. Mit „Übernehmen“ sehen alle an eurer Schule die App so: Knöpfe, Markierungen, Ecken und alles aus den Experten-Einstellungen. Die Begrüßung bleibt im Standard-Aussehen.</p>
            </Hinweis>
          </div>

          {/* Vorschau (am Computer rechts, bleibt beim Scrollen sichtbar). Nie höher als der Bildschirm über der Leiste
              „Übernehmen“: Ist die Lesbarkeit lang, rollt die Spalte selbst, statt unter dem Bildrand zu verschwinden.
              Der Innenrand gibt Fokus-Ringen und der Drehung der Vorschau Platz. */}
          <div className="grid min-w-0 grid-cols-1 content-start gap-3 @3xl:sticky @3xl:top-24 @3xl:col-start-2 @3xl:row-span-2 @3xl:row-start-1 @3xl:-mx-2 @3xl:max-h-[calc(100dvh-11rem)] @3xl:self-start @3xl:overflow-x-hidden @3xl:overflow-y-auto @3xl:overscroll-contain @3xl:px-2 @3xl:pb-2 @3xl:[scrollbar-width:thin]">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-label text-muted-foreground uppercase">Vorschau</span>
              <Segmente<"hell" | "dunkel">
                label="Vorschau hell oder dunkel"
                werte={[
                  { key: "hell", label: "Hell" },
                  { key: "dunkel", label: "Dunkel" },
                ]}
                aktiv={angezeigt}
                onChange={setModus}
              />
            </div>
            <Vorschau aussehen={a} basis={basis} modus={modus} wechsel={wechsel} />
            {experte || probleme.length ? <Lesbarkeit pruefungen={pruefungen} onBeheben={(id) => aendern((alt) => beheben(alt, id, basis))} onAlleBeheben={() => aendern((alt) => allesBeheben(alt, basis))} /> : null}
          </div>

          <div className="grid min-w-0 grid-cols-1 content-start gap-5 @3xl:col-start-1 @3xl:row-start-2">
            {/* Experten-Einstellungen: bewusst zurückhaltend, aufklappbar */}
            <button
              type="button"
              aria-expanded={experte}
              aria-controls={expertenId}
              onClick={() => setExperte((o) => !o)}
              className="group flex min-h-16 w-full items-center gap-3 rounded-tile bg-vertieft/70 px-3 py-2.5 text-left transition-colors outline-none hover:bg-vertieft focus-visible:ring-3 focus-visible:ring-ring/50 sm:px-4"
            >
              <span className="flex size-10 shrink-0 items-center justify-center rounded-[11px] bg-card shadow-[0_2px_0_var(--ds-linie)] ring-1 ring-linie">
                <SlidersHorizontal className="size-[1.15rem]" aria-hidden="true" />
              </span>
              <span className="grid min-w-0 flex-1 gap-0.5">
                <span className="flex flex-wrap items-center gap-x-2 gap-y-1 font-bold">
                  Experten-Einstellungen
                  {gespeichertVorlage ? (
                    <span className="rounded-[7px] bg-marke-hell px-2 py-0.5 text-xs font-bold text-marke-tief">{gespeichertVorlage} aktiv</span>
                  ) : hatExperte(gespeichert, basis) ? (
                    <span className="rounded-[7px] bg-marke-hell px-2 py-0.5 text-xs font-bold text-marke-tief">eigene Einstellungen aktiv</span>
                  ) : null}
                </span>
                <span className="text-small text-muted-foreground">Vorlagen wie Halloween, Schrift- und Flächenfarben, Schriftart, Dekoration, Export und Import</span>
              </span>
              <motion.span animate={{ rotate: experte ? 180 : 0 }} transition={{ type: "spring", stiffness: 420, damping: 26 }} className="flex size-9 shrink-0 items-center justify-center">
                <ChevronDown className="size-5" aria-hidden="true" />
              </motion.span>
            </button>

            <AnimatePresence initial={false}>
              {experte ? (
                <motion.div key="experte" id={expertenId} {...(ruhig ? einblenden : aufklappen)} transition={ruhig ? einblendZeit : aufklappFeder}>
                  <ExpertenBereich a={a} basis={basis} aendern={aendern} geaendert={geaendert} mitSchrift={mitSchrift} onMitSchrift={schriftUmschalten} onVorlage={vorlageWaehlen} heute={heute} />
                </motion.div>
              ) : null}
            </AnimatePresence>
          </div>
        </div>

        {/* Knöpfe: Bei offenen Änderungen bleiben sie unten im Bild, auch wenn die Experten-Einstellungen lang sind */}
        {/* Am Handy: Hinweis oben, beide Knöpfe nebeneinander darunter (so bleibt die Leiste niedrig). Sie steht über der
            unteren Menüleiste samt rundem Knopf, sonst wären „Verwerfen“ und „Übernehmen“ dahinter verschwunden. */}
        <div className={cn("mt-6 grid grid-cols-1 gap-2 sm:flex sm:items-center sm:justify-end", geaendert && "sticky bottom-[calc(7rem+env(safe-area-inset-bottom))] z-20 md:bottom-3 rounded-tile bg-card/95 p-2.5 shadow-schwebend ring-1 ring-linie backdrop-blur-sm")}>
          {geaendert ? (
            <p className="flex items-center gap-2 px-1 text-small sm:mr-auto">
              {probleme.length ? <CircleAlert className="size-4 shrink-0 text-achtung-text" aria-hidden="true" /> : null}
              <span>
                <span className="font-bold">Noch nicht übernommen</span>
                {probleme.length ? <span className="text-muted-foreground"> · {probleme.length === 1 ? "eine Stelle hat zu wenig Kontrast" : `${probleme.length} Stellen haben zu wenig Kontrast`}</span> : null}
              </span>
            </p>
          ) : null}
          <div className="grid grid-cols-2 gap-2 sm:flex">
            {geaendert ? (
              <Button variant="ghost" onClick={() => setEntwurf(null)}>
                Verwerfen
              </Button>
            ) : null}
            <Button
              disabled={!geaendert}
              className={geaendert ? undefined : "col-span-2"}
              onClick={() => {
                onSpeichern(aufraeumen(a, basis))
                setEntwurf(null)
              }}
            >
              <Check />
              Übernehmen
            </Button>
          </div>
        </div>
      </div>
    </Panel>
  )
}
