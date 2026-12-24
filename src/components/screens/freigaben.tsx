"use client"

// Freigaben: Tutor-Anmeldungen ansehen, freigeben, nachfragen oder ablehnen, und Tutorinnen und Tutoren pausieren.
//
// Dieselbe Seite für alle, die prüfen: Schülervertretung (/sv), Schuladmins (/admin/bewerbungen) und der
// Plattform-Admin (/plattform/freigaben). Wer wirklich freigeben darf und wer schon die erste Stufe („Blatt
// erstellt“) sieht, stellt der Plattform-Admin ein (Plattform → Regeln & Benachrichtigungen).
//
// Pausieren geht nur mit Begründung: Die betroffene Person liest sie, und sie steht im Protokoll.

import { useId, useState } from "react"
import { AnimatePresence, motion } from "motion/react"
import { Check, ClipboardCheck, Clock, Eye, FileSignature, FileText, Hourglass, Languages, MessageCircleQuestion, Pause, Play, Users, X } from "lucide-react"
import { toast } from "sonner"

import { Aufklapp, nameVon, useAbgang, useZiel, type Abgang } from "@/components/admin/teile"
import { Feld, Hinweis, Leer, Rueckfrage } from "@/components/bausteine"
import { jubeln } from "@/components/bewegung/jubel"
import { StatTile } from "@/components/dashboard/stat-tile"
import { FachTags, StatusBadge } from "@/components/ds"
import { PersonAvatar } from "@/components/person-avatar"
import { useAnsicht } from "@/components/shell/use-ansicht"
import { BlattMiniatur } from "@/components/tutors/blatt-vorschau"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { elternOkOffen, personVon, vollerName } from "@/lib/abfragen"
import { bewerbungAblehnen, bewerbungFreigeben, bewerbungNachricht, tutorFortsetzen, tutorPausieren } from "@/lib/aktionen"
import { datumKurz, relativeZeit } from "@/lib/dates"
import type { Bewerbung, Daten, MeldeEmpfaenger } from "@/lib/modell"
import { deutsch } from "@/lib/suche"
import { darfFreigeben, stufeVon } from "@/lib/tutor-anmeldung"
import { cn } from "@/lib/utils"

// Feste, freundliche Sätze: Die Begründung liest eine Mitschülerin oder ein Mitschüler. Niemand muss selbst
// formulieren, und es rutscht nichts Persönliches hinein.
const ablehnGruende = [
  "Auf dem Blatt fehlt noch die Unterschrift der Lehrperson oder sie ist nicht lesbar. Lade das Blatt bitte noch einmal hoch.",
  "Das hochgeladene Blatt passt nicht zu den Fächern, die du angegeben hast. Erstell die Blätter bitte neu.",
  "Für diese Fächer wünschen wir uns noch etwas mehr Sicherheit im Stoff. Sprich mit deiner Lehrperson und versuch es später noch einmal.",
  "Deine Beschreibung war uns noch zu knapp. Du kannst dich jederzeit ausführlicher neu anmelden.",
]

// Häufige Gründe für eine Pause als Vorschlag. Der Text lässt sich ändern, leer bleiben darf er nicht.
const pauseGruende = [
  "Es gab ein Problem zwischen zwei Schülerinnen oder Schülern. Wir sehen uns das in Ruhe an.",
  "Wir müssen das unterschriebene Blatt noch einmal prüfen.",
  "Auf eigenen Wunsch, bis du wieder Zeit hast.",
]

const SENSIBEL = "Bitte keine Gesundheits- oder Familienangaben."

const eigeneRolle = (bereich: string): MeldeEmpfaenger => (bereich === "plattform" ? "plattform" : bereich === "schuladmin" ? "schuladmin" : "sv")

