"use client"

// Einstellungen der Schule. Schalter und Auswahlen speichern sofort (mit sichtbarem „Gespeichert“),
// Texte und das Erscheinungsbild erst mit ihrem Knopf.

import { useEffect, useRef, useState } from "react"
import Link from "next/link"
import { AnimatePresence, motion } from "motion/react"
import { BookOpen, FileText, ListChecks, Lock, Megaphone, Plus, School, ShieldCheck, ToggleRight, X } from "lucide-react"
import { toast } from "sonner"

import { GespeichertFahne, GespeichertMarke, useAbgang, useAdmin, useGespeichertMarke } from "@/components/admin/teile"
import { Feld, Hinweis, Schalter, SchalterZeile } from "@/components/bausteine"
import { Panel } from "@/components/ds"
import { ErscheinungsbildPanel } from "@/components/erscheinungsbild/panel"
import { StufenReihen } from "@/components/stufen-reihen"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { eigeneSchule, personVon } from "@/lib/abfragen"
import { einstellungenSpeichern } from "@/lib/aktionen"
import { fachFarbKlasse, fachFarbe, werbeKategorienAlle, werbepartner } from "@/lib/data-design"
import { kurseFreigeschaltet, werbungAn } from "@/lib/funktionen"
import type { SchulEinstellungen } from "@/lib/modell"
import { lizenzStufen } from "@/lib/prototype-store"
import { deutsch } from "@/lib/suche"
import { cn } from "@/lib/utils"

type Regeln = SchulEinstellungen["regeln"]
type Module = SchulEinstellungen["module"]
type Datenschutz = SchulEinstellungen["datenschutz"]

/** Reihenfolge für Fächer und Klassen: deutsches Alphabet, Zahlen als Zahlen */
const reihenfolge = new Intl.Collator("de", { numeric: true })

const modulTexte: { key: keyof Module; titel: string; text: string }[] = [
  { key: "foerderkurse", titel: "Förderkurse", text: "Lehrpersonen bieten Kurse an, Schülerinnen und Schüler melden sich an." },
  { key: "online", titel: "Online-Termine", text: "Nachhilfe im Session-Raum der App. Aus: nur Termine vor Ort." },
  { key: "zertifikat", titel: "Zertifikat", text: "Tutorinnen und Tutoren bekommen eine Bestätigung über ihre Stunden." },
  { key: "chat", titel: "Nachrichten", text: "Chat für Absprachen rund um Termine und Kurse." },
]

