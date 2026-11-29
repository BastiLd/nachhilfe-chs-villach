"use client"

// Bewerbungen als Tutorin oder Tutor: ansehen, rückfragen, freigeben oder freundlich ablehnen.

import { useId, useState } from "react"
import { AnimatePresence, motion } from "motion/react"
import { Check, Clock, FileCheck, Languages, MessageCircleQuestion, X } from "lucide-react"
import { toast } from "sonner"

import { Aufklapp, nameVon, useAbgang, useAdmin, useZiel, type Abgang } from "@/components/admin/teile"
import { Feld, Hinweis, Leer, Rueckfrage } from "@/components/bausteine"
import { FachTags, StatusBadge } from "@/components/ds"
import { PersonAvatar } from "@/components/person-avatar"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { elternOkOffen, personVon } from "@/lib/abfragen"
import { bewerbungAblehnen, bewerbungFreigeben, bewerbungNachricht } from "@/lib/aktionen"
import { datumKurz, relativeZeit } from "@/lib/dates"
import type { Bewerbung, Daten } from "@/lib/modell"
import { cn } from "@/lib/utils"

// Feste, freundliche Sätze: Die Begründung liest ein Kind. Niemand muss selbst formulieren,
// und es rutscht nichts Persönliches hinein.
const ablehnGruende = [
  "In deinen Fächern haben wir im Moment schon genug Tutorinnen und Tutoren. Bewirb dich gern im nächsten Semester wieder.",
  "Für diese Fächer wünschen wir uns noch etwas mehr Sicherheit im Stoff. Sprich mit deiner Lehrperson und versuch es später noch einmal.",
  "Deine Beschreibung war uns noch zu knapp. Du kannst dich jederzeit ausführlicher neu bewerben.",
  "Deine freien Zeiten passen gerade nicht zu den Zeiten, in denen Nachhilfe gebraucht wird.",
]

const SENSIBEL = "Bitte keine Gesundheits- oder Familienangaben."