export function FreigabenScreen() {
  const { ich, daten: d, bereich } = useAnsicht()
  const darf = darfFreigeben(d, ich)
  // Stufe 1 („Blatt erstellt“) sieht nur, wer dafür eingestellt ist. Standard: nur der Plattform-Admin.
  const siehtBlaetter = bereich === "plattform" || d.plattform.melden.blatt.includes(eigeneRolle(bereich))

  const offen = d.bewerbungen.filter((b) => b.status === "offen" || b.status === "rueckfrage").sort((a, b) => (a.eingereichtAm ?? a.angelegtAm).localeCompare(b.eingereichtAm ?? b.angelegtAm))
  const blatt = d.bewerbungen.filter((b) => b.status === "blatt").sort((a, b) => b.angelegtAm.localeCompare(a.angelegtAm))
  const entschieden = d.bewerbungen.filter((b) => b.status === "freigegeben" || b.status === "abgelehnt").sort((a, b) => (b.entschiedenAm ?? "").localeCompare(a.entschiedenAm ?? ""))
  const tutoren = d.profile
    .map((profil) => ({ profil, person: personVon(d, profil.personId) }))
    .filter((e) => !!e.person && e.person.rollen.includes("tutor") && e.person.status !== "deaktiviert")
    .sort((a, b) => deutsch.compare(a.person!.nachname, b.person!.nachname))
  const pausiert = tutoren.filter((t) => t.profil.sperre).length

  const ablehnen = useZiel<string>()
  const [grund, setGrund] = useState<string | null>(null)
  const [zusatz, setZusatz] = useState("")
  const fragen = useZiel<string>()
  const [frage, setFrage] = useState("")
  const pause = useZiel<string>()
  const [pauseGrund, setPauseGrund] = useState("")
  // Hier und nicht in der Karte: Eine Karte, die geht, behält die Eigenschaften vom letzten Zeichnen als Teil der Liste
  const abgang = useAbgang({ opacity: 0, scale: 0.96 })

  const vornameZu = (id: string | null) => personVon(d, d.bewerbungen.find((b) => b.id === id)?.personId ?? "")?.vorname ?? "die Person"
  const pauseName = personVon(d, pause.ziel ?? "")?.vorname ?? "die Person"

  return (
    <div className="grid grid-cols-1 gap-gross">
      <div className={cn("grid grid-cols-2 gap-klein", siehtBlaetter ? "lg:grid-cols-4" : "max-lg:[&>:last-child]:col-span-2 lg:grid-cols-3")}>
        <StatTile label="Warten auf Freigabe" value={offen.length} icon={ClipboardCheck} farbe="lila" emphasis={offen.length > 0} hint={offen.length ? "Blätter sind hochgeladen" : "alles erledigt"} />
        {siehtBlaetter ? <StatTile label="Blatt erstellt" value={blatt.length} icon={FileSignature} farbe="butter" hint="Unterschrift fehlt noch" /> : null}
        <StatTile label="Tutorinnen und Tutoren" value={tutoren.length - pausiert} icon={Users} farbe="minze" hint="in der Übersicht sichtbar oder selbst pausiert" />
        <StatTile label="Von euch pausiert" value={pausiert} icon={Pause} farbe="rosa" hint={pausiert ? "mit Begründung" : "niemand"} />
      </div>

      {!darf ? (
        <Hinweis art="info" titel="Du kannst hier nur mitlesen">
          <p>Freigeben, ablehnen und pausieren darf gerade nur, wen der Plattform-Admin dafür eingestellt hat.</p>
        </Hinweis>
      ) : null}

      <section aria-labelledby="freigaben-offen" className="grid grid-cols-1 gap-klein">
        <h2 id="freigaben-offen" className="font-heading text-h2">
          {darf ? "Warten auf deine Entscheidung" : "Warten auf eine Entscheidung"}
        </h2>
        {offen.length ? (
          <ul className="relative grid grid-cols-1 gap-klein">
            <AnimatePresence mode="popLayout" initial={false}>
              {offen.map((b) => (
                <AnmeldungsKarte
                  key={b.id}
                  d={d}
                  ich={ich}
                  b={b}
                  darf={darf}
                  abgang={abgang}
                  onFreigeben={() => {
                    jubeln()
                    bewerbungFreigeben(b.id, ich)
                    toast.success(`${vornameZu(b.id)} gibt jetzt Nachhilfe`, { description: "Das Profil steht ab sofort in der Tutoren-Übersicht." })
                  }}
                  onAblehnen={() => {
                    setGrund(null)
                    setZusatz("")
                    ablehnen.oeffnen(b.id)
                  }}
                  onFragen={() => {
                    setFrage("")
                    fragen.oeffnen(b.id)
                  }}
                />
              ))}
            </AnimatePresence>
          </ul>
        ) : (
          <Leer icon={ClipboardCheck} titel="Gerade wartet nichts" text="Sobald jemand die unterschriebenen Blätter hochlädt und sendet, erscheint die Anmeldung hier, als Zähler im Menü und bei der Glocke." />
        )}
      </section>

      {siehtBlaetter && blatt.length ? (
        <Aufklapp titel="Blatt erstellt, Unterschrift fehlt noch" zahl={blatt.length}>
          <p className="mb-3 text-small text-muted-foreground">
            Diese Personen haben ihre Angaben gespeichert und die Blätter bekommen. Zu tun ist hier noch nichts: Die Anmeldung kommt erst oben an, wenn die unterschriebenen Blätter gesendet sind.
          </p>
          <ul className="grid grid-cols-1 divide-y divide-linie/70">
            {blatt.map((b) => {
              const p = personVon(d, b.personId)
              const da = b.blaetter.filter((x) => x.upload).length
              return (
                <li key={b.id} className="flex flex-wrap items-center gap-x-3 gap-y-2 py-3 first:pt-0 last:pb-0">
                  <PersonAvatar id={b.personId} size="default" />
                  {/* Am Handy rutscht der Stand unter den Text, sonst bliebe für den Namen nur eine schmale Spalte */}
                  <div className="grid min-w-0 flex-1 basis-52 grid-cols-1">
                    <span className="font-bold">
                      {nameVon(d, b.personId)}
                      {p?.klasse ? <span className="font-normal text-muted-foreground"> · {p.klasse}</span> : null}
                    </span>
                    <span className="text-small text-muted-foreground">
                      {b.faecher.join(", ")} · {b.blaetter.map((x) => x.lehrperson || "ohne Namen").join(", ")} · erstellt {relativeZeit(b.angelegtAm, d.heute)}
                    </span>
                  </div>
                  <StatusBadge status="offen" label={`${da} von ${b.blaetter.length} hochgeladen`} />
                </li>
              )
            })}
          </ul>
        </Aufklapp>
      ) : null}

      <Aufklapp titel="Tutorinnen und Tutoren" zahl={tutoren.length}>
        {tutoren.length ? (
          <ul className="grid grid-cols-1 divide-y divide-linie/70">
            {tutoren.map(({ profil, person }) => (
              <li key={profil.personId} className="grid grid-cols-1 gap-2 py-3 first:pt-0 last:pb-0">
                <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
                  <PersonAvatar id={profil.personId} size="default" />
                  <div className="grid min-w-0 flex-1 grid-cols-1">
                    <span className="font-bold">
                      {nameVon(d, profil.personId)}
                      {person?.klasse ? <span className="font-normal text-muted-foreground"> · {person.klasse}</span> : null}
                    </span>
                    <span className="text-small text-muted-foreground">{profil.faecher.join(", ") || "noch keine Fächer eingetragen"}</span>
                  </div>
                  {profil.sperre ? (
                    <StatusBadge status="pausiert" label="Von euch pausiert" />
                  ) : profil.pausiert ? (
                    <StatusBadge status="pausiert" label="Macht selbst Pause" />
                  ) : person?.status === "pausiert" ? (
                    <StatusBadge status="pausiert" label="Konto pausiert" />
                  ) : (
                    <StatusBadge status="aktiv" label="Sichtbar" />
                  )}
                  {darf ? (
                    profil.sperre ? (
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => {
                          tutorFortsetzen(profil.personId, ich)
                          toast.success(`${person?.vorname ?? "Die Person"} ist wieder sichtbar`)
                        }}
                      >
                        <Play />
                        Pause beenden
                      </Button>
                    ) : (
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => {
                          setPauseGrund("")
                          pause.oeffnen(profil.personId)
                        }}
                      >
                        <Pause />
                        Pausieren
                      </Button>
                    )
                  ) : null}
                </div>
                {profil.sperre ? (
                  <p className="rounded-tile bg-vertieft/70 px-3 py-2 text-small text-muted-foreground">
                    Grund: {profil.sperre.grund} · {nameVon(d, profil.sperre.von)}, {relativeZeit(profil.sperre.am, d.heute)}
                  </p>
                ) : null}
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-small text-muted-foreground">Noch niemand freigegeben.</p>
        )}
      </Aufklapp>

      {entschieden.length ? (
        <Aufklapp titel="Entschieden" zahl={entschieden.length}>
          <ul className="grid grid-cols-1 divide-y divide-linie/70">
            {entschieden.map((b) => (
              <li key={b.id} className="grid grid-cols-1 gap-2 py-3 first:pt-0 last:pb-0">
                <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
                  <PersonAvatar id={b.personId} size="default" />
                  <div className="grid min-w-0 flex-1 grid-cols-1">
                    <span className="font-bold">{nameVon(d, b.personId)}</span>
                    <span className="text-small text-muted-foreground">
                      {b.faecher.join(", ")}
                      {b.entschiedenAm ? ` · ${datumKurz(b.entschiedenAm.slice(0, 10))}` : ""}
                      {b.entschiedenVon ? ` · von ${nameVon(d, b.entschiedenVon)}` : ""}
                    </span>
                  </div>
                  {b.status === "freigegeben" ? <StatusBadge status="bestaetigt" label="Freigegeben" /> : <StatusBadge status="abgelehnt" />}
                </div>
                {b.status === "abgelehnt" && b.begruendung ? <p className="rounded-tile bg-vertieft/70 px-3 py-2 text-small text-muted-foreground">Begründung: {b.begruendung}</p> : null}
              </li>
            ))}
          </ul>
        </Aufklapp>
      ) : null}

      <Rueckfrage
        open={ablehnen.offen}
        onOpenChange={ablehnen.setOffen}
        titel={`Anmeldung von ${vornameZu(ablehnen.ziel)} ablehnen?`}
        text={`${vornameZu(ablehnen.ziel)} bekommt Bescheid und liest deine Begründung. Eine neue Anmeldung ist jederzeit möglich.`}
        bestaetigen="Anmeldung ablehnen"
        gefaehrlich
        gesperrt={!grund}
        onBestaetigen={() => {
          if (!ablehnen.ziel || !grund) return
          bewerbungAblehnen(ablehnen.ziel, [grund, zusatz.trim()].filter(Boolean).join(" "), ich)
          toast("Anmeldung abgelehnt", { description: `${vornameZu(ablehnen.ziel)} wurde mit deiner Begründung verständigt.` })
        }}
      >
        <div className="grid grid-cols-1 gap-4">
          <SatzAuswahl legende="Begründung (Pflicht)" saetze={ablehnGruende} wert={grund} onChange={setGrund} />
          <Feld label="Kurze Ergänzung (freiwillig)" hinweis={SENSIBEL}>
            {(id) => <Input id={id} value={zusatz} maxLength={140} onChange={(e) => setZusatz(e.target.value)} placeholder="z. B. Melde dich im Februar wieder." />}
          </Feld>
        </div>
      </Rueckfrage>

      <Rueckfrage
        open={fragen.offen}
        onOpenChange={fragen.setOffen}
        titel={`Rückfrage an ${vornameZu(fragen.ziel)}`}
        text="Die Frage erscheint bei „Tutor werden“. Die Anmeldung bleibt offen, bis du entscheidest."
        bestaetigen="Rückfrage senden"
        gesperrt={!frage.trim()}
        onBestaetigen={() => {
          if (!fragen.ziel) return
          bewerbungNachricht(fragen.ziel, ich, frage)
          toast.success("Rückfrage gesendet", { description: `${vornameZu(fragen.ziel)} sieht sie bei der Anmeldung.` })
        }}
      >
        <Feld label="Deine Frage" hinweis={SENSIBEL}>
          {(id) => <Textarea id={id} value={frage} maxLength={400} onChange={(e) => setFrage(e.target.value)} placeholder="z. B. Das Foto vom Blatt ist unscharf. Kannst du es noch einmal hochladen?" className="min-h-24" />}
        </Feld>
      </Rueckfrage>

      <Rueckfrage
        open={pause.offen}
        onOpenChange={pause.setOffen}
        titel={`${pauseName} pausieren?`}
        text={`${pauseName} steht dann nicht mehr in der Tutoren-Übersicht und kann die Pause nicht selbst beenden. ${pauseName} liest deine Begründung.`}
        bestaetigen="Pausieren"
        gefaehrlich
        gesperrt={pauseGrund.trim().length < 10}
        onBestaetigen={() => {
          if (!pause.ziel) return
          tutorPausieren(pause.ziel, pauseGrund, ich)
          toast(`${pauseName} ist pausiert`, { description: "Die Begründung steht bei „Tutor werden“ und im Protokoll." })
        }}
      >
        <div className="grid grid-cols-1 gap-3">
          <Feld label="Warum? (Pflicht)" hinweis={`${SENSIBEL} Mindestens ein kurzer Satz.`}>
            {(id) => <Textarea id={id} value={pauseGrund} maxLength={300} onChange={(e) => setPauseGrund(e.target.value)} placeholder="z. B. Es gab ein Problem zwischen zwei Schülern, wir sehen uns das an." className="min-h-24" />}
          </Feld>
          <div className="grid grid-cols-1 gap-1.5">
            <p className="text-label text-muted-foreground uppercase">Vorschläge</p>
            {pauseGruende.map((g) => (
              <button
                key={g}
                type="button"
                onClick={() => setPauseGrund(g)}
                className="rounded-[10px] bg-vertieft px-3 py-2 text-left text-small outline-none hover:bg-marke-hell hover:text-marke-tief focus-visible:ring-2 focus-visible:ring-ring"
              >
                {g}
              </button>
            ))}
          </div>
        </div>
      </Rueckfrage>
    </div>
  )
}

function AnmeldungsKarte({
  d,
  ich,
  b,
  darf,
  onFreigeben,
  onAblehnen,
  onFragen,
  abgang,
  ref,
}: {
  d: Daten
  ich: string
  b: Bewerbung
  darf: boolean
  onFreigeben: () => void
  onAblehnen: () => void
  onFragen: () => void
  abgang: Abgang
  ref?: React.Ref<HTMLLIElement>
}) {
  const p = personVon(d, b.personId)
  const name = nameVon(d, b.personId)
  const elternOffen = elternOkOffen(d, b.personId)
  // Ein gesperrtes Konto (z. B. nach einer Löschanfrage oder pausiert) kann nicht Tutorin oder Tutor werden
  const gesperrt = p?.status === "deaktiviert" || p?.status === "pausiert"
  const antwortDa = b.status === "offen" && b.verlauf.length > 0 && b.verlauf.at(-1)?.von === b.personId
  const stufe = stufeVon(p?.klasse)
  const ab = d.plattform.tutorAbStufe
  const fehlt = b.blaetter.filter((x) => !x.upload).length

  return (
    <motion.li
      ref={ref}
      // Nur die Lage wird animiert: Wächst die Karte (z. B. durch eine Rückfrage), soll der Inhalt nicht verzerren
      layout="position"
      exit={abgang}
      transition={{ type: "spring", stiffness: 380, damping: 34 }}
      // Maßgeblich ist die Breite der Karte, nicht des Bildschirms: Neben der Seitenleiste (Tablet) wäre die
      // mittlere Spalte sonst nur ein paar Buchstaben breit
      className="@container rounded-card bg-card p-5 shadow-weich ring-1 ring-linie/70 md:p-6"
    >
      <div className="grid grid-cols-1 gap-5 @2xl:grid-cols-[auto_minmax(0,1fr)_auto]">
        <PersonAvatar id={b.personId} size="2xl" lebendig className="hidden @2xl:inline-flex" />
        <div className="grid min-w-0 grid-cols-1 content-start gap-3.5">
          <div className="flex items-start gap-3">
            <PersonAvatar id={b.personId} size="lg" className="@2xl:hidden" />
            <div className="grid min-w-0 flex-1 grid-cols-1 gap-1">
              <p className="text-label text-muted-foreground uppercase">Gesendet {relativeZeit(b.eingereichtAm ?? b.angelegtAm, d.heute)}</p>
              <h3 className="font-heading text-h2">{name}</h3>
              <div className="flex flex-wrap items-center gap-2 text-small text-muted-foreground">
                {p?.klasse ? <span>Klasse {p.klasse}</span> : <span>Klasse unbekannt</span>}
                {b.status === "rueckfrage" ? <StatusBadge status="rueckfrage" label="Rückfrage gestellt" /> : null}
                {antwortDa ? <StatusBadge status="offen" label="Antwort da" /> : null}
              </div>
            </div>
          </div>

          <FachTags faecher={b.faecher} />

          {/* Die unterschriebenen Blätter: das Wichtigste bei der Prüfung */}
          {/* Der Name gehört dazu: Jede Anmeldung hat so einen Bereich, für Vorlese-Programme muss er eindeutig sein */}
          <section aria-label={`Unterschriebene Blätter von ${name}`} className="grid grid-cols-1 gap-2 rounded-tile bg-vertieft/60 p-3.5">
            <h4 className="text-label text-muted-foreground uppercase">Unterschriebene Blätter (zum Ansehen antippen)</h4>
            <ul className="flex flex-wrap gap-x-5 gap-y-3">
              {b.blaetter.map((blatt, i) => (
                <li key={blatt.id} className="flex items-center gap-3">
                  {blatt.upload ? (
                    <BlattMiniatur upload={blatt.upload} titel={`Blatt ${i + 1} · ${blatt.lehrperson || "ohne Namen"} · ${name}`} />
                  ) : (
                    <span className="flex size-20 shrink-0 flex-col items-center justify-center gap-1 rounded-tile border-2 border-dashed border-schlecht/50 text-xs font-bold text-schlecht-text">
                      <FileText className="size-6" aria-hidden="true" />
                      fehlt
                    </span>
                  )}
                  <span className="grid grid-cols-1 leading-tight">
                    <span className="font-bold">{blatt.lehrperson || "ohne Namen"}</span>
                    <span className="text-small text-muted-foreground">{blatt.faecher.join(", ")}</span>
                    {/* In der App unterschrieben (mit Konto der Lehrperson) oder auf Papier unterschrieben und hochgeladen */}
                    {blatt.unterschrift ? (
                      <span className="text-xs text-muted-foreground">
                        in der App unterschrieben von {vollerName(personVon(d, blatt.unterschrift.von))}, {relativeZeit(blatt.unterschrift.am, d.heute)}
                        {blatt.unterschrift.faecher.length < blatt.faecher.length ? ` (angekreuzt: ${blatt.unterschrift.faecher.join(", ")})` : ""}
                      </span>
                    ) : blatt.upload ? (
                      <span className="text-xs text-muted-foreground">auf Papier, hochgeladen {relativeZeit(blatt.upload.am, d.heute)}</span>
                    ) : null}
                  </span>
                </li>
              ))}
            </ul>
          </section>

          <p className="max-w-2xl">„{b.beschreibung}“</p>

          <dl className="grid grid-cols-1 gap-x-6 gap-y-2 text-small @sm:grid-cols-[auto_1fr]">
            <dt className="inline-flex items-center gap-1.5 font-bold">
              <Languages className="size-4 text-muted-foreground" aria-hidden="true" />
              Sprachen
            </dt>
            <dd>{b.sprachen.join(", ") || "keine Angabe"}</dd>
            <dt className="inline-flex items-center gap-1.5 font-bold">
              <Clock className="size-4 text-muted-foreground" aria-hidden="true" />
              Freie Zeiten
            </dt>
            <dd>
              {b.freieZeiten.length ? (
                <ul className="flex flex-wrap gap-1.5">
                  {b.freieZeiten.map((z) => (
                    <li key={`${z.tag}-${z.von}`} className="rounded-[8px] bg-vertieft px-2 py-0.5 font-bold whitespace-nowrap tabular-nums">
                      {z.tag} {z.von}–{z.bis}
                    </li>
                  ))}
                </ul>
              ) : (
                "keine Angabe"
              )}
            </dd>
          </dl>

          {b.verlauf.length ? (
            <section aria-label="Rückfragen und Antworten" className="grid grid-cols-1 gap-2">
              <h4 className="text-label text-muted-foreground uppercase">Rückfragen</h4>
              <ul className="grid grid-cols-1 gap-2">
                {b.verlauf.map((v, i) => {
                  const vonPruefung = v.von !== b.personId
                  return (
                    <li key={i} className={cn("grid max-w-xl grid-cols-1 gap-0.5 rounded-tile px-3 py-2", vonPruefung ? "bg-marke-hell" : "justify-self-end bg-vertieft")}>
                      <span className="text-xs font-bold text-muted-foreground">
                        {v.von === ich ? "Du" : vonPruefung ? nameVon(d, v.von) : (p?.vorname ?? name)} · {relativeZeit(v.zeit, d.heute)}
                      </span>
                      <span>{v.text}</span>
                    </li>
                  )
                })}
              </ul>
            </section>
          ) : null}

          {stufe !== null && stufe < ab ? (
            <Hinweis art="achtung" titel={`Noch nicht in der ${ab}. Klasse`}>
              <p>
                {p?.vorname ?? "Die Person"} ist in der {p?.klasse}. Nachhilfe geben darf man ab der {ab}. Klasse.
              </p>
            </Hinweis>
          ) : stufe === null ? (
            <Hinweis art="info" titel="Klasse nicht bekannt">
              <p>Bitte prüf selbst, ob {p?.vorname ?? "die Person"} mindestens in der {ab}. Klasse ist.</p>
            </Hinweis>
          ) : null}
          {fehlt ? (
            <Hinweis art="achtung" titel="Ein Blatt fehlt">
              <p>Nicht für jede Lehrperson ist ein Blatt hochgeladen. Frag nach, bevor du freigibst.</p>
            </Hinweis>
          ) : null}
          {elternOffen ? (
            <Hinweis art="achtung" titel="Zustimmung der Eltern fehlt noch">
              <p>{p?.vorname ?? "Die Person"} ist unter 14. Freigeben geht erst, wenn die Zustimmung bei den Datenanfragen bestätigt ist.</p>
            </Hinweis>
          ) : null}
          {gesperrt ? (
            <Hinweis art="achtung" titel="Konto ist gesperrt oder pausiert">
              <p>Freigeben geht erst, wenn das Konto wieder aktiv ist. Sonst kannst du die Anmeldung ablehnen.</p>
            </Hinweis>
          ) : null}
        </div>

        {darf ? (
          <div className="grid grid-cols-1 content-start gap-2 @md:grid-cols-3 @2xl:w-44 @2xl:grid-cols-1">
            <Button variant="success" disabled={elternOffen || gesperrt || fehlt > 0} onClick={onFreigeben}>
              <Check />
              Freigeben
              <span className="sr-only">: {name}</span>
            </Button>
            <Button variant="outline" onClick={onFragen}>
              <MessageCircleQuestion />
              Rückfrage
              <span className="sr-only">: {name}</span>
            </Button>
            <Button variant="destructive" onClick={onAblehnen}>
              <X />
              Ablehnen
              <span className="sr-only">: {name}</span>
            </Button>
          </div>
        ) : (
          <p className="flex items-start gap-2 text-small text-muted-foreground @2xl:w-44 @2xl:justify-end">
            <Eye className="mt-px size-4 shrink-0" aria-hidden="true" />
            Nur zum Mitlesen
          </p>
        )}
      </div>
    </motion.li>
  )
}

/** Einen von mehreren festen Sätzen wählen (Pflichtauswahl) */
function SatzAuswahl({ legende, saetze, wert, onChange }: { legende: string; saetze: string[]; wert: string | null; onChange: (s: string) => void }) {
  const name = useId()
  return (
    <fieldset className="grid grid-cols-1 gap-2">
      <legend className="mb-2 text-label text-muted-foreground uppercase">{legende}</legend>
      {saetze.map((s) => (
        <label
          key={s}
          className={cn(
            "flex cursor-pointer items-start gap-3 rounded-[12px] border-2 px-3 py-2.5 transition-colors has-focus-visible:ring-3 has-focus-visible:ring-ring/50",
            wert === s ? "border-marke bg-marke-hell text-marke-tief" : "border-linie bg-card hover:bg-vertieft/60"
          )}
        >
          <input type="radio" name={name} checked={wert === s} onChange={() => onChange(s)} className="mt-0.5 size-4 shrink-0 accent-(--ds-primaer)" />
          <span className="text-small">{s}</span>
        </label>
      ))}
    </fieldset>
  )
}

/** Kurzer Hinweis, wie lange etwas schon wartet (für die Startseiten von SV und Plattform) */
export function WartetSeit({ b, d }: { b: Bewerbung; d: Daten }) {
  return (
    <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
      <Hourglass className="size-3.5" aria-hidden="true" />
      {relativeZeit(b.eingereichtAm ?? b.angelegtAm, d.heute)}
    </span>
  )
}