/** `als`: wer speichert. Ohne Angabe der Schuladmin; der Plattform-Admin zeigt dieselbe Seite unter seinem Namen. */
export function EinstellungenScreen({ als }: { als?: string } = {}) {
  const { d, ich: schuladmin } = useAdmin()
  const ich = als ?? schuladmin
  const e = d.einstellungen
  // Förderkurse blendet der Plattform-Admin je Schule ein (Standard: aus). Solange sie aus sind, gibt es hier nichts dazu.
  const mitKursen = kurseFreigeschaltet(d)
  const { marke, melden } = useGespeichertMarke()

  function speichern(bereich: string, teil: Partial<SchulEinstellungen>) {
    einstellungenSpeichern(teil, ich)
    melden(bereich)
  }
  const regel = (teil: Partial<Regeln>) => speichern("regeln", { regeln: { ...e.regeln, ...teil } })
  const datenschutz = (teil: Partial<Datenschutz>) => speichern("datenschutz", { datenschutz: { ...e.datenschutz, ...teil } })

  // --- Fächer und Klassen: Was noch verwendet wird, lässt sich nicht entfernen ---
  const tutoren = d.profile.filter((p) => personVon(d, p.personId)?.rollen.includes("tutor"))
  function fachGesperrt(fach: string) {
    const n = tutoren.filter((p) => p.faecher.includes(fach)).length
    if (n) return n === 1 ? "Eine Tutorin oder ein Tutor bietet dieses Fach noch an. Erst wenn es niemand mehr anbietet, kannst du es entfernen." : `${n} Tutorinnen und Tutoren bieten dieses Fach noch an. Erst wenn es niemand mehr anbietet, kannst du es entfernen.`
    if (d.kurse.some((k) => k.status === "aktiv" && k.fach === fach)) return "Zu diesem Fach läuft noch ein Förderkurs."
    return null
  }
  function klasseGesperrt(klasse: string) {
    const n = d.personen.filter((p) => p.klasse === klasse && p.status !== "deaktiviert").length
    if (n) return n === 1 ? "In dieser Klasse ist noch eine Person eingetragen." : `In dieser Klasse sind noch ${n} Schülerinnen und Schüler eingetragen.`
    if (d.kurse.some((k) => k.status === "aktiv" && k.klassen.includes(klasse))) return "Für diese Klasse läuft noch ein Förderkurs."
    return null
  }

  // --- Datenschutz-Kontakt: erst mit dem Knopf speichern (sonst ein Protokoll-Eintrag je Buchstabe) ---
  const [kontaktEntwurf, setKontaktEntwurf] = useState<string | null>(null)
  const kontakt = kontaktEntwurf ?? e.datenschutz.kontakt
  const kontaktGeaendert = kontakt.trim() !== e.datenschutz.kontakt && kontakt.trim() !== ""

  // --- Werbung ---
  const schule = eigeneSchule(d)
  const stufe = lizenzStufen[schule.lizenz]
  const werbungMoeglich = werbungAn(d) && stufe.mitWerbung && !schule.unter14
  const partner = werbepartner.filter((w) => e.werbeKategorien.includes(w.kategorie))
  const partnerAbgang = useAbgang({ opacity: 0, height: 0 })

  return (
    <div className="grid grid-cols-1 gap-gross xl:grid-cols-2">
      {/* Zwei Spalten, jede für sich: So bleibt unter der kurzen Fächer-Karte kein Loch. Am Handy stehen sie in der gewohnten Reihenfolge untereinander */}
      <div className="grid grid-cols-1 gap-gross xl:col-span-2 xl:grid-cols-2 xl:items-start">
        <div className="contents xl:grid xl:grid-cols-1 xl:gap-gross">
          <Panel className="order-1" icon={BookOpen} ton="himmel" title="Fächer" description="Was Tutorinnen und Tutoren anbieten können" action={<GespeichertMarke marke={marke} bereich="faecher" />}>
            <ListenEditor
              art="Fach"
              werte={e.faecher}
              gesperrt={fachGesperrt}
              farbe={(f) => fachFarbKlasse[fachFarbe(f)]}
              maxLaenge={40}
              platzhalter="z. B. Latein"
              bereinigen={(s) => s.charAt(0).toUpperCase() + s.slice(1)}
              onChange={(faecher) => speichern("faecher", { faecher })}
            />
          </Panel>

          <Panel className="order-3" icon={ListChecks} ton="lila" title="Regeln" description="Gelten für alle Buchungen der Schule" action={<GespeichertMarke marke={marke} bereich="regeln" />}>
            <div className="@container grid grid-cols-1 gap-5">
              <Zeile titel="Absagen sind rechtzeitig bis" text="Später zählt eine Absage als kurzfristig.">
                <Auswahl
                  label="Frist für rechtzeitige Absagen"
                  wert={String(e.regeln.absageFristStunden)}
                  optionen={[
                    ["12", "12 Stunden vorher"],
                    ["24", "24 Stunden vorher"],
                    ["48", "48 Stunden vorher"],
                  ]}
                  onChange={(v) => regel({ absageFristStunden: Number(v) as Regeln["absageFristStunden"] })}
                />
              </Zeile>
              {mitKursen ? (
                <Zeile titel="Förderkurse sichtbar ab" text="So früh sehen die gewählten Klassen einen neuen Kurs.">
                  <Auswahl
                    label="Ab wann Förderkurse sichtbar sind"
                    wert={String(e.regeln.kurseSichtbarTage)}
                    optionen={[
                      ["3", "3 Tage vorher"],
                      ["7", "7 Tage vorher"],
                      ["14", "14 Tage vorher"],
                    ]}
                    onChange={(v) => regel({ kurseSichtbarTage: Number(v) as Regeln["kurseSichtbarTage"] })}
                  />
                </Zeile>
              ) : null}
              {/* Wortlaut wie bei den Schülerinnen und Schülern (Hilfe und Absage-Dialog): dort steht dieselbe Regel */}
              <Zeile
                titel="Nach zwei kurzfristigen Absagen"
                text="Alle Schülerinnen und Schüler erfahren diese Regel vorab: in der Hilfe und bevor sie kurzfristig absagen. Niemand wird ohne Vorwarnung gesperrt."
              >
                <Auswahl
                  label="Was nach zwei kurzfristigen Absagen passiert"
                  wert={e.regeln.nachZweiMal}
                  optionen={[
                    ["hinweis", "Freundlicher Hinweis"],
                    ["gespraech", "Gespräch mit der Verwaltung"],
                  ]}
                  onChange={(v) => regel({ nachZweiMal: v as Regeln["nachZweiMal"] })}
                />
              </Zeile>
              <Zeile titel="Offene Anfragen pro Person" text="So viele Termine darf jemand gleichzeitig anfragen.">
                <Auswahl
                  label="Höchstzahl offener Anfragen"
                  wert={String(e.regeln.maxOffeneAnfragen)}
                  optionen={[
                    ["3", "höchstens 3"],
                    ["5", "höchstens 5"],
                    ["10", "höchstens 10"],
                  ]}
                  onChange={(v) => regel({ maxOffeneAnfragen: Number(v) as Regeln["maxOffeneAnfragen"] })}
                />
              </Zeile>
            </div>
          </Panel>
        </div>
        <div className="contents xl:grid xl:grid-cols-1 xl:gap-gross">
          <Panel className="order-2" icon={School} ton="butter" title="Klassen" description={mitKursen ? "Zur Auswahl beim Einladen und bei Förderkursen" : "Zur Auswahl beim Einladen"} action={<GespeichertMarke marke={marke} bereich="klassen" />}>
            <ListenEditor
              art="Klasse"
              werte={e.klassen}
              gesperrt={klasseGesperrt}
              maxLaenge={8}
              platzhalter="z. B. 3CK"
              bereinigen={(s) => s.toUpperCase()}
              onChange={(klassen) => speichern("klassen", { klassen })}
            />
          </Panel>

          <Panel className="order-4" icon={ToggleRight} ton="pfirsich" title="Module" description="Was eure Schule nutzt" action={<GespeichertMarke marke={marke} bereich="module" />}>
            <div className="grid grid-cols-1 gap-4">
              <ul className="grid grid-cols-1 gap-4">
                {modulTexte.filter((m) => m.key !== "foerderkurse" || mitKursen).map((m) => (
                  <li key={m.key}>
                    <SchalterZeile titel={m.titel} text={m.text} an={e.module[m.key]} onChange={(an) => speichern("module", { module: { ...e.module, [m.key]: an } })} />
                  </li>
                ))}
              </ul>
              <p className="text-xs text-muted-foreground">Ein ausgeschaltetes Modul ist für alle sofort nicht mehr nutzbar. Was schon gespeichert ist, bleibt erhalten.</p>
            </div>
          </Panel>
        </div>
      </div>

      <Panel
        className="xl:col-span-2"
        icon={ShieldCheck}
        ton="minze"
        title="Datenschutz der Schule"
        description="Was eure Schule festlegt. Jede Person kann für sich nur strenger einstellen, nie lockerer."
        action={<GespeichertMarke marke={marke} bereich="datenschutz" />}
      >
        <div className="grid grid-cols-1 gap-x-10 gap-y-5 lg:grid-cols-2">
          <div className="@container grid grid-cols-1 content-start gap-5">
            <Zeile titel="Nachrichten löschen nach" text="Ältere Nachrichten werden automatisch gelöscht. Kürzer ist datensparsamer.">
              <Auswahl
                label="Löschfrist für Nachrichten"
                wert={String(e.datenschutz.nachrichtenTage)}
                optionen={[
                  ["30", "30 Tagen"],
                  ["90", "90 Tagen"],
                  ["180", "180 Tagen"],
                ]}
                onChange={(v) => datenschutz({ nachrichtenTage: Number(v) as Datenschutz["nachrichtenTage"] })}
              />
            </Zeile>
            <SchalterZeile
              titel="Online-Status erlaubt"
              text="Aus: Niemand sieht, wer gerade online ist. An: Jede Person entscheidet selbst, voreingestellt ist „nicht zeigen“."
              an={e.datenschutz.onlineStatusErlaubt}
              onChange={(an) => datenschutz({ onlineStatusErlaubt: an })}
            />
            <SchalterZeile
              titel="Profilfotos erlaubt"
              text="An (Standard): Wer ein Foto hochlädt, erscheint mit Foto, alle anderen mit ihrer gezeichneten Figur. Ein Foto bleibt freiwillig. Aus: Alle erscheinen nur mit ihrer Figur, hochgeladene Fotos bleiben verborgen."
              an={e.datenschutz.fotosErlaubt}
              onChange={(an) => datenschutz({ fotosErlaubt: an })}
            />
          </div>
          <div className="grid grid-cols-1 content-start gap-5">
            <form
              className="grid grid-cols-1 gap-2"
              onSubmit={(ev) => {
                ev.preventDefault()
                if (!kontaktGeaendert) return
                datenschutz({ kontakt: kontakt.trim() })
                setKontaktEntwurf(null)
              }}
            >
              <Feld label="Kontakt für Datenschutz-Fragen" hinweis="Steht in der Datenschutz-Info. Am besten eine Adresse der Schule, keine private.">
                {(id) => (
                  <div className="flex flex-col gap-2 sm:flex-row">
                    <Input id={id} value={kontakt} maxLength={80} autoComplete="off" onChange={(ev) => setKontaktEntwurf(ev.target.value)} />
                    <Button type="submit" variant="outline" disabled={!kontaktGeaendert}>
                      Speichern
                    </Button>
                  </div>
                )}
              </Feld>
            </form>
            <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap">
              <Button asChild variant="outline">
                <Link href="/datenschutz">
                  <FileText />
                  Datenschutz-Info ansehen
                </Link>
              </Button>
              <Button asChild variant="outline">
                <Link href="/admin/datenanfragen">
                  <ShieldCheck />
                  Datenanfragen bearbeiten
                </Link>
              </Button>
            </div>
          </div>
        </div>
      </Panel>

      <ErscheinungsbildPanel gespeichert={e.aussehen} marke={<GespeichertMarke marke={marke} bereich="aussehen" />} onSpeichern={(aussehen) => speichern("aussehen", { aussehen })} />

      {/* Nur wenn der Plattform-Admin Werbung freigeschaltet hat (Standard: aus) */}
      {werbungAn(d) ? (
      <Panel
        icon={Megaphone}
        ton="rosa"
        title="Werbung"
        description="Nur passend zur Kategorie, ohne Tracking, nur auf der Startseite. Nie bei Buchung, Chat oder Termin."
        action={
          <span className="flex flex-wrap items-center gap-2">
            <span className="inline-flex h-7 items-center rounded-[8px] bg-vertieft px-2.5 text-xs font-bold whitespace-nowrap">{stufe.name}</span>
            <GespeichertMarke marke={marke} bereich="werbung" />
          </span>
        }
      >
        {werbungMoeglich ? (
          <div className="grid grid-cols-1 gap-5">
            <div className="grid grid-cols-1 gap-2">
              <h3 className="text-label text-muted-foreground uppercase">Erlaubte Kategorien</h3>
              <ul className="grid grid-cols-1 gap-2">
                {werbeKategorienAlle.map((k) => {
                  const an = e.werbeKategorien.includes(k)
                  return (
                    <li key={k} className="flex min-h-12 items-center justify-between gap-3 rounded-[12px] bg-vertieft/60 px-3 py-2">
                      <span className="font-bold">{k}</span>
                      <Schalter an={an} label={`Werbung aus der Kategorie ${k}`} onChange={(neu) => speichern("werbung", { werbeKategorien: neu ? [...e.werbeKategorien, k] : e.werbeKategorien.filter((x) => x !== k) })} />
                    </li>
                  )
                })}
              </ul>
            </div>
            <div className="grid grid-cols-1 gap-2">
              <h3 className="text-label text-muted-foreground uppercase">Diese Partner können erscheinen</h3>
              {partner.length ? (
                <ul className="grid grid-cols-1 gap-2">
                  <AnimatePresence initial={false}>
                    {partner.map((w) => (
                      <motion.li key={w.id} initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={partnerAbgang} className="overflow-hidden">
                        <div className="rounded-[12px] border-2 border-dashed border-linie p-3">
                          <p className="font-bold">{w.name}</p>
                          <p className="text-small text-muted-foreground">
                            {w.kategorie} · {w.text}
                          </p>
                        </div>
                      </motion.li>
                    ))}
                  </AnimatePresence>
                </ul>
              ) : (
                <p className="rounded-[12px] border-2 border-dashed border-linie p-3 text-small text-muted-foreground">Keine Kategorie erlaubt: Es erscheint keine Anzeige.</p>
              )}
            </div>
            <p className="text-xs text-muted-foreground">Die Partner sind ausgedachte Beispiele. Die Lizenz legt die Plattform fest. Vor dem Start klärt die Direktion, ob und welche Werbung an der Schule erlaubt ist.</p>
          </div>
        ) : (
          <Hinweis art="datenschutz" titel={schule.unter14 ? "Keine Werbung an eurer Schule" : "Eure Schule ist werbefrei"}>
            <p>
              {schule.unter14
                ? "An Schulen mit Kindern unter 14 gibt es nie Werbung, unabhängig von der Lizenz."
                : `Mit der Lizenz „${stufe.name}“ erscheint keine Werbung. Hier gibt es nichts einzustellen.`}
            </p>
          </Hinweis>
        )}
      </Panel>
      ) : null}

      <GespeichertFahne marke={marke} />
    </div>
  )
}