export function BewerbungenScreen() {
  const { d, ich } = useAdmin()
  const offen = d.bewerbungen.filter((b) => b.status === "offen" || b.status === "rueckfrage").sort((a, b) => a.eingereichtAm.localeCompare(b.eingereichtAm))
  const entschieden = d.bewerbungen.filter((b) => b.status === "freigegeben" || b.status === "abgelehnt").sort((a, b) => (b.entschiedenAm ?? "").localeCompare(a.entschiedenAm ?? ""))

  const ablehnen = useZiel<string>()
  const [grund, setGrund] = useState<string | null>(null)
  const [zusatz, setZusatz] = useState("")
  const fragen = useZiel<string>()
  // Hier und nicht in der Karte: Eine Karte, die geht, behält die Eigenschaften vom letzten Zeichnen als Teil der Liste
  const abgang = useAbgang({ opacity: 0, scale: 0.96 })
  const [frage, setFrage] = useState("")

  const vornameZu = (id: string | null) => personVon(d, d.bewerbungen.find((b) => b.id === id)?.personId ?? "")?.vorname ?? "die Person"

  return (
    <div className="grid grid-cols-1 gap-gross">
      {offen.length ? (
        <ul className="relative grid grid-cols-1 gap-klein">
          <AnimatePresence mode="popLayout" initial={false}>
            {offen.map((b) => (
              <BewerbungsKarte
                key={b.id}
                d={d}
                ich={ich}
                b={b}
                onFreigeben={() => {
                  bewerbungFreigeben(b.id, ich)
                  toast.success(`${vornameZu(b.id)} gibt jetzt Nachhilfe`, { description: "Das Profil ist ab sofort sichtbar und buchbar." })
                }}
                onAblehnen={() => {
                  setGrund(null)
                  setZusatz("")
                  ablehnen.oeffnen(b.id)
                }}
                abgang={abgang}
                onFragen={() => {
                  setFrage("")
                  fragen.oeffnen(b.id)
                }}
              />
            ))}
          </AnimatePresence>
        </ul>
      ) : (
        <Leer icon={FileCheck} titel="Keine offenen Bewerbungen" text="Sobald sich jemand als Tutorin oder Tutor bewirbt, erscheint die Bewerbung hier und als Zähler im Menü." />
      )}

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
        titel={`Bewerbung von ${vornameZu(ablehnen.ziel)} ablehnen?`}
        text={`${vornameZu(ablehnen.ziel)} bekommt Bescheid und liest deine Begründung. Eine neue Bewerbung ist jederzeit möglich.`}
        bestaetigen="Bewerbung ablehnen"
        gefaehrlich
        gesperrt={!grund}
        onBestaetigen={() => {
          if (!ablehnen.ziel || !grund) return
          bewerbungAblehnen(ablehnen.ziel, [grund, zusatz.trim()].filter(Boolean).join(" "), ich)
          toast("Bewerbung abgelehnt", { description: `${vornameZu(ablehnen.ziel)} wurde mit deiner Begründung verständigt.` })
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
        text="Die Frage erscheint bei „Tutor werden“. Die Bewerbung bleibt offen, bis du entscheidest."
        bestaetigen="Rückfrage senden"
        gesperrt={!frage.trim()}
        onBestaetigen={() => {
          if (!fragen.ziel) return
          bewerbungNachricht(fragen.ziel, ich, frage)
          toast.success("Rückfrage gesendet", { description: `${vornameZu(fragen.ziel)} sieht sie bei der Bewerbung.` })
        }}
      >
        <Feld label="Deine Frage" hinweis={SENSIBEL}>
          {(id) => <Textarea id={id} value={frage} maxLength={400} onChange={(e) => setFrage(e.target.value)} placeholder="z. B. In welchen Kapiteln fühlst du dich in Mathematik sicher?" className="min-h-24" />}
        </Feld>
      </Rueckfrage>
    </div>
  )
}

function BewerbungsKarte({
  d,
  ich,
  b,
  onFreigeben,
  onAblehnen,
  onFragen,
  abgang,
  ref,
}: {
  d: Daten
  ich: string
  b: Bewerbung
  onFreigeben: () => void
  onAblehnen: () => void
  onFragen: () => void
  abgang: Abgang
  ref?: React.Ref<HTMLLIElement>
}) {
  const p = personVon(d, b.personId)
  const name = nameVon(d, b.personId)
  const elternOffen = elternOkOffen(d, b.personId)
  // Ein deaktiviertes Konto (z. B. nach einer Löschanfrage) kann nicht Tutorin oder Tutor werden
  const deaktiviert = p?.status === "deaktiviert"
  const antwortDa = b.status === "offen" && b.verlauf.length > 0 && b.verlauf.at(-1)?.von === b.personId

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
        <div className="grid min-w-0 grid-cols-1 content-start gap-3">
          <div className="flex items-start gap-3">
            <PersonAvatar id={b.personId} size="lg" className="@2xl:hidden" />
            <div className="grid min-w-0 flex-1 grid-cols-1 gap-1">
              <p className="text-label text-muted-foreground uppercase">Eingereicht {relativeZeit(b.eingereichtAm, d.heute)}</p>
              <h2 className="font-heading text-h2">{name}</h2>
              <div className="flex flex-wrap items-center gap-2 text-small text-muted-foreground">
                {p?.klasse ? <span>Klasse {p.klasse}</span> : null}
                {b.status === "rueckfrage" ? <StatusBadge status="rueckfrage" label="Rückfrage gestellt" /> : null}
                {antwortDa ? <StatusBadge status="offen" label="Antwort da" /> : null}
              </div>
            </div>
          </div>

          <FachTags faecher={b.faecher} />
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
              <h3 className="text-label text-muted-foreground uppercase">Rückfragen</h3>
              <ul className="grid grid-cols-1 gap-2">
                {b.verlauf.map((v, i) => {
                  const vonMir = v.von !== b.personId
                  return (
                    <li key={i} className={cn("grid max-w-xl grid-cols-1 gap-0.5 rounded-tile px-3 py-2", vonMir ? "bg-marke-hell" : "justify-self-end bg-vertieft")}>
                      <span className="text-xs font-bold text-muted-foreground">
                        {v.von === ich ? "Du" : vonMir ? nameVon(d, v.von) : (p?.vorname ?? name)} · {relativeZeit(v.zeit, d.heute)}
                      </span>
                      <span>{v.text}</span>
                    </li>
                  )
                })}
              </ul>
            </section>
          ) : null}

          {elternOffen ? (
            <Hinweis art="achtung" titel="Zustimmung der Eltern fehlt noch">
              <p>{p?.vorname ?? "Die Person"} ist unter 14. Freigeben geht erst, wenn die Zustimmung bei den Datenanfragen bestätigt ist.</p>
            </Hinweis>
          ) : null}
          {deaktiviert ? (
            <Hinweis art="achtung" titel="Konto ist deaktiviert">
              <p>Freigeben geht erst, wenn das Konto unter „Nutzer“ wieder aktiviert ist. Sonst kannst du die Bewerbung ablehnen.</p>
            </Hinweis>
          ) : null}
        </div>

        <div className="grid grid-cols-1 content-start gap-2 @md:grid-cols-3 @2xl:w-44 @2xl:grid-cols-1">
          <Button variant="success" disabled={elternOffen || deaktiviert} onClick={onFreigeben}>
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