// ---------------------------------------------------------------------------
// Bausteine
// ---------------------------------------------------------------------------

/**
 * Titel und Erklärung links, Auswahl rechts; in schmalen Karten untereinander. Maßgeblich ist die Breite der
 * Karte, nicht des Bildschirms: Zwei Karten nebeneinander sind neben dem Menü schmaler als ein Handy quer,
 * die Erklärung würde sonst in eine Spalte mit drei Wörtern gequetscht.
 */
function Zeile({ titel, text, children }: { titel: string; text: string; children: React.ReactNode }) {
  return (
    <div className="grid grid-cols-1 gap-2 @lg:grid-cols-[minmax(0,1fr)_auto] @lg:items-center @lg:gap-4">
      <span className="grid grid-cols-1 gap-0.5">
        <span className="font-bold">{titel}</span>
        <span className="text-small text-muted-foreground">{text}</span>
      </span>
      {children}
    </div>
  )
}

/** Auswahlfeld, breit genug, dass kein Wert abgeschnitten wird */
function Auswahl({ label, wert, optionen, onChange }: { label: string; wert: string; optionen: [wert: string, text: string][]; onChange: (wert: string) => void }) {
  return (
    <Select value={wert} onValueChange={onChange}>
      <SelectTrigger className="w-full @lg:w-64" aria-label={label}>
        {/* Text direkt mitgeben: Sonst ist das Feld leer, bis der Browser übernommen hat */}
        <SelectValue>{optionen.find(([w]) => w === wert)?.[1]}</SelectValue>
      </SelectTrigger>
      <SelectContent>
        {optionen.map(([w, text]) => (
          <SelectItem key={w} value={w} className="min-h-10">
            {text}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  )
}

/** Liste von Begriffen (Fächer, Klassen): hinzufügen über ein kleines Feld, entfernen mit ×, mit „Rückgängig“ */
function ListenEditor({
  art,
  werte,
  gesperrt,
  farbe,
  maxLaenge,
  platzhalter,
  bereinigen,
  onChange,
}: {
  art: "Fach" | "Klasse"
  werte: string[]
  /** Grund, warum ein Eintrag bleiben muss (oder null) */
  gesperrt: (wert: string) => string | null
  farbe?: (wert: string) => string
  maxLaenge: number
  platzhalter: string
  bereinigen: (roh: string) => string
  onChange: (neu: string[]) => void
}) {
  const [neu, setNeu] = useState("")
  const [fehler, setFehler] = useState<string>()
  const abgang = useAbgang({ opacity: 0, scale: 0.8 })
  // Angezeigt nach deutschem Alphabet (Ö bei O) und Klassen nach Zahl (2AK vor 10AK), wie überall in der App
  const sortiert = [...werte].sort(reihenfolge.compare)

  function hinzufuegen() {
    const wert = bereinigen(neu.trim().replace(/\s+/g, " "))
    if (!wert) return
    // „Ökonomie“ und „Okonomie“ wären zwei Einträge für dasselbe Fach
    const gleich = werte.find((w) => deutsch.compare(w, wert) === 0)
    if (gleich) {
      setFehler(`„${gleich}“ gibt es schon.`)
      return
    }
    onChange([...werte, wert])
    setNeu("")
    setFehler(undefined)
  }

  // Die Liste, wie sie gerade ist: „Rückgängig“ im Toast kommt oft erst Sekunden später. Ist inzwischen etwas
  // dazugekommen oder weggefallen, soll nur der eine Eintrag zurückkehren und sonst nichts verloren gehen.
  const aktuell = useRef(werte)
  useEffect(() => {
    aktuell.current = werte
  }, [werte])

  function entfernen(wert: string) {
    const stelle = werte.indexOf(wert)
    onChange(werte.filter((w) => w !== wert))
    toast(`${art} „${wert}“ entfernt`, {
      action: {
        label: "Rückgängig",
        onClick: () => {
          const jetzt = aktuell.current
          if (jetzt.includes(wert)) return
          onChange([...jetzt.slice(0, stelle), wert, ...jetzt.slice(stelle)])
        },
      },
    })
  }

  const mitSchloss = werte.some((w) => gesperrt(w))

  // layoutRoot: Rutscht die ganze Karte (weil darüber etwas wächst), wandern die Chips ruhig mit statt nachzufliegen
  const liste = (reihe: string[], label: string) => (
    <motion.ul layoutRoot className="flex flex-wrap gap-2" aria-label={label}>
      <AnimatePresence initial={false} mode="popLayout">
        {reihe.map((w) => {
          const grund = gesperrt(w)
          return (
            <motion.li
              key={w}
              layout="position"
              initial={{ opacity: 0, scale: 0.8 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={abgang}
              transition={{ type: "spring", stiffness: 520, damping: 32 }}
              className={cn("inline-flex h-10 items-center rounded-[10px] pl-3 text-tinte", farbe ? farbe(w) : "bg-vertieft")}
            >
              <span className="text-small font-bold">{w}</span>
              {grund ? (
                <button
                  type="button"
                  aria-label={`${w}: kann nicht entfernt werden. Warum?`}
                  onClick={() => toast.info(`„${w}“ wird noch gebraucht`, { description: grund })}
                  className="flex size-10 items-center justify-center rounded-[10px] opacity-60 outline-none hover:opacity-100 focus-visible:ring-3 focus-visible:ring-ring/50"
                >
                  <Lock className="size-3.5" aria-hidden="true" />
                </button>
              ) : (
                <button
                  type="button"
                  aria-label={`${w} entfernen`}
                  onClick={() => entfernen(w)}
                  className="group/x flex size-10 items-center justify-center rounded-[10px] outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
                >
                  <span className="flex size-6 items-center justify-center rounded-[7px] transition-colors group-hover/x:bg-foreground/10">
                    <X className="size-3.5" aria-hidden="true" />
                  </span>
                </button>
              )}
            </motion.li>
          )
        })}
      </AnimatePresence>
    </motion.ul>
  )

  return (
    <div className="grid grid-cols-1 gap-4">
      {/* Klassen stehen je Schulstufe in einer eigenen Reihe, Fächer alle zusammen */}
      {art === "Klasse" ? <StufenReihen klassen={sortiert}>{(reihe, stufe) => liste(reihe, stufe === null ? "Übrige Klassen" : `${stufe}. Klassen`)}</StufenReihen> : liste(sortiert, "Fächer")}

      {mitSchloss ? (
        <p className="flex items-start gap-1.5 text-xs text-muted-foreground">
          <Lock className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
          Einträge mit Schloss werden noch verwendet und lassen sich deshalb nicht entfernen. Tipp auf das Schloss für den Grund.
        </p>
      ) : null}

      <form
        onSubmit={(ev) => {
          ev.preventDefault()
          hinzufuegen()
        }}
      >
        <Feld label={art === "Fach" ? "Neues Fach" : "Neue Klasse"} fehler={fehler}>
          {(id) => (
            <div className="flex gap-2">
              <Input
                id={id}
                value={neu}
                maxLength={maxLaenge}
                autoComplete="off"
                placeholder={platzhalter}
                aria-invalid={!!fehler}
                onChange={(ev) => {
                  setNeu(ev.target.value)
                  setFehler(undefined)
                }}
                className="sm:max-w-64"
              />
              <Button type="submit" variant="outline" disabled={!neu.trim()}>
                <Plus />
                Hinzufügen
              </Button>
            </div>
          )}
        </Feld>
      </form>
    </div>
  )
}

