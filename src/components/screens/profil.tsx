"use client"

// Profil & Privatsphäre der aktuellen Testperson: Konto, Tutor-Profil, was andere sehen, und alles rund
// um die eigenen Daten (ansehen, mitnehmen, Auskunft, Einschränkung, Widerspruch und Löschung anfragen,
// Kenntnisnahme zurücknehmen).
// Privatsphäre-Schalter speichern sofort; das Tutor-Profil ist ein Entwurf mit „Speichern“, weil dort
// mehrere Angaben zusammenpassen müssen (mindestens ein Fach, gültige Zeiten …).

import { useEffect, useRef, useState } from "react"
import Link from "next/link"
import { AnimatePresence, motion } from "motion/react"
import {
  ArrowRight,
  Bell,
  Camera,
  Check,
  ChevronDown,
  CirclePause,
  Clock,
  Cookie,
  Download,
  Eye,
  FileSearch,
  FolderOpen,
  GraduationCap,
  Hand,
  Languages,
  Mail,
  MessageCircle,
  Palette,
  PenLine,
  PencilLine,
  Plus,
  Save,
  Scale,
  ShieldCheck,
  Trash2,
  Undo2,
  UserRound,
  UserRoundX,
  UserX,
  UsersRound,
  Video,
  X,
  type LucideIcon,
} from "lucide-react"
import { toast } from "sonner"

import { FotoBuehne, fotoHinweis, FotoKnoepfe, useFotoVerwaltung } from "@/components/avatar/foto-bereich"
import { FotoBild } from "@/components/avatar/foto-bild"
import { ChipAuswahl, Feld, FensterTitel, Hinweis, Leer, Rueckfrage, Schalter, SchalterZeile } from "@/components/bausteine"
import { GleitMarke, GleitZiel } from "@/components/bewegung/gleit-marke"
import { FachTags, type KachelTon, Panel, StatusBadge, SymbolKachel } from "@/components/ds"
import { FachZeichen } from "@/components/fach-zeichen"
import { AllesLoeschenKnopf } from "@/components/screens/rechtstext"
import { Einwilligungen, elternOkOffen } from "@/components/shell/datenschutz-wache"
import { useAnsicht } from "@/components/shell/use-ansicht"
import { KartenBild, KartenMarke } from "@/components/tutors/karten-bild"
import { ortText as ortName } from "@/components/tutors/tutor-daten"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent } from "@/components/ui/dialog"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Textarea } from "@/components/ui/textarea"
import { useAktiverAbschnitt } from "@/hooks/use-aktiver-abschnitt"
import { useRollRand } from "@/hooks/use-roll-rand"
import { useWenigerBewegung } from "@/hooks/use-weniger-bewegung"
import { anstehende, gegebeneMinuten, klasseFuer, meineDaten, nameFuer, profilVon, stehtInSuche } from "@/lib/abfragen"
import { bytesVon, fotoUrl } from "@/lib/fotos"
import { datenAnfrageStellen, kenntnisnahmeZuruecknehmen, privatsphaereSpeichern, profilSpeichern, tutorRolleZurueckgeben } from "@/lib/aktionen"
import { hintergrundFarbe, hintergrundName, labels, type AvatarConfig } from "@/lib/avatar"
import { wochentagLang } from "@/lib/data"
import { datumKurz, datumOhneTag, relativeZeit, stundenText, type ISODatum, type Uhrzeit } from "@/lib/dates"
import {
  datenAnfrageArten,
  datenAnfrageArtikel,
  DATENSCHUTZ_VERSION,
  pruefungFuerPerson,
  type Bewerbung,
  type Daten,
  type DatenAnfrage,
  type DatenAnfrageArt,
  type FreieZeit,
  type Privatsphaere,
  type Rolle,
  type TerminStatus,
  type TutorProfil,
  type WerDarfSchreiben,
  type Wochentag,
} from "@/lib/modell"
import { useAvatar, useBereit, useEigeneKleidung, useNurSchueler } from "@/lib/prototype-store"
import { appConfig } from "@/lib/config"
import { cn } from "@/lib/utils"

// ---------------------------------------------------------------------------
// Gemeinsames für Profil und Verwaltung (Datenanfragen)
// ---------------------------------------------------------------------------

/** Letzter Tag der Monatsfrist: derselbe Tag im nächsten Monat (am Monatsende der letzte Tag dieses Monats) */
export function fristEnde(am: string): ISODatum {
  const [j, m, t] = am.slice(0, 10).split("-").map(Number)
  const jahr = m === 12 ? j + 1 : j
  const monat = m === 12 ? 1 : m + 1
  const letzterTag = new Date(Date.UTC(jahr, monat, 0)).getUTCDate()
  const zwei = (n: number) => String(n).padStart(2, "0")
  return `${jahr}-${zwei(monat)}-${zwei(Math.min(t, letzterTag))}`
}

/**
 * Das Datenpaket einer Person. Den Inhalt stellt `meineDaten()` zusammen (vollständig für die Person,
 * ohne Inhalte für die Verwaltung). Hier kommt nur dazu, was nicht im Bestand liegt, sondern direkt im
 * Speicher des Browsers: die eigene Kleidung der Figur, die sich „Dein Look“ vor einem Outfit merkt.
 */
export function datenPaket(d: Daten, personId: string, fuer: "person" | "verwaltung" = "person", kleidungVorOutfit: AvatarConfig | null = null) {
  return { ...meineDaten(d, personId, fuer), avatarKleidungVorOutfit: kleidungVorOutfit }
}

export type DatenPaketInhalt = ReturnType<typeof datenPaket>

const ortText: Record<string, string> = { online: "online", "vor-ort": "vor Ort" }
const rueckText: Record<string, string> = { offen: "noch offen", ja: "hat stattgefunden", nein: "hat nicht stattgefunden" }
const anmeldungText: Record<string, string> = { angemeldet: "angemeldet", warteliste: "Warteliste" }
const bewerbungText: Record<string, string> = { offen: "wird geprüft", rueckfrage: "Rückfrage", freigegeben: "freigegeben", abgelehnt: "abgelehnt" }
const anfrageStatusText: Record<string, string> = { offen: "offen", erledigt: "erledigt", abgelehnt: "abgelehnt" }

/**
 * Für die Datei „Meine Daten“: dieselben Angaben, aber mit lesbaren Werten (mit Umlauten) statt der internen
 * Kennungen. Die Feldnamen bleiben ohne Umlaute, damit auch andere Programme die Datei lesen können.
 */
export function fuerDatei(paket: DatenPaketInhalt) {
  return {
    ...paket,
    hinweisZuFeldnamen: "Die Feldnamen sind ohne Umlaute geschrieben, damit auch andere Programme die Datei lesen können. Die Werte sind lesbarer Text.",
    profilfoto: paket.profilfoto.bild?.startsWith("data:")
      ? { ...paket.profilfoto, hinweis: "„bild“ ist das Foto selbst (JPEG, 256 × 256 Pixel, als data:-Adresse). In die Adresszeile eines Browsers kopiert, zeigt er es an." }
      : paket.profilfoto,
    termine: paket.termine.map((t) => ({ ...t, ort: ortText[t.ort] ?? t.ort, status: terminStatusText[t.status as TerminStatus] ?? t.status, meineRueckmeldung: rueckText[t.meineRueckmeldung] ?? t.meineRueckmeldung })),
    foerderkurse: paket.foerderkurse.map((k) => ({ ...k, status: anmeldungText[k.status] ?? k.status })),
    bewerbungen: paket.bewerbungen.map((b) => ({ ...b, status: bewerbungText[b.status] ?? b.status })),
    datenAnfragen: paket.datenAnfragen.map((a) => ({ ...a, status: anfrageStatusText[a.status] ?? a.status })),
  }
}

/** Speichert einen Inhalt als JSON-Datei auf dem Gerät (nur aus einem Klick heraus aufrufen) */
export function alsDateiSpeichern(inhalt: unknown, dateiname: string) {
  const blob = new Blob([JSON.stringify(inhalt, null, 2)], { type: "application/json;charset=utf-8" })
  const adresse = URL.createObjectURL(blob)
  const link = document.createElement("a")
  link.href = adresse
  link.download = dateiname
  document.body.appendChild(link)
  link.click()
  link.remove()
  // Kurz warten, bis der Browser die Datei übernommen hat, dann die Adresse wieder freigeben
  window.setTimeout(() => URL.revokeObjectURL(adresse), 1000)
}

const rollenText: Record<Rolle, string> = { schueler: "Schüler", tutor: "Tutor", sv: "Schülervertretung", lehrperson: "Lehrperson", schuladmin: "Schuladmin", plattform: "Plattform-Admin" }
const kontoStatusText = { aktiv: "aktiv", eingeladen: "eingeladen", pausiert: "pausiert", deaktiviert: "deaktiviert" } as const
const terminStatusText: Record<TerminStatus, string> = {
  angefragt: "angefragt",
  gegenvorschlag: "andere Zeit vorgeschlagen",
  bestaetigt: "bestätigt",
  abgelehnt: "abgelehnt",
  storniert: "abgesagt",
  abgeschlossen: "abgeschlossen",
  ausgefallen: "nicht stattgefunden",
}
const bewerbungStatusText: Record<Bewerbung["status"], string> = { blatt: "Blätter erstellt, noch nicht gesendet", offen: "gesendet, wartet auf Freigabe", rueckfrage: "Rückfrage", freigegeben: "freigegeben", abgelehnt: "abgelehnt" }

/** Ergebnis einer Datenanfrage in Worten. Bei der Zustimmung der Eltern passt „abgelehnt“ nicht: Es wurde eine Zustimmung eingetragen oder eben keine. */
function anfrageErgebnis(a: Pick<DatenAnfrage, "art" | "status">) {
  if (a.status === "offen") return "offen"
  if (a.art === "eltern") return a.status === "erledigt" ? "eingetragen" : "ohne Zustimmung geschlossen"
  return a.status === "erledigt" ? "erledigt" : "abgelehnt"
}

const schreibenText: Record<WerDarfSchreiben, string> = {
  termin: "Nur wer einen Termin mit mir hat",
  schule: "Alle an meiner Schule",
  niemand: "Niemand",
}
const jaNein = (w: boolean) => (w ? "ja" : "nein")

const privatsphaereNamen: Record<keyof Privatsphaere, string> = {
  nachnameKurz: "Nachname abgekürzt",
  klasseZeigen: "Klasse sichtbar",
  onlineStatus: "Online-Status sichtbar",
  lesebestaetigung: "Lesebestätigung",
  werDarfSchreiben: "Wer mir schreiben darf",
  stundenZeigen: "Gegebene Stunden sichtbar",
  kameraAn: "Kamera beim Betreten an",
  mikroAn: "Mikrofon beim Betreten an",
  mailTermine: "E-Mail zu Terminen",
  mailNachrichten: "E-Mail zu Nachrichten",
  mailKurse: "E-Mail zu Förderkursen",
}

// Die Figur ist als kleine Liste von Einstellungen gespeichert. Für die Anzeige bekommt jede einen
// verständlichen Namen; Farben sind nur Nummern aus der Palette (kein Bild, kein Foto).
const avatarNamen: Record<keyof AvatarConfig, string> = {
  haut: "Hautfarbe",
  kopf: "Kopfform",
  koerper: "Körperbau",
  gesicht: "Gesicht",
  augen: "Augenfarbe",
  frisur: "Frisur",
  haarfarbe: "Haarfarbe",
  brille: "Brille",
  detail: "Detail",
  hut: "Kopfbedeckung",
  hutfarbe: "Farbe der Kopfbedeckung",
  oberteil: "Oberteil",
  oberteilfarbe: "Farbe des Oberteils",
  hose: "Hose",
  hosenfarbe: "Farbe der Hose",
  schuhe: "Schuhe",
  schuhfarbe: "Farbe der Schuhe",
  hintergrund: "Hintergrund",
}

function avatarWert(name: keyof AvatarConfig, wert: unknown) {
  if (typeof wert === "number") return `Nr. ${wert + 1}`
  const text = String(wert)
  if (name === "hintergrund") return (hintergrundName as Record<string, string>)[text] ?? text
  return (labels as Record<string, Record<string, string>>)[name]?.[text] ?? text
}

function Gruppe({ titel, zahl, offen = false, children }: { titel: string; zahl?: number; offen?: boolean; children: React.ReactNode }) {
  return (
    <details open={offen} className="group rounded-tile bg-vertieft/70 ring-1 ring-linie/70">
      <summary className="flex min-h-11 cursor-pointer list-none items-center gap-2 rounded-tile px-3.5 font-bold outline-none transition-colors hover:bg-vertieft focus-visible:ring-3 focus-visible:ring-ring/50 [&::-webkit-details-marker]:hidden">
        {titel}
        {zahl !== undefined ? <span className="rounded-[8px] bg-card px-1.5 text-xs text-muted-foreground tabular-nums ring-1 ring-linie">{zahl}</span> : null}
        <ChevronDown className="ml-auto size-4 text-muted-foreground transition-transform group-open:rotate-180" aria-hidden="true" />
      </summary>
      <div className="grid grid-cols-1 gap-2 px-3.5 pb-3.5 text-small">{children}</div>
    </details>
  )
}

function Angaben({ zeilen }: { zeilen: [name: string, wert: React.ReactNode][] }) {
  return (
    <dl className="grid grid-cols-1 gap-x-4 gap-y-1.5 sm:grid-cols-[minmax(0,14rem)_minmax(0,1fr)]">
      {zeilen.map(([name, wert]) => (
        <div key={name} className="grid grid-cols-1 gap-0.5 sm:col-span-2 sm:grid-cols-subgrid">
          <dt className="text-muted-foreground">{name}</dt>
          <dd className="font-semibold break-words">{wert}</dd>
        </div>
      ))}
    </dl>
  )
}

const nichtsDa = <p className="text-muted-foreground">Nichts gespeichert.</p>

/** Profilfoto im Datenpaket: das Bild (nur für die Person selbst), woher es kommt und ob andere es gerade sehen */
function ProfilfotoAngaben({ foto, fuerVerwaltung }: { foto: DatenPaketInhalt["profilfoto"]; fuerVerwaltung: boolean }) {
  if (!foto.vorhanden) return <p>{fuerVerwaltung ? "Kein Foto gespeichert." : "Kein Foto gespeichert. Andere sehen deine gezeichnete Figur."}</p>
  const bytes = foto.bild?.startsWith("data:") ? bytesVon(foto.bild) : null
  const zeilen: [string, string][] = [
    ["Herkunft", foto.herkunft === "selbst hochgeladen" ? "selbst hochgeladen" : "Beispielfoto der App"],
    ["Für andere sichtbar", foto.sichtbar ? "ja, für alle an der Schule" : "nein, gerade verborgen"],
  ]
  if (bytes !== null) zeilen.push(["Gespeichert als", `JPEG, 256 × 256 Pixel, ca. ${Math.max(1, Math.round(bytes / 1024))} KB`])
  return (
    <div className="flex flex-wrap items-start gap-3.5">
      {foto.bild ? (
        <span className="relative size-20 shrink-0 overflow-hidden rounded-[20px] bg-vertieft ring-1 ring-linie">
          <FotoBild src={fotoUrl(foto.bild)} onFehler={() => undefined} />
        </span>
      ) : null}
      <div className="grid min-w-0 flex-1 grid-cols-1 gap-2">
        <Angaben zeilen={zeilen} />
        {fuerVerwaltung ? <p className="text-muted-foreground">Das Bild selbst steht nur in den Daten der Person.</p> : null}
      </div>
    </div>
  )
}

/**
 * Das Datenpaket einer Person in lesbarer Form (kein rohes JSON). In der Verwaltung (`fuerVerwaltung`)
 * bleiben Nachrichtentexte und Themen verborgen: Die Verwaltung liest keine Unterhaltungen mit,
 * auch nicht über den Umweg einer Auskunft. Die Person selbst sieht in ihrem Profil alles.
 */
export function DatenPaket({ paket }: { paket: DatenPaketInhalt }) {
  const fuerVerwaltung = paket.fuer === "verwaltung"
  const { person, tutorProfil: profil, avatar, privatsphaere, kenntnisnahmeDatenschutz: kenntnis, zahlen } = paket
  const mehrzahl = (n: number, eins: string, viele: string) => `${n} ${n === 1 ? eins : viele}`
  return (
    <div className="grid grid-cols-1 gap-2.5">
      <p className="text-small text-muted-foreground">
        {paket.hinweis} Erstellt am {datumOhneTag(paket.erstelltAm)}.
      </p>

      <Gruppe titel="Konto" offen>
        {person ? (
          <Angaben
            zeilen={[
              ["Name", person.name],
              ["Klasse", person.klasse ?? "keine"],
              ...(person.schulAdresse ? ([["Schul-Adresse", person.schulAdresse]] as [string, string][]) : []),
              ["Rollen", person.rollen.map((r) => rollenText[r]).join(", ")],
              ["Konto", kontoStatusText[person.status]],
              ...(person.zustimmungEltern === "nicht nötig" ? [] : ([["Zustimmung der Eltern", person.zustimmungEltern]] as [string, string][])),
            ]}
          />
        ) : (
          nichtsDa
        )}
      </Gruppe>

      {profil ? (
        <Gruppe titel="Tutor-Profil">
          <Angaben
            zeilen={[
              ["Fächer", profil.faecher.join(", ") || "keine"],
              ["Sprachen", profil.sprachen.join(", ") || "keine"],
              ["Beschreibung", profil.beschreibung || "leer"],
              ["Freie Zeiten", profil.freieZeiten.map((z) => `${z.tag} ${z.von}–${z.bis}`).join(", ") || "keine"],
              ["Online", jaNein(profil.online)],
              ["Vor Ort", jaNein(profil.vorOrt)],
              ["Pausiert", jaNein(profil.pausiert)],
              ["Tutor seit", datumOhneTag(profil.tutorSeit)],
            ]}
          />
        </Gruppe>
      ) : null}

      <Gruppe titel="Avatar">
        {typeof avatar === "string" ? (
          <p>Beispiel-Figur, nicht verändert. Dazu ist nichts gespeichert.</p>
        ) : (
          <>
            <p className="text-muted-foreground">Selbst gestaltete Figur. Gespeichert sind nur diese Einstellungen, kein Bild:</p>
            <ul className="flex flex-wrap gap-1.5">
              {(Object.keys(avatarNamen) as (keyof AvatarConfig)[])
                .filter((name) => name in avatar)
                .map((name) => (
                  <li key={name} className="rounded-[8px] bg-card px-2 py-1 text-xs ring-1 ring-linie">
                    <span className="text-muted-foreground">{avatarNamen[name]}:</span> <span className="font-bold">{avatarWert(name, avatar[name])}</span>
                  </li>
                ))}
            </ul>
            {paket.avatarKleidungVorOutfit ? (
              <p className="text-muted-foreground">
                Dazu gemerkt: die eigene Kleidung von vor dem Outfit ({(["oberteil", "hose", "schuhe", "hut"] as const).map((name) => `${avatarNamen[name]}: ${avatarWert(name, paket.avatarKleidungVorOutfit?.[name])}`).join(", ")}
                ), damit „Ohne Outfit“ sie zurückholen kann.
              </p>
            ) : null}
          </>
        )}
      </Gruppe>

      <Gruppe titel="Profilfoto">
        <ProfilfotoAngaben foto={paket.profilfoto} fuerVerwaltung={fuerVerwaltung} />
      </Gruppe>

      <Gruppe titel="Privatsphäre-Einstellungen">
        {fuerVerwaltung ? (
          <p className="text-muted-foreground">Die eigenen Einstellungen sieht nur die Person selbst.</p>
        ) : privatsphaere ? (
          <Angaben
            zeilen={(Object.keys(privatsphaereNamen) as (keyof Privatsphaere)[]).map((k) => {
              const wert = privatsphaere[k]
              return [privatsphaereNamen[k], typeof wert === "boolean" ? jaNein(wert) : schreibenText[wert]]
            })}
          />
        ) : (
          nichtsDa
        )}
      </Gruppe>

      <Gruppe titel="Kenntnisnahme der Datenschutz-Info">
        {kenntnis ? (
          <Angaben
            zeilen={[
              ["Fassung", kenntnis.version],
              ["Bestätigt am", `${datumOhneTag(kenntnis.am.slice(0, 10))}, ${kenntnis.am.slice(11, 16)} Uhr`],
            ]}
          />
        ) : (
          <p className="text-muted-foreground">Noch nicht bestätigt.</p>
        )}
      </Gruppe>

      <Gruppe titel="Termine" zahl={zahlen.termine}>
        {paket.termine.length === 0 ? (
          nichtsDa
        ) : (
          <>
            {fuerVerwaltung ? <p className="text-muted-foreground">Thema, Absagegrund und die Zeit im Session-Raum sehen nur die Beteiligten selbst.</p> : null}
            <ul className="grid grid-cols-1 gap-1.5">
              {paket.termine.map((t, i) => (
                <li key={i} className="grid grid-cols-1 gap-0.5 rounded-[10px] bg-card p-2.5 ring-1 ring-linie/70">
                  <span className="font-bold">
                    {datumKurz(t.datum)}, {t.zeit} · {t.fach}
                  </span>
                  <span className="text-muted-foreground">
                    als {t.rolle} mit {t.mit} · {t.ort === "online" ? "online" : t.raum ? `vor Ort (${t.raum})` : "vor Ort"} · {terminStatusText[t.status]}
                  </span>
                  {t.thema ? <span>Thema: {t.thema}</span> : null}
                  {t.meineRueckmeldung !== "offen" ? <span>Eigene Rückmeldung „Hat es stattgefunden?“: {t.meineRueckmeldung}</span> : null}
                  {t.meineAbsage ? (
                    <span>
                      Selbst abgesagt am {datumOhneTag(t.meineAbsage.am.slice(0, 10))} ({t.meineAbsage.kurzfristig ? "kurzfristig" : "rechtzeitig"}){t.meineAbsage.grund ? `, Grund: ${t.meineAbsage.grund}` : ""}
                    </span>
                  ) : null}
                  {t.minutenImSessionRaum !== null ? <span>Im Session-Raum: {t.minutenImSessionRaum} Minuten</span> : null}
                </li>
              ))}
            </ul>
          </>
        )}
      </Gruppe>

      {paket.klaerungsfaelle.length > 0 ? (
        <Gruppe titel="Klärungsfälle" zahl={paket.klaerungsfaelle.length}>
          <p className="text-muted-foreground">Widersprechen sich die Antworten auf „Hat es stattgefunden?“, entscheidet die Verwaltung.</p>
          <ul className="grid grid-cols-1 gap-1.5">
            {paket.klaerungsfaelle.map((f, i) => (
              <li key={i} className="grid grid-cols-1 gap-0.5 rounded-[10px] bg-card p-2.5 ring-1 ring-linie/70">
                <span className="font-bold">{f.termin}</span>
                <span className="text-muted-foreground">
                  {f.status === "offen" ? "noch offen" : `geklärt: ${f.entscheidung}`}
                  {f.entschiedenAm ? ` am ${datumOhneTag(f.entschiedenAm.slice(0, 10))}` : ""}
                  {f.rueckfrageAm ? ` · Rückfrage am ${datumOhneTag(f.rueckfrageAm.slice(0, 10))}` : ""}
                </span>
              </li>
            ))}
          </ul>
        </Gruppe>
      ) : null}

{paket.foerderkurse.length > 0 ? (
            <Gruppe titel="Förderkurse" zahl={paket.foerderkurse.length}>
        {paket.foerderkurse.length === 0 ? (
          nichtsDa
        ) : (
          <ul className="grid grid-cols-1 gap-1.5">
            {paket.foerderkurse.map((k, i) => (
              <li key={i} className="rounded-[10px] bg-card p-2.5 ring-1 ring-linie/70">
                <span className="font-bold">{k.kurs}</span>{" "}
                <span className="text-muted-foreground">
                  · {k.status === "angemeldet" ? "angemeldet" : "auf der Warteliste"} seit {datumOhneTag(k.seit.slice(0, 10))}
                </span>
              </li>
            ))}
          </ul>
        )}
      </Gruppe>
      ) : null}

      <Gruppe titel="Nachrichten" zahl={zahlen.eigeneNachrichten}>
        {zahlen.unterhaltungen === 0 ? (
          nichtsDa
        ) : (
          <>
            <p className="text-muted-foreground">
              {fuerVerwaltung
                ? `Die Verwaltung liest keine Unterhaltungen mit und sieht auch nicht, wer mit wem schreibt. Deshalb stehen hier nur Zahlen: ${mehrzahl(zahlen.unterhaltungen, "Unterhaltung", "Unterhaltungen")}, ${mehrzahl(zahlen.eigeneNachrichten, "eigene Nachricht", "eigene Nachrichten")}. Mit wem und was genau, sieht die Person selbst in ihrem Profil unter „Meine Daten“.`
                : "Hier stehen nur deine eigenen Nachrichten. Was andere dir geschrieben haben, gehört zu deren Daten."}
            </p>
            {fuerVerwaltung ? null : (
              <ul className="grid grid-cols-1 gap-1.5">
                {paket.nachrichten.map((c, i) => (
                  <li key={i} className="grid grid-cols-1 gap-1.5 rounded-[10px] bg-card p-2.5 ring-1 ring-linie/70">
                    <span>
                      <span className="font-bold">Unterhaltung mit {c.mit}</span>{" "}
                      <span className="text-muted-foreground">
                        · {c.eigeneNachrichten.length} eigene {c.eigeneNachrichten.length === 1 ? "Nachricht" : "Nachrichten"}
                      </span>
                    </span>
                    {c.eigeneNachrichten.length > 0 ? (
                      <ul className="grid grid-cols-1 gap-1 border-l-2 border-linie pl-2.5">
                        {c.eigeneNachrichten.map((n, j) => (
                          <li key={j}>
                            <span className="text-muted-foreground">
                              {datumKurz(n.zeit.slice(0, 10))}, {n.zeit.slice(11, 16)}:
                            </span>{" "}
                            {n.text || "(ohne Text)"}
                            {n.datei ? <span className="text-muted-foreground"> · Datei: {n.datei}</span> : null}
                          </li>
                        ))}
                      </ul>
                    ) : null}
                  </li>
                ))}
              </ul>
            )}
          </>
        )}
      </Gruppe>

      {paket.geleiteteFoerderkurse.length > 0 ? (
        <Gruppe titel="Geleitete Förderkurse" zahl={paket.geleiteteFoerderkurse.length}>
          <ul className="grid grid-cols-1 gap-1.5">
            {paket.geleiteteFoerderkurse.map((k, i) => (
              <li key={i} className="rounded-[10px] bg-card p-2.5 ring-1 ring-linie/70">
                <span className="font-bold">{k.titel}</span>{" "}
                <span className="text-muted-foreground">
                  · {k.fach} · {k.raum} · {k.plaetze} Plätze · {k.termine} {k.termine === 1 ? "Termin" : "Termine"}
                  {k.status === "abgesagt" ? " · abgesagt" : ""}
                </span>
              </li>
            ))}
          </ul>
        </Gruppe>
      ) : null}

      {paket.gemeldeteNachrichten.length > 0 ? (
        <Gruppe titel="Eigene Meldungen von Nachrichten" zahl={paket.gemeldeteNachrichten.length}>
          <ul className="grid grid-cols-1 gap-1.5">
            {paket.gemeldeteNachrichten.map((m, i) => (
              <li key={i} className="rounded-[10px] bg-card p-2.5 ring-1 ring-linie/70">
                <span className="font-bold">Gemeldet am {datumOhneTag(m.am.slice(0, 10))}</span>{" "}
                <span className="text-muted-foreground">
                  · Grund: {m.grund} · {m.status}
                </span>
              </li>
            ))}
          </ul>
        </Gruppe>
      ) : null}

      {paket.meldungenZuMeinenNachrichten.length > 0 ? (
        <Gruppe titel="Meldungen zu deinen Nachrichten" zahl={paket.meldungenZuMeinenNachrichten.length}>
          <p className="text-muted-foreground">Wer gemeldet hat, steht hier nicht: Das schützt die Person, die gemeldet hat.</p>
          <ul className="grid grid-cols-1 gap-1.5">
            {paket.meldungenZuMeinenNachrichten.map((m, i) => (
              <li key={i} className="rounded-[10px] bg-card p-2.5 ring-1 ring-linie/70">
                <span className="font-bold">Gemeldet am {datumOhneTag(m.am.slice(0, 10))}</span>{" "}
                <span className="text-muted-foreground">
                  · Grund: {m.grund} · {m.status}
                </span>
              </li>
            ))}
          </ul>
        </Gruppe>
      ) : null}

      {zahlen.blockiertePersonen > 0 ? (
        <Gruppe titel="Blockierte Personen" zahl={zahlen.blockiertePersonen}>
          {fuerVerwaltung ? <p className="text-muted-foreground">Wen die Person blockiert hat, sieht nur sie selbst.</p> : <p>{paket.blockiertePersonen.join(", ")}</p>}
        </Gruppe>
      ) : null}

      <Gruppe titel="Benachrichtigungen" zahl={zahlen.benachrichtigungen}>
        {zahlen.benachrichtigungen === 0 ? (
          nichtsDa
        ) : fuerVerwaltung ? (
          <p className="text-muted-foreground">Aus den Texten ginge hervor, wer mit wem schreibt. Deshalb steht hier nur die Zahl. Die Person selbst sieht alle unter „Meine Daten“.</p>
        ) : (
          <ul className="grid grid-cols-1 gap-1 border-l-2 border-linie pl-2.5">
            {paket.benachrichtigungen.map((b, i) => (
              <li key={i}>
                <span className="text-muted-foreground">
                  {datumKurz(b.zeit.slice(0, 10))}, {b.zeit.slice(11, 16)}:
                </span>{" "}
                {b.text} <span className="text-muted-foreground">({b.gelesen ? "gelesen" : "ungelesen"})</span>
              </li>
            ))}
          </ul>
        )}
      </Gruppe>

      {paket.protokollEintraege.length > 0 ? (
        <Gruppe titel="Einträge im Protokoll der Verwaltung, die dich betreffen" zahl={paket.protokollEintraege.length}>
          <ul className="grid grid-cols-1 gap-1 border-l-2 border-linie pl-2.5">
            {paket.protokollEintraege.map((e, i) => (
              <li key={i}>
                <span className="text-muted-foreground">
                  {datumKurz(e.zeit.slice(0, 10))}, {e.zeit.slice(11, 16)}:
                </span>{" "}
                {e.was} <span className="text-muted-foreground">({e.von === "du" ? "von dir" : "von der Verwaltung"})</span>
              </li>
            ))}
          </ul>
        </Gruppe>
      ) : null}

      <Gruppe titel="Tutor-Anmeldungen" zahl={paket.bewerbungen.length}>
        {paket.bewerbungen.length === 0 ? (
          nichtsDa
        ) : (
          <ul className="grid grid-cols-1 gap-1.5">
            {paket.bewerbungen.map((b, i) => (
              <li key={i} className="grid grid-cols-1 gap-0.5 rounded-[10px] bg-card p-2.5 ring-1 ring-linie/70">
                <span className="font-bold">
                  Angelegt am {datumOhneTag(b.angelegtAm.slice(0, 10))} · {bewerbungStatusText[b.status]}
                </span>
                <span className="text-muted-foreground">
                  Fächer: {b.faecher.join(", ")} · Sprachen: {b.sprachen.join(", ")}
                  {b.freieZeiten.length > 0 ? ` · Zeiten: ${b.freieZeiten.join(", ")}` : ""}
                </span>
                <span className="break-words">{b.beschreibung}</span>
                {b.begruendung ? <span className="break-words">Begründung: {b.begruendung}</span> : null}
                {b.verlauf.length > 0 ? (
                  <ul className="mt-1 grid grid-cols-1 gap-1 border-l-2 border-linie pl-2.5">
                    {b.verlauf.map((v, j) => (
                      <li key={j} className="break-words">
                        <span className="text-muted-foreground">
                          {v.von === "du" ? (fuerVerwaltung ? "Antwort" : "Du") : "Verwaltung"}, {datumKurz(v.zeit.slice(0, 10))}:
                        </span>{" "}
                        {v.text}
                      </li>
                    ))}
                  </ul>
                ) : null}
              </li>
            ))}
          </ul>
        )}
      </Gruppe>

      <Gruppe titel="Datenanfragen" zahl={paket.datenAnfragen.length}>
        {paket.datenAnfragen.length === 0 ? (
          nichtsDa
        ) : (
          <ul className="grid grid-cols-1 gap-1.5">
            {paket.datenAnfragen.map((a, i) => (
              <li key={i} className="grid grid-cols-1 gap-0.5 rounded-[10px] bg-card p-2.5 ring-1 ring-linie/70">
                <span>
                  <span className="font-bold">{a.name}</span>{" "}
                  <span className="text-muted-foreground">
                    · gestellt am {datumOhneTag(a.am.slice(0, 10))} · {anfrageErgebnis(a)}
                    {a.erledigtAm ? ` am ${datumOhneTag(a.erledigtAm.slice(0, 10))}` : ""}
                  </span>
                </span>
                {a.notiz && a.status !== "offen" ? <span className="break-words">Antwort der Verwaltung: {a.notiz}</span> : null}
                {/* Für die Person nur der neutrale Satz, für die Verwaltung der genaue Weg (beides liefert meineDaten) */}
                {a.pruefung ? <span className="text-muted-foreground">{fuerVerwaltung ? `Identität geprüft: ${a.pruefung}` : a.pruefung}</span> : null}
              </li>
            ))}
          </ul>
        )}
      </Gruppe>
    </div>
  )
}

/**
 * Das Datenpaket einer Person, erst beim Anzeigen zusammengestellt. Als Inhalt eines Dialogs wird es nur
 * gerechnet, solange der Dialog offen ist, und bleibt beim Ausblenden stehen (sonst fällt der Dialog
 * während des Schließens in sich zusammen).
 */
export function DatenPaketVon({ d, personId, fuerVerwaltung = false }: { d: Daten; personId: string; fuerVerwaltung?: boolean }) {
  const kleidung = useEigeneKleidung(personId)
  return <DatenPaket paket={datenPaket(d, personId, fuerVerwaltung ? "verwaltung" : "person", kleidung)} />
}

/**
 * Was die Person über die Prüfung ihrer Identität liest: nur DASS geprüft wurde. Wie genau (Schulkonto
 * oder persönlich im Sekretariat), steht bei der Verwaltung und im Protokoll.
 */
export function pruefungNeutral(a: Pick<DatenAnfrage, "art" | "pruefung">) {
  return a.pruefung ? pruefungFuerPerson(a.art) : null
}

// ---------------------------------------------------------------------------
// Der Screen
// ---------------------------------------------------------------------------

// Die Abschnitte landen unter der Kopfzeile und der klebenden Leiste mit den Sprungmarken
const sprungmarke = "scroll-mt-34"

export function ProfilScreen() {
  const { ich, bereich, istTutor, persona, daten: d } = useAnsicht()
  const student = bereich === "student"
  const profil = profilVon(d, ich)
  const mitTutorProfil = student && istTutor && !!profil
  const geloescht = persona.person.status === "deaktiviert"

  const marken = [
    { href: "#konto", titel: "Mein Konto" },
    ...(student && !geloescht ? [{ href: "#tutor-profil", titel: mitTutorProfil || persona.person.rollen.includes("tutor") ? "Tutor-Profil" : "Tutor werden" }] : []),
    { href: "#privatsphaere", titel: student ? "Privatsphäre" : "Benachrichtigungen" },
    { href: "#daten", titel: "Meine Daten" },
    { href: "#rechtliches", titel: "Rechtliches" },
  ]

  // @container: Die Karten richten sich nach der Breite dieser Spalte, nicht nach dem Fenster. Auf dem Tablet
  // mit offener Seitenleiste ist die Spalte schmal, obwohl das Fenster breit ist (sonst werden Knöpfe gequetscht).
  return (
    <div className="@container grid w-full max-w-[60rem] grid-cols-1 gap-klein">
      <AbschnittsMarken marken={marken} />

      {geloescht ? (
        <Hinweis art="achtung" titel="Dieses Konto wurde auf Wunsch gelöscht">
          <p>
            Die Verwaltung hat die Löschanfrage erledigt. In der echten App könntest du dich jetzt nicht mehr anmelden. Im Prototyp ist das Konto nur als „deaktiviert“ markiert. Mit „Alles auf
            diesem Gerät löschen“ weiter unten stellst du den Anfangszustand wieder her.
          </p>
        </Hinweis>
      ) : null}

      <KontoKarte d={d} ich={ich} />
      {/* Ein gelöschtes Konto bekommt kein Angebot „Tutor werden“ mehr */}
      {student && !geloescht ? mitTutorProfil ? <TutorBereich d={d} ich={ich} profil={profil} /> : <TutorWerdenKarte d={d} ich={ich} /> : null}
      <PrivatsphaereKarte d={d} ich={ich} />
      <MeineDatenKarte d={d} ich={ich} />
      <RechtlichesKarte kontakt={d.einstellungen.datenschutz.kontakt} />
    </div>
  )
}

/**
 * Sprungmarken zu den Abschnitten. Die Leiste klebt unter der Kopfzeile und zeigt immer, in welchem Abschnitt man gerade
 * ist: Ein Klick gleitet hin (bewegung/sprung.ts), die Markierung wandert mit, auch beim Rollen von Hand.
 * Am Handy ist sie eine Zeile zum Wischen. Eigener Baustein, damit beim Rollen nur die Leiste neu zeichnet.
 */
function AbschnittsMarken({ marken }: { marken: { href: string; titel: string }[] }) {
  const [aktiv, waehle] = useAktiverAbschnitt(marken.map((m) => m.href.slice(1)))
  const reihe = useRef<HTMLUListElement>(null)
  const blende = useRollRand(reihe)
  const ruhig = useWenigerBewegung()

  // Die Marke des Abschnitts rückt in der Leiste von selbst ins Bild (nur seitlich, die Seite bewegt sich nicht)
  useEffect(() => {
    const r = reihe.current
    const marke = r?.querySelector<HTMLElement>("[aria-current]")
    if (!r || !marke || r.scrollWidth <= r.clientWidth) return
    r.scrollTo({ left: marke.offsetLeft - (r.clientWidth - marke.offsetWidth) / 2, behavior: ruhig ? "auto" : "smooth" })
  }, [aktiv, ruhig])

  return (
    <nav
      aria-label="Abschnitte dieser Seite"
      data-licht=""
      // Meldungen („Gespeichert“) erscheinen unter der Leiste, nicht darüber (shell/prototyp-band.tsx)
      data-meldung-darunter=""
      className="sticky top-[4.5rem] z-20 w-fit max-w-full rounded-[14px] bg-card/92 shadow-klein ring-1 ring-linie/70 backdrop-blur-md md:top-[5rem] print:hidden"
    >
      <ul ref={reihe} style={blende} className="relative flex gap-1 overflow-x-auto p-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        <li aria-hidden="true" className="contents">
          <GleitMarke className="rounded-[10px] bg-marke-hell" />
        </li>
        {marken.map((m) => {
          const id = m.href.slice(1)
          const ist = aktiv === id
          return (
            <li key={m.href} className="shrink-0">
              <a
                href={m.href}
                aria-current={ist ? "location" : undefined}
                onClick={() => waehle(id)}
                className={cn(
                  "relative flex h-10 items-center rounded-[10px] px-3.5 text-small font-bold whitespace-nowrap transition-colors outline-none focus-visible:ring-3 focus-visible:ring-ring/50 md:h-9",
                  ist ? "text-marke-tief" : "text-muted-foreground hover:bg-vertieft hover:text-foreground"
                )}
              >
                {ist ? <GleitZiel className="rounded-[10px] bg-marke-hell" /> : null}
                <span className="relative">{m.titel}</span>
              </a>
            </li>
          )
        })}
      </ul>
    </nav>
  )
}

type Teil = { d: Daten; ich: string }

// ---------------------------------------------------------------------------
// (a) Mein Konto
// ---------------------------------------------------------------------------

function KontoKarte({ d, ich }: Teil) {
  const { persona, bereich } = useAnsicht()
  const [frage, setFrage] = useState(false)
  const foto = useFotoVerwaltung(ich)
  const { hintergrund } = useAvatar(ich)
  const laeuft = d.datenAnfragen.some((a) => a.personId === ich && a.art === "berichtigung" && a.status === "offen")
  const person = persona.person
  const geloescht = person.status === "deaktiviert"
  // Die Rolle im Konto, nicht die gerade gewählte Ansicht: Wer nur den Schüler-Bereich ansieht, bleibt trotzdem Tutorin
  const rolle = bereich === "student" ? (person.rollen.includes("tutor") ? "Schülerin & Tutorin" : "Schülerin") : persona.rolleLabel
  const angaben: [name: string, wert: string, symbol: LucideIcon][] = [["Rolle", rolle, UserRound]]
  if (persona.klasse) angaben.unshift(["Klasse", persona.klasse, UsersRound])
  if (bereich !== "student" && person.email) angaben.push(["Schul-Adresse", person.email, Mail])
  // Name und Klasse kommen vom Konto; das Foto bestimmt die Person selbst (wenn es gerade geht)
  const herkunft = bereich === "plattform" ? "Name und Rolle gehören zu deinem Plattform-Konto" : `${persona.klasse ? "Name und Klasse" : "Name und Rolle"} kommen vom Schulkonto`
  const hinweis = geloescht ? null : fotoHinweis(foto, bereich === "plattform")
  const knoepfe = foto.hatKnoepfe || bereich === "student"

  return (
    <div id="konto" className={sprungmarke}>
      <section className="@container overflow-hidden rounded-card bg-card shadow-weich ring-1 ring-linie/70">
        {/* Farbband in der eigenen Farbe, wie im Konto-Menü: links winkt die Figur (oder das Foto), daneben stehen Name, Klasse und Rolle */}
        <div
          className="relative flex min-h-36 items-stretch gap-2 pr-5 pl-2 after:pointer-events-none after:absolute after:inset-x-0 after:bottom-0 after:h-[3px] after:bg-tinte/7 @lg:min-h-48 @lg:gap-6 @lg:pl-6"
          style={{ backgroundColor: hintergrundFarbe[hintergrund] }}
        >
          {/* Feste Höhe: Ist der Text daneben höher, würde die winkende Hand sonst seitlich abgeschnitten */}
          <FotoBuehne f={foto} className="h-40 w-30 shrink-0 self-end @lg:h-48 @lg:w-48" />
          <div className="grid min-w-0 flex-1 grid-cols-1 content-center gap-1.5 py-4">
            <h2 className="font-sans text-label text-foreground/85 uppercase">Mein Konto</h2>
            <p className="font-heading text-h1 leading-[1.1] text-balance break-words">{persona.name}</p>
            <ul className="flex flex-wrap gap-1.5 pt-1">
              {angaben.map(([name, wert, Symbol]) => (
                <li key={name}>
                  <KartenMarke className="h-auto min-h-7 py-1">
                    <Symbol className="size-3.5 shrink-0 text-marke dark:text-marke-tief" aria-hidden="true" />
                    <span className="sr-only">{name}: </span>
                    <span className="min-w-0 wrap-anywhere">{wert}</span>
                  </KartenMarke>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 p-5 md:p-6">
          {knoepfe ? (
            // Am Handy teilen sich die Knöpfe eine Zeile
            <div className="flex flex-wrap gap-2 @max-lg:[&>*:not(.px-0)]:flex-1 @max-lg:[&>*:not(.px-0)]:px-2.5">
              <FotoKnoepfe f={foto} kompakt />
              {bereich === "student" ? (
                <Button asChild variant="outline">
                  <Link href="/look">
                    <Palette />
                    Figur ändern
                  </Link>
                </Button>
              ) : null}
            </div>
          ) : null}
          {hinweis ? (
            <p className="flex items-start gap-2 text-small text-muted-foreground">
              <Camera className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
              <span>
                {hinweis}
                {foto.aenderbar ? " Im Prototyp bleibt es nur in diesem Browser." : ""}
              </span>
            </p>
          ) : null}
          {foto.elemente}

          <div className={cn("flex flex-col gap-3 @xl:flex-row @xl:items-center @xl:justify-between", (knoepfe || hinweis) && "border-t border-linie/70 pt-4")}>
            <p className="text-small text-muted-foreground">
              {herkunft}. Stimmt etwas nicht? {bereich === "plattform" ? "Im Prototyp geht die Anfrage an die Verwaltung der Schule." : "Dann korrigiert es die Schule dort."}
            </p>
            <Button variant="outline" disabled={laeuft || geloescht} onClick={() => setFrage(true)} className="shrink-0">
              <PencilLine />
              {laeuft ? "Berichtigung angefragt" : "Berichtigung anfragen"}
            </Button>
          </div>
        </div>
      </section>
      <Rueckfrage
        open={frage}
        onOpenChange={setFrage}
        icon={PenLine}
        titel="Berichtigung anfragen?"
        text={`Die Verwaltung bekommt Bescheid, dass an ${persona.klasse ? "deinem Namen oder deiner Klasse" : "deinen Angaben"} etwas nicht stimmt, und meldet sich bei dir. Sie antwortet innerhalb eines Monats. Du musst hier nichts eintippen.`}
        bestaetigen="Anfrage senden"
        onBestaetigen={() => {
          datenAnfrageStellen(ich, "berichtigung")
          toast.success("Berichtigung angefragt", { description: "Du findest die Anfrage unten bei „Meine Daten“." })
        }}
      />
    </div>
  )
}

// ---------------------------------------------------------------------------
// (b) Tutor-Profil
// ---------------------------------------------------------------------------

const wochentage: Wochentag[] = ["Mo", "Di", "Mi", "Do", "Fr"]
const sprachenListe = ["Bosnisch/Kroatisch/Serbisch", "Deutsch", "Englisch", "Italienisch", "Slowenisch", "Spanisch", "Türkisch"]
// Uhrzeiten im Halbstundentakt, 07:30 bis 18:00 (wie bei der Bewerbung)
const uhrzeiten: Uhrzeit[] = Array.from({ length: 22 }, (_, i) => {
  const minuten = 7 * 60 + 30 + i * 30
  return `${String(Math.floor(minuten / 60)).padStart(2, "0")}:${String(minuten % 60).padStart(2, "0")}`
})
const MAX_ZEITEN = 8
const MIN_TEXT = 40
const MAX_TEXT = 400

type Entwurf = Pick<TutorProfil, "faecher" | "sprachen" | "beschreibung" | "freieZeiten" | "online" | "vorOrt" | "pausiert">

const ausProfil = (p: TutorProfil): Entwurf => ({
  faecher: p.faecher,
  sprachen: p.sprachen,
  beschreibung: p.beschreibung,
  freieZeiten: p.freieZeiten,
  online: p.online,
  vorOrt: p.vorOrt,
  pausiert: p.pausiert,
})

function zeitFehler(zeiten: FreieZeit[], i: number) {
  const z = zeiten[i]
  if (z.von >= z.bis) return "Das Ende muss nach dem Beginn liegen."
  if (zeiten.some((a, j) => j !== i && a.tag === z.tag && a.von < z.bis && z.von < a.bis)) return "Überschneidet sich mit einer anderen Zeit am selben Tag."
  return undefined
}

function TutorBereich({ d, ich, profil }: Teil & { profil: TutorProfil }) {
  // Entwurf nur, solange etwas geändert ist. Sonst zeigt das Formular immer den gespeicherten Stand
  // (auch wenn er sich in einem anderen Tab ändert oder der Prototyp zurückgesetzt wird).
  const [entwurf, setEntwurf] = useState<Entwurf | null>(null)
  const [versucht, setVersucht] = useState(false)
  const [zurueckgeben, setZurueckgeben] = useState(false)
  const gespeichert = ausProfil(profil)
  const wert = entwurf ?? gespeichert
  const geaendert = entwurf !== null && JSON.stringify(entwurf) !== JSON.stringify(gespeichert)
  const aendere = (teil: Partial<Entwurf>) => setEntwurf((alt) => ({ ...(alt ?? gespeichert), ...teil }))

  const onlineErlaubt = d.einstellungen.module.online
  const text = wert.beschreibung.trim()
  const fehler = {
    faecher: wert.faecher.length === 0 ? "Wähl mindestens ein Fach." : undefined,
    sprachen: wert.sprachen.length === 0 ? "Wähl mindestens eine Sprache." : undefined,
    beschreibung: text.length < MIN_TEXT ? `Schreib mindestens ${MIN_TEXT} Zeichen (noch ${MIN_TEXT - text.length}).` : text.length > MAX_TEXT ? `Höchstens ${MAX_TEXT} Zeichen.` : undefined,
    zeiten: wert.freieZeiten.length === 0 ? "Trag mindestens eine freie Zeit ein." : wert.freieZeiten.some((_, i) => zeitFehler(wert.freieZeiten, i)) ? "Bitte prüf die markierten Zeiten." : undefined,
    ort: !(wert.online && onlineErlaubt) && !wert.vorOrt ? "Schalte mindestens eines ein: online oder vor Ort." : undefined,
  }
  const hatFehler = Object.values(fehler).some(Boolean)
  // Fehler erst zeigen, wenn jemand etwas geändert oder zu speichern versucht hat
  const zeige = (f?: string) => (geaendert || versucht ? f : undefined)

  // Auswahl aus den Fächern der Schule; was schon im Profil steht, bleibt wählbar
  const faecherWahl = [...new Set([...d.einstellungen.faecher, ...wert.faecher])]
  const sprachenWahl = [...new Set([...sprachenListe, ...wert.sprachen])]
  const kommende = anstehende(d, ich, ["tutor"]).length

  function setzeZeit(i: number, teil: Partial<FreieZeit>) {
    aendere({
      freieZeiten: wert.freieZeiten.map((z, j) => {
        if (j !== i) return z
        const neu = { ...z, ...teil }
        // Wer den Beginn hinter das Ende schiebt, bekommt automatisch eine Stunde
        if (teil.von && neu.von >= neu.bis) neu.bis = uhrzeiten[Math.min(uhrzeiten.indexOf(neu.von) + 2, uhrzeiten.length - 1)]
        return neu
      }),
    })
  }

  function speichern() {
    setVersucht(true)
    if (hatFehler) {
      toast.error("Noch nicht gespeichert", { description: "Bitte prüf die markierten Angaben." })
      return
    }
    profilSpeichern(ich, {
      ...wert,
      online: wert.online && onlineErlaubt,
      beschreibung: text,
      sprachen: sprachenWahl.filter((s) => wert.sprachen.includes(s)),
      freieZeiten: [...wert.freieZeiten].sort((a, b) => wochentage.indexOf(a.tag) - wochentage.indexOf(b.tag) || a.von.localeCompare(b.von)),
    })
    setEntwurf(null)
    setVersucht(false)
    toast.success("Tutor-Profil gespeichert", {
      description: wert.pausiert ? "Dein Profil ist pausiert und steht nicht in der Suche." : "So sehen es jetzt alle an deiner Schule.",
    })
  }

  return (
    <div id="tutor-profil" className={sprungmarke}>
      <Panel icon={GraduationCap} title="Tutor-Profil" description="Das sehen andere, wenn sie eine Tutorin oder einen Tutor suchen.">
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_19rem] lg:items-start">
          <div className="grid min-w-0 grid-cols-1 gap-6">
            <div className="grid grid-cols-1 gap-2">
              <h3 className="font-heading text-h3">Fächer</h3>
              <ChipAuswahl label="Fächer" werte={faecherWahl} gewaehlt={wert.faecher} onChange={(faecher) => aendere({ faecher })} zeichen={(f) => <FachZeichen fach={f} />} />
              <FeldFehler text={zeige(fehler.faecher)} />
            </div>

            <div className="grid grid-cols-1 gap-2">
              <h3 className="font-heading text-h3">Sprachen, in denen du erklären kannst</h3>
              <ChipAuswahl label="Sprachen" werte={sprachenWahl} gewaehlt={wert.sprachen} onChange={(sprachen) => aendere({ sprachen })} />
              <FeldFehler text={zeige(fehler.sprachen)} />
            </div>

            <Feld
              label="Über dich als Tutorin oder Tutor"
              hinweis={`${text.length} von ${MAX_TEXT} Zeichen, mindestens ${MIN_TEXT}. Bitte keine Gesundheits- oder Familienangaben.`}
              fehler={zeige(fehler.beschreibung)}
            >
              {(id) => (
                <Textarea
                  id={id}
                  value={wert.beschreibung}
                  maxLength={MAX_TEXT + 50}
                  rows={4}
                  aria-invalid={!!zeige(fehler.beschreibung)}
                  onChange={(e) => aendere({ beschreibung: e.target.value })}
                  placeholder="Wie erklärst du? Was soll man mitbringen?"
                />
              )}
            </Feld>

            <div className="grid grid-cols-1 gap-2.5">
              <div className="grid grid-cols-1 gap-0.5">
                <h3 className="font-heading text-h3">Freie Zeiten</h3>
                <p className="text-small text-muted-foreground">In diesen Zeiten kann man dich anfragen. Du bestätigst jeden Termin einzeln.</p>
              </div>
              {wert.freieZeiten.length === 0 ? (
                <p className="rounded-tile border-2 border-dashed border-linie px-4 py-5 text-center text-small text-muted-foreground">Noch keine freie Zeit eingetragen.</p>
              ) : (
                <ul className="grid grid-cols-1 gap-2">
                  {wert.freieZeiten.map((z, i) => {
                      const f = zeitFehler(wert.freieZeiten, i)
                      const name = `${wochentagLang[z.tag]}, ${z.von}–${z.bis}`
                      return (
                        <li
                          key={i}
                          className={cn("@container grid grid-cols-1 gap-1.5 rounded-tile bg-vertieft/70 p-2 ring-1", f ? "ring-schlecht/60" : "ring-linie/70")}
                        >
                          {/* Schmal (Handy, oder neben der Vorschau): Wochentag und „Entfernen“ oben, die zwei Uhrzeiten darunter.
                              Erst wenn die Zeile selbst breit genug ist (gemessen an ihr, nicht am Fenster), steht alles nebeneinander.
                              So wird „ab 14:00“ nie abgeschnitten. */}
                          <div className="grid grid-cols-[minmax(0,1fr)_2.5rem] gap-2 @lg:grid-cols-[minmax(0,1.2fr)_minmax(0,2fr)_2.5rem]">
                            <Select value={z.tag} onValueChange={(tag) => setzeZeit(i, { tag: tag as Wochentag })}>
                              <SelectTrigger className="w-full" aria-label={`Wochentag, Zeit ${i + 1}`}>
                                <SelectValue />
                              </SelectTrigger>
                              <SelectContent>
                                {wochentage.map((t) => (
                                  <SelectItem key={t} value={t}>
                                    {wochentagLang[t]}
                                  </SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                            <div className="col-span-2 row-start-2 grid grid-cols-2 gap-2 @lg:col-span-1 @lg:col-start-2 @lg:row-start-1">
                            <Select value={z.von} onValueChange={(von) => setzeZeit(i, { von })}>
                              <SelectTrigger className="w-full" aria-label={`Von, Zeit ${i + 1}`}>
                                <SelectValue />
                              </SelectTrigger>
                              <SelectContent>
                                {uhrzeiten.slice(0, -1).map((u) => (
                                  <SelectItem key={u} value={u}>
                                    ab {u}
                                  </SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                            <Select value={z.bis} onValueChange={(bis) => setzeZeit(i, { bis })}>
                              <SelectTrigger className="w-full" aria-label={`Bis, Zeit ${i + 1}`}>
                                <SelectValue />
                              </SelectTrigger>
                              <SelectContent>
                                {uhrzeiten.slice(1).map((u) => (
                                  <SelectItem key={u} value={u}>
                                    bis {u}
                                  </SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                            </div>
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon"
                              className="col-start-2 row-start-1 @lg:col-start-3"
                              aria-label={`Zeit entfernen: ${name}`}
                              onClick={() => aendere({ freieZeiten: wert.freieZeiten.filter((_, j) => j !== i) })}
                            >
                              <X />
                            </Button>
                          </div>
                          {f ? (
                            <p className="px-1 text-small font-bold text-schlecht-text" role="alert">
                              {f}
                            </p>
                          ) : null}
                        </li>
                      )
                    })}
                </ul>
              )}
              <FeldFehler text={wert.freieZeiten.length === 0 ? zeige(fehler.zeiten) : undefined} />
              {wert.freieZeiten.length < MAX_ZEITEN ? (
                <Button
                  type="button"
                  variant="outline"
                  className="w-fit"
                  onClick={() => {
                    const frei = wochentage.find((t) => !wert.freieZeiten.some((z) => z.tag === t)) ?? "Mo"
                    aendere({ freieZeiten: [...wert.freieZeiten, { tag: frei, von: "14:00", bis: "15:00" }] })
                  }}
                >
                  <Plus />
                  Zeit hinzufügen
                </Button>
              ) : (
                <p className="text-small text-muted-foreground">Mehr als {MAX_ZEITEN} Zeiten gehen nicht.</p>
              )}
            </div>

            <div className="grid grid-cols-1 gap-3">
              <h3 className="font-heading text-h3">Wo du Nachhilfe gibst</h3>
              <SchalterZeile
                titel="Online"
                text={onlineErlaubt ? "Im Session-Raum der App." : "Deine Schule hat Online-Nachhilfe ausgeschaltet."}
                an={wert.online && onlineErlaubt}
                disabled={!onlineErlaubt}
                onChange={(online) => aendere({ online })}
              />
              <SchalterZeile titel="Vor Ort" text="In der Schule, zum Beispiel in der Bibliothek. Den Raum nennst du beim Bestätigen." an={wert.vorOrt} onChange={(vorOrt) => aendere({ vorOrt })} />
              <FeldFehler text={zeige(fehler.ort)} />
            </div>

            {elternOkOffen(d, ich) ? (
              <Hinweis art="datenschutz" titel="Dein Profil ist gerade nicht sichtbar">
                <p>Solange das Okay deiner Eltern fehlt, steht dein Tutor-Profil nicht in der Suche, und niemand kann dich buchen. Sobald die Verwaltung die Zustimmung einträgt, ist es wieder da.</p>
              </Hinweis>
            ) : null}

            <div className="rounded-tile bg-vertieft/70 p-4">
              <SchalterZeile
                titel="Profil pausieren"
                text="Du stehst dann nicht in der Suche und bekommst keine neuen Anfragen. Bestehende Termine bleiben, deine Stunden auch."
                an={wert.pausiert}
                onChange={(pausiert) => aendere({ pausiert })}
              />
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <Button type="button" size="lg" disabled={!geaendert} onClick={speichern}>
                {geaendert ? <Save /> : <Check />}
                {geaendert ? "Änderungen speichern" : "Alles gespeichert"}
              </Button>
              {geaendert ? (
                <Button
                  type="button"
                  size="lg"
                  variant="ghost"
                  onClick={() => {
                    setEntwurf(null)
                    setVersucht(false)
                  }}
                >
                  <Undo2 />
                  Verwerfen
                </Button>
              ) : null}
              <p className="text-small text-muted-foreground" role="status">
                {geaendert ? "Du hast ungespeicherte Änderungen." : ""}
              </p>
            </div>
          </div>

          <TutorVorschau d={d} ich={ich} wert={wert} onlineErlaubt={onlineErlaubt} />
        </div>
      </Panel>

      <div className="mt-klein flex flex-col gap-3 rounded-card border-2 border-dashed border-linie p-5 @xl:flex-row @xl:items-center @xl:justify-between md:p-6">
        <div className="grid grid-cols-1 gap-0.5">
          <h2 className="font-heading text-h3">Tutor-Rolle zurückgeben</h2>
          <p className="text-small text-muted-foreground">Wenn du gar keine Nachhilfe mehr geben willst. Für eine Pause reicht der Schalter „Profil pausieren“.</p>
        </div>
        <Button type="button" variant="destructive" className="shrink-0" onClick={() => setZurueckgeben(true)}>
          <UserRoundX />
          Rolle zurückgeben
        </Button>
      </div>
      <Rueckfrage
        open={zurueckgeben}
        onOpenChange={setZurueckgeben}
        icon={UserX}
        titel="Tutor-Rolle wirklich zurückgeben?"
        text={
          <>
            {kommende === 0
              ? "Du hast keine kommenden Termine als Tutorin oder Tutor."
              : kommende === 1
                ? "Dein kommender Termin als Tutorin oder Tutor wird abgesagt, die Schülerin oder der Schüler bekommt Bescheid."
                : `Deine ${kommende} kommenden Termine und offenen Anfragen als Tutorin oder Tutor werden abgesagt, alle Betroffenen bekommen Bescheid.`}{" "}
            Dein Profil verschwindet aus der Suche. Deine gegebenen Stunden bleiben für das Zertifikat erhalten. Willst du später wieder Nachhilfe geben, bewirbst du dich neu.
          </>
        }
        bestaetigen="Rolle zurückgeben"
        gefaehrlich
        onBestaetigen={() => {
          tutorRolleZurueckgeben(ich)
          setEntwurf(null)
          setVersucht(false)
          toast.success("Tutor-Rolle zurückgegeben", { description: "Danke für deine Nachhilfe. Deine Stunden bleiben erhalten." })
        }}
      />
    </div>
  )
}

function FeldFehler({ text }: { text?: string }) {
  if (!text) return null
  return (
    <p className="text-small font-bold text-schlecht-text" role="alert">
      {text}
    </p>
  )
}

/** So sehen andere die Karte: mit den Privatsphäre-Einstellungen der Person und dem aktuellen Entwurf */
function TutorVorschau({ d, ich, wert, onlineErlaubt }: Teil & { wert: Entwurf; onlineErlaubt: boolean }) {
  const p = d.privatsphaere[ich]
  const klasse = klasseFuer(d, ich)
  const onlinePunkt = !!p?.onlineStatus && d.einstellungen.datenschutz.onlineStatusErlaubt
  return (
    <aside aria-label="Vorschau deiner Tutor-Karte" className="grid grid-cols-1 gap-2 lg:sticky lg:top-34">
      <p className="text-label text-muted-foreground uppercase">So sehen dich andere</p>
      {/* Aufgebaut wie die Karte in der Übersicht (tutors/tutor-flip-card.tsx), aber mit allem auf einer Seite */}
      <div data-neigung="" className={cn("overflow-hidden rounded-card bg-card shadow-weich ring-1 ring-linie/70 transition-opacity", wert.pausiert && "opacity-60")}>
        <div className="relative h-44 w-full overflow-hidden">
          <KartenBild tutorId={ich} />
          <div className="absolute top-3 left-3 flex flex-wrap gap-1.5">
            <KartenMarke>{klasse ? `Klasse ${klasse}` : "Klasse ausgeblendet"}</KartenMarke>
            {onlinePunkt ? (
              <KartenMarke>
                <span className="size-2 rounded-full bg-gut" aria-hidden="true" />
                online
              </KartenMarke>
            ) : null}
          </div>
        </div>
        <div className="grid grid-cols-1 gap-3 p-4">
          <div className="grid grid-cols-1 gap-0.5">
            <p className="font-heading text-h3 break-words">{nameFuer(d, ich)}</p>
            <p className="text-small text-muted-foreground">
              {[wert.vorOrt ? ortName["vor-ort"] : null, wert.online && onlineErlaubt ? ortName.online : null].filter(Boolean).join(" · ") || "Noch kein Ort gewählt"}
            </p>
          </div>
          {wert.faecher.length > 0 ? <FachTags faecher={wert.faecher} /> : <p className="text-small text-muted-foreground">Noch kein Fach gewählt.</p>}
          <p className="text-small break-words">{wert.beschreibung.trim() || "Noch keine Beschreibung."}</p>
          <ul className="grid grid-cols-1 gap-2 text-small">
            <li className="flex items-start gap-2">
              <Clock className="mt-0.5 size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
              <span className="sr-only">Freie Zeiten: </span>
              {wert.freieZeiten.length === 0 ? (
                <span className="text-muted-foreground">Keine freie Zeit eingetragen</span>
              ) : (
                // Jede Zeit bleibt in einer Zeile: „Do 13:30–15:00“ soll nicht mitten in der Uhrzeit umbrechen
                <span className="flex flex-wrap gap-x-3 gap-y-0.5 font-semibold">
                  {wert.freieZeiten.map((z, i) => (
                    <span key={i} className="whitespace-nowrap tabular-nums">
                      {z.tag} {z.von}–{z.bis}
                    </span>
                  ))}
                </span>
              )}
            </li>
            <li className="flex items-start gap-2">
              <Languages className="mt-0.5 size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
              <span>
                <span className="sr-only">Sprachen: </span>
                {wert.sprachen.join(", ") || <span className="text-muted-foreground">Keine Sprache gewählt</span>}
              </span>
            </li>
            {p?.stundenZeigen ? (
              <li className="flex items-start gap-2">
                <GraduationCap className="mt-0.5 size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
                {stundenText(gegebeneMinuten(d, ich))} Stunden in diesem Schuljahr
              </li>
            ) : null}
          </ul>
        </div>
      </div>
      {wert.pausiert ? (
        <p className="flex items-center gap-2 text-small">
          <StatusBadge status="pausiert" />
          <span className="text-muted-foreground">Für andere gerade nicht sichtbar.</span>
        </p>
      ) : (
        <p className="text-small text-muted-foreground">
          {p?.stundenZeigen ? "Deine Stunden sind sichtbar." : "Deine Stunden sind verborgen."} Das und den grünen Punkt stellst du unter <a href="#privatsphaere" className="font-bold text-marke-tief underline underline-offset-2">Privatsphäre</a> ein.
        </p>
      )}
    </aside>
  )
}

function TutorWerdenKarte({ d, ich }: Teil) {
  const { persona, istTutor } = useAnsicht()
  const [, setNurSchueler] = useNurSchueler()
  const bewerbung = d.bewerbungen.find((b) => b.personId === ich && (b.status === "blatt" || b.status === "offen" || b.status === "rueckfrage"))
  // Wer schon Tutorin oder Tutor ist und sich gerade nur den Schüler-Bereich ansieht, soll nicht „Tutor werden“ lesen
  if (persona.person.rollen.includes("tutor") && !istTutor) {
    return (
      <div id="tutor-profil" className={sprungmarke}>
        <section className="flex flex-col gap-4 rounded-card bg-lila/60 p-5 ring-1 ring-linie/70 @xl:flex-row @xl:items-center @xl:justify-between md:p-6">
          <div className="flex items-start gap-3.5">
            <SymbolKachel icon={GraduationCap} ton="karte" />
            <div className="grid grid-cols-1 gap-0.5">
              <h2 className="font-heading text-h3">Dein Tutor-Profil ist gerade ausgeblendet</h2>
              <p className="text-small text-foreground/80">
                Du siehst dir nur den Schüler-Bereich an. Für andere bleibt dein Profil trotzdem sichtbar und buchbar. Bearbeiten oder pausieren kannst du es im Tutor-Bereich.
              </p>
            </div>
          </div>
          <Button type="button" className="shrink-0" onClick={() => setNurSchueler(false)}>
            Tutor-Bereich zeigen
            <ArrowRight />
          </Button>
        </section>
      </div>
    )
  }
  return (
    <div id="tutor-profil" className={sprungmarke}>
      <section className="flex flex-col gap-4 rounded-card bg-lila/60 p-5 ring-1 ring-linie/70 @xl:flex-row @xl:items-center @xl:justify-between md:p-6">
        <div className="flex items-start gap-3.5">
          <SymbolKachel icon={GraduationCap} ton="karte" />
          <div className="grid grid-cols-1 gap-0.5">
            <h2 className="font-heading text-h3">{bewerbung ? "Deine Tutor-Bewerbung läuft" : "Selbst Nachhilfe geben?"}</h2>
            <p className="text-small text-foreground/80">
              {bewerbung
                ? bewerbung.status === "rueckfrage"
                  ? "Die Verwaltung hat eine Rückfrage an dich."
                  : "Die Verwaltung sieht sie sich an und meldet sich."
                : "Ein Tutor-Profil gibt es erst, wenn du dich bewirbst und die Verwaltung dich freischaltet. Es ist freiwillig."}
            </p>
          </div>
        </div>
        <Button asChild className="shrink-0">
          <Link href="/tutor-werden">
            {bewerbung ? "Zur Bewerbung" : "Tutor werden"}
            <ArrowRight />
          </Link>
        </Button>
      </section>
    </div>
  )
}

// ---------------------------------------------------------------------------
// (c) Privatsphäre
// ---------------------------------------------------------------------------

function PrivatsphaereKarte({ d, ich }: Teil) {
  const { bereich, istTutor, persona } = useAnsicht()
  const student = bereich === "student"
  const p = d.privatsphaere[ich]
  const schule = d.einstellungen
  const [zuletzt, setZuletzt] = useState<keyof Privatsphaere | null>(null)
  const timer = useRef<number | null>(null)
  // Seiten bleiben beim Wechseln im Hintergrund bestehen. Wer mitten in den zwei Sekunden weggeht, soll
  // beim Zurückkommen kein stehen gebliebenes „Gespeichert“ sehen: Timer beenden und das Häkchen gleich mit.
  useEffect(
    () => () => {
      if (!timer.current) return
      window.clearTimeout(timer.current)
      timer.current = null
      setZuletzt(null)
    },
    []
  )

  if (!p) return null

  /** Sofort speichern und kurz ein Häkchen an der Zeile zeigen */
  function speichere<K extends keyof Privatsphaere>(name: K, wert: Privatsphaere[K]) {
    privatsphaereSpeichern(ich, { [name]: wert } as Partial<Privatsphaere>)
    setZuletzt(name)
    if (timer.current) window.clearTimeout(timer.current)
    timer.current = window.setTimeout(() => {
      timer.current = null
      setZuletzt(null)
    }, 2000)
  }

  const schalter = (name: Exclude<keyof Privatsphaere, "werDarfSchreiben">, titel: string, text: string, gesperrt?: string) => (
    <Einstellung key={name} titel={titel} text={gesperrt ?? text} an={gesperrt ? false : p[name]} disabled={!!gesperrt} gespeichert={zuletzt === name} onChange={(an) => speichere(name, an)} />
  )
  const vorname = persona.vorname
  const kurz = `${vorname} ${persona.nachname.charAt(0)}.`
  // `nameFuer()` zeigt Tutorinnen und Tutoren immer mit vollem Namen, egal welche Ansicht gerade gewählt ist.
  // Darum richtet sich die Sperre nach der Rolle im Konto und nicht nach dem Umschalter „Schüler / Schüler & Tutor“.
  // Gesperrt nur, solange das Tutor-Profil wirklich in der Suche steht (pausiert gilt die Abkürzung wieder)
  const hatTutorRolle = stehtInSuche(d, ich)

  return (
    <div id="privatsphaere" className={sprungmarke}>
      <Panel
        icon={student ? ShieldCheck : Bell}
        ton={student ? "minze" : "butter"}
        title={student ? "Privatsphäre" : "Benachrichtigungen"}
        description={
          student
            ? "Du bestimmst, was andere von dir sehen. Jede Änderung gilt sofort."
            : bereich === "plattform"
              ? "Für diese Rolle gibt es hier nichts einzustellen."
              : appConfig.emails
                ? "Wofür du eine E-Mail bekommen möchtest. Jede Änderung gilt sofort."
                : "Hinweise bekommst du über die Glocke oben rechts."
        }
      >
        <p className="sr-only" role="status">
          {zuletzt ? `Gespeichert: ${privatsphaereNamen[zuletzt]}` : ""}
        </p>
        <div className="grid grid-cols-1 gap-7">
          {student ? (
            <>
              <EinstellGruppe icon={Eye} ton="himmel" titel="Was andere von dir sehen">
                {schalter(
                  "nachnameKurz",
                  `Für Mitschüler als „${kurz}“ erscheinen`,
                  "Dein Nachname wird für andere Schülerinnen und Schüler abgekürzt. Lehrpersonen und Verwaltung sehen ihn immer ganz.",
                  hatTutorRolle
                    ? `Gesperrt, solange dein Tutor-Profil in der Suche steht: Tutorinnen und Tutoren erscheinen mit vollem Namen, damit man sie findet.${istTutor ? "" : " Das gilt auch, wenn du dir gerade nur den Schüler-Bereich ansiehst."} Pausierst du dein Profil oder gibst die Tutor-Rolle zurück, gilt die Abkürzung wieder.`
                    : undefined
                )}
                {schalter("klasseZeigen", "Klasse zeigen", "Andere Schülerinnen und Schüler sehen neben deinem Namen deine Klasse.")}
                {schalter(
                  "onlineStatus",
                  "Online-Status zeigen",
                  "Ein grüner Punkt zeigt anderen, dass du gerade in der App bist.",
                  schule.datenschutz.onlineStatusErlaubt ? undefined : "Deine Schule hat den Online-Status für alle ausgeschaltet."
                )}
                {istTutor ? schalter("stundenZeigen", "Gegebene Stunden zeigen", "Auf deiner Tutor-Karte steht, wie viele Stunden Nachhilfe du in diesem Schuljahr gegeben hast.") : null}
              </EinstellGruppe>

              {schule.module.chat ? (
                <EinstellGruppe icon={MessageCircle} ton="lila" titel="Nachrichten">
                  <div className="grid grid-cols-1 gap-2">
                    <Feld label="Wer darf dir schreiben?">
                      {(id) => (
                        <Select value={p.werDarfSchreiben} onValueChange={(w) => speichere("werDarfSchreiben", w as WerDarfSchreiben)}>
                          <SelectTrigger id={id} className="w-full sm:w-80">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            {(Object.keys(schreibenText) as WerDarfSchreiben[]).map((w) => (
                              <SelectItem key={w} value={w}>
                                {schreibenText[w]}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      )}
                    </Feld>
                    <p className="flex flex-wrap items-center gap-x-2 text-small text-muted-foreground">
                      <span>
                        Gilt für neue Unterhaltungen. Bestehende bleiben, dort kannst du einzelne Personen blockieren.
                        {istTutor ? " Als Tutorin oder Tutor bleibst du für Anfragen immer erreichbar." : ""} Lehrpersonen und Verwaltung dürfen dir schreiben, wenn es um Kurse oder
                        Organisatorisches geht.
                      </span>
                      <GespeichertZeichen sichtbar={zuletzt === "werDarfSchreiben"} />
                    </p>
                  </div>
                  {schalter("lesebestaetigung", "Lesebestätigung senden", "Andere sehen, ob du ihre Nachricht gelesen hast. Ist das aus, siehst du es bei ihnen auch nicht.")}
                </EinstellGruppe>
              ) : null}

              {schule.module.online ? (
                <EinstellGruppe icon={Video} ton="pfirsich" titel="Session-Raum" text="So betrittst du einen Online-Termin. Im Raum kannst du beides jederzeit umschalten.">
                  {schalter("kameraAn", "Kamera beim Betreten an", "Ist das aus, sieht dich niemand, bis du die Kamera selbst einschaltest.")}
                  {schalter("mikroAn", "Mikrofon beim Betreten an", "Ist das aus, hört dich niemand, bis du das Mikrofon selbst einschaltest.")}
                </EinstellGruppe>
              ) : null}
            </>
          ) : null}

          {/* Zum Start verschickt die App keine E-Mails (appConfig.emails): Dann gibt es hier auch nichts zu wählen */}
          {!appConfig.emails ? (
            <EinstellGruppe icon={Bell} ton="butter" titel={student ? "Benachrichtigungen" : undefined}>
              <Hinweis art="info" titel="Hinweise kommen über die Glocke">
                <p>Die App verschickt keine E-Mails. Was für dich neu ist, steht bei der Glocke oben rechts und auf der Startseite.</p>
              </Hinweis>
            </EinstellGruppe>
          ) : (
          <EinstellGruppe icon={Mail} ton="butter" titel={student ? "E-Mail-Benachrichtigungen" : undefined}>
            {student ? schalter("mailTermine", "Termine", "Neue Anfragen, Bestätigungen, Absagen und die Frage „Hat es stattgefunden?“.") : null}
            {bereich !== "plattform" && schule.module.chat ? schalter("mailNachrichten", "Nachrichten", "Wenn dir jemand schreibt. Die E-Mail enthält nie den Text der Nachricht.") : null}
            {(student || bereich === "lehrperson") && schule.module.foerderkurse
              ? schalter("mailKurse", "Förderkurse", student ? "Neue Kurse für deine Klasse, ein frei gewordener Platz, abgesagte Termine." : "Neue Anmeldungen und Abmeldungen in deinen Förderkursen.")
              : null}
            {bereich === "schuladmin" ? (
              <Hinweis art="info">
                <p>Über offene Bewerbungen, Klärungsfälle und Datenanfragen informiert dich die App immer über die Glocke. Das lässt sich nicht abschalten, weil Fristen daran hängen.</p>
              </Hinweis>
            ) : null}
            {bereich === "plattform" ? (
              <Hinweis art="info">
                <p>Für den Plattform-Admin gibt es keine E-Mail-Benachrichtigungen. Hinweise zu Schulen und Lizenzen kommen über die Glocke.</p>
              </Hinweis>
            ) : (
              <Hinweis art="info" titel="Der Prototyp verschickt keine E-Mails">
                <p>
                  Deine Wahl wird gespeichert. In der echten App gehen E-Mails nur an deine Schul-Adresse und enthalten so wenig wie möglich: zum Beispiel „Du hast eine neue Nachricht“, aber
                  nicht, von wem oder was drinsteht.
                </p>
              </Hinweis>
            )}
          </EinstellGruppe>
          )}
        </div>
      </Panel>
    </div>
  )
}

function EinstellGruppe({ icon, ton, titel, text, children }: { icon: LucideIcon; ton: KachelTon; titel?: string; text?: string; children: React.ReactNode }) {
  return (
    <div className="grid grid-cols-1 gap-4">
      {titel ? (
        <div className="flex items-center gap-3 border-b border-linie pb-3">
          <SymbolKachel icon={icon} ton={ton} mass="klein" />
          <div className="grid min-w-0 grid-cols-1 gap-0.5">
            <h3 className="font-heading text-h3">{titel}</h3>
            {text ? <p className="text-small text-muted-foreground">{text}</p> : null}
          </div>
        </div>
      ) : null}
      {children}
    </div>
  )
}

function GespeichertZeichen({ sichtbar }: { sichtbar: boolean }) {
  return (
    <AnimatePresence>
      {sichtbar ? (
        <motion.span
          aria-hidden="true"
          initial={{ opacity: 0, scale: 0.6 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0 }}
          transition={{ type: "spring", stiffness: 560, damping: 26 }}
          className="inline-flex items-center gap-1 text-xs font-bold whitespace-nowrap text-gut-text"
        >
          <Check className="size-3.5" />
          Gespeichert
        </motion.span>
      ) : null}
    </AnimatePresence>
  )
}

/** Zeile mit Titel, Erklärung, Schalter und kurzem „Gespeichert“-Häkchen */
function Einstellung({ titel, text, an, onChange, disabled, gespeichert }: { titel: string; text: string; an: boolean; onChange: (an: boolean) => void; disabled?: boolean; gespeichert: boolean }) {
  return (
    <div className="flex items-center justify-between gap-4">
      <span className="grid grid-cols-1 gap-0.5">
        <span className="flex flex-wrap items-center gap-x-2 font-bold">
          {titel}
          <GespeichertZeichen sichtbar={gespeichert} />
        </span>
        <span className="text-small text-muted-foreground">{text}</span>
      </span>
      <Schalter an={an} onChange={onChange} label={titel} disabled={disabled} />
    </div>
  )
}

// ---------------------------------------------------------------------------
// (d) Meine Daten
// ---------------------------------------------------------------------------

function DatenAktion({ icon, ton, titel, text, children }: { icon: LucideIcon; ton: KachelTon; titel: string; text: string; children: React.ReactNode }) {
  return (
    <li className="grid grid-cols-1 content-between gap-3 rounded-tile bg-vertieft/70 p-4 ring-1 ring-linie/70">
      <div className="flex items-start gap-3">
        <SymbolKachel icon={icon} ton={ton} />
        <div className="grid grid-cols-1 gap-0.5">
          <h3 className="font-bold">{titel}</h3>
          <p className="text-small text-muted-foreground">{text}</p>
        </div>
      </div>
      <div className="@max-xl:[&>*]:w-full">{children}</div>
    </li>
  )
}

function MeineDatenKarte({ d, ich }: Teil) {
  const { bereich, persona } = useAnsicht()
  const bereit = useBereit()
  const [ansehen, setAnsehen] = useState(false)
  const [frage, setFrage] = useState<"auskunft" | "einschraenkung" | "widerspruch" | "loeschung" | "kenntnis" | null>(null)
  const kleidung = useEigeneKleidung(ich)
  // Neueste zuerst; bei gleicher Minute die später gestellte oben (darum erst umdrehen, die Sortierung ist stabil)
  const anfragen = d.datenAnfragen
    .filter((a) => a.personId === ich)
    .reverse()
    .sort((a, b) => b.am.localeCompare(a.am))
  // Ein gelöschtes Konto kann keine neuen Anfragen stellen (in der echten App könnte es sich gar nicht mehr anmelden)
  const geloescht = persona.person.status === "deaktiviert"
  const laeuft = (art: DatenAnfrageArt) => anfragen.some((a) => a.art === art && a.status === "offen")
  const zu = (art: DatenAnfrageArt) => geloescht || laeuft(art)
  const kenntnis = d.kenntnisnahme[ich]
  const mitEltern = persona.person.unter14 === true
  const elternFehlt = elternOkOffen(d, ich)
  const kommende = anstehende(d, ich).length
  const hatStunden = gegebeneMinuten(d, ich) > 0

  return (
    <div id="daten" className={sprungmarke}>
      <Panel icon={FolderOpen} ton="himmel" title="Meine Daten" description="Alles, was die App über dich gespeichert hat. Du kannst es ansehen, mitnehmen, einschränken und löschen lassen.">
        <div className="grid grid-cols-1 gap-6">
          <ul className="grid grid-cols-1 gap-3 @xl:grid-cols-2">
            <DatenAktion icon={Eye} ton="himmel" titel="Ansehen" text="Sofort und ohne Anfrage: alle deine Daten, übersichtlich geordnet.">
              <Button type="button" onClick={() => setAnsehen(true)}>
                <Eye />
                Meine Daten ansehen
              </Button>
            </DatenAktion>
            <DatenAktion icon={Download} ton="minze" titel="Als Datei herunterladen" text="Dieselben Daten als Datei (JSON), die auch andere Programme lesen können.">
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  alsDateiSpeichern(fuerDatei(datenPaket(d, ich, "person", kleidung)), `meine-daten-${d.heute}.json`)
                  toast.success("Datei erstellt", { description: `meine-daten-${d.heute}.json liegt bei deinen Downloads.` })
                }}
              >
                <Download />
                Herunterladen
              </Button>
            </DatenAktion>
            <DatenAktion icon={FileSearch} ton="lila" titel="Auskunft anfragen" text="Eine förmliche Auskunft von der Schule, auch über das, was außerhalb der App liegt.">
              <Button type="button" variant="outline" disabled={zu("auskunft")} onClick={() => setFrage("auskunft")}>
                <FileSearch />
                {laeuft("auskunft") ? "Auskunft angefragt" : "Auskunft anfragen"}
              </Button>
            </DatenAktion>
            <DatenAktion icon={CirclePause} ton="butter" titel="Einschränkung anfragen" text="Deine Daten bleiben gespeichert, werden aber vorerst nicht weiter verwendet, zum Beispiel solange etwas geprüft wird.">
              <Button type="button" variant="outline" disabled={zu("einschraenkung")} onClick={() => setFrage("einschraenkung")}>
                <CirclePause />
                {laeuft("einschraenkung") ? "Einschränkung angefragt" : "Einschränkung anfragen"}
              </Button>
            </DatenAktion>
            <DatenAktion icon={Hand} ton="pfirsich" titel="Widersprechen" text="Du sagst der Schule: Ich will nicht, dass meine Daten in der App verwendet werden. Sie muss das prüfen.">
              <Button type="button" variant="outline" disabled={zu("widerspruch")} onClick={() => setFrage("widerspruch")}>
                <Hand />
                {laeuft("widerspruch") ? "Widerspruch eingelegt" : "Widerspruch einlegen"}
              </Button>
            </DatenAktion>
            <DatenAktion icon={Trash2} ton="rosa" titel="Löschung anfragen" text="Die Schule löscht dein Konto in der App und alles, was dazugehört.">
              <Button type="button" variant="destructive" disabled={zu("loeschung")} onClick={() => setFrage("loeschung")}>
                <Trash2 />
                {laeuft("loeschung") ? "Löschung angefragt" : "Löschung anfragen"}
              </Button>
            </DatenAktion>
          </ul>

          <div className="grid grid-cols-1 gap-3">
            <h3 className="font-heading text-h3">Meine Anfragen</h3>
            {anfragen.length === 0 ? (
              <Leer icon={ShieldCheck} titel="Noch keine Anfrage" text="Stellst du eine Anfrage, siehst du hier, wie weit sie ist. Die Schule antwortet innerhalb eines Monats." klein />
            ) : (
              <ul className="grid grid-cols-1 gap-2">
                <AnimatePresence initial={false}>
                  {anfragen.map((a) => (
                    <motion.li
                      key={a.id}
                      layout
                      initial={{ opacity: 0, y: -8 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ type: "spring", stiffness: 480, damping: 34 }}
                      className="grid grid-cols-1 gap-1.5 rounded-tile bg-vertieft/70 p-3.5 ring-1 ring-linie/70"
                    >
                      <AnfrageZeile a={a} heute={d.heute} elternFehlt={elternFehlt} />
                    </motion.li>
                  ))}
                </AnimatePresence>
              </ul>
            )}
            <p className="text-small text-muted-foreground">
              {bereich === "schuladmin"
                ? "Deine eigenen Anfragen landen bei der Verwaltung, im Prototyp also bei dir selbst unter „Datenanfragen“. An der echten Schule beantwortet sie eine andere Person, damit niemand über die eigene Anfrage entscheidet."
                : "Im Prototyp landet jede Anfrage bei der Testperson der Verwaltung. Wechsle oben auf die Ansicht „Schuladmin“ und öffne „Datenanfragen“, um sie zu beantworten."}
            </p>
          </div>

          {mitEltern ? (
            <Hinweis art={elternFehlt ? "achtung" : "datenschutz"} titel={elternFehlt ? "Die Zustimmung deiner Eltern fehlt noch" : "Die Zustimmung deiner Eltern liegt vor"}>
              {elternFehlt ? (
                <>
                  <p>Du kannst dich umsehen. Buchen, Schreiben und Anmelden gehen, sobald deine Eltern im Sekretariat zugestimmt haben und die Verwaltung dich freischaltet.</p>
                  <p>Stimmt das nicht? Dann melde dich bei der Verwaltung, sie korrigiert es im Schulkonto.</p>
                </>
              ) : (
                <p>Du kannst alles nutzen. Deine Eltern können ihre Zustimmung jederzeit im Sekretariat zurücknehmen.</p>
              )}
            </Hinweis>
          ) : null}

          <div className="grid grid-cols-1 gap-3 rounded-tile bg-vertieft/70 p-4 ring-1 ring-linie/70 @xl:grid-cols-[minmax(0,1fr)_auto] @xl:items-center">
            <div className="grid grid-cols-1 gap-0.5">
              <h3 className="font-bold">Datenschutz-Info</h3>
              <p className="text-small text-muted-foreground">
                {!bereit
                  ? "Wird nachgesehen …"
                  : kenntnis
                    ? `Fassung ${kenntnis.version}, bestätigt am ${datumOhneTag(kenntnis.am.slice(0, 10))}.${
                        kenntnis.version !== DATENSCHUTZ_VERSION ? " Es gibt eine neuere Fassung." : ""
                      }`
                    : "Noch nicht bestätigt."}{" "}
                Nimmst du sie zurück, fragt die App beim nächsten Seitenwechsel neu.
              </p>
            </div>
            <Button type="button" variant="outline" disabled={!kenntnis} onClick={() => setFrage("kenntnis")}>
              <Undo2 />
              Einwilligung zurücknehmen
            </Button>
          </div>

          <Einwilligungen personId={persona.id} />

          <div className="grid grid-cols-1 gap-3 rounded-tile border-2 border-dashed border-linie p-4 @xl:grid-cols-[minmax(0,1fr)_auto] @xl:items-center">
            <div className="grid grid-cols-1 gap-0.5">
              <h3 className="font-bold">Prototyp auf diesem Gerät zurücksetzen</h3>
              <p className="text-small text-muted-foreground">
                Entfernt alles, was dein Browser für diese App gespeichert hat. Was genau das ist, steht unter <Link href="/cookies" className="font-bold text-marke-tief underline underline-offset-2">Cookies und Speicher</Link>.
              </p>
            </div>
            <AllesLoeschenKnopf />
          </div>
        </div>
      </Panel>

      <Dialog open={ansehen} onOpenChange={setAnsehen}>
        <DialogContent className="max-h-[calc(100dvh-2rem)] overflow-y-auto sm:max-w-2xl">
          <FensterTitel icon={FolderOpen} ton="himmel" titel="Meine Daten" text={`Das ist alles, was die App über ${persona.name} gespeichert hat. Tippe auf eine Zeile, um sie auf- oder zuzuklappen.`} />
          <DatenPaketVon d={d} personId={ich} />
        </DialogContent>
      </Dialog>

      <Rueckfrage
        open={frage === "auskunft"}
        onOpenChange={(offen) => setFrage(offen ? "auskunft" : null)}
        icon={FileSearch}
        ton="lila"
        titel="Auskunft anfragen?"
        text="Die Verwaltung bekommt deine Anfrage und antwortet innerhalb eines Monats. Tipp: Was die App über dich gespeichert hat, siehst du mit „Meine Daten ansehen“ sofort und ohne zu warten."
        bestaetigen="Auskunft anfragen"
        onBestaetigen={() => {
          datenAnfrageStellen(ich, "auskunft")
          toast.success("Auskunft angefragt", { description: `Antwort bis spätestens ${datumOhneTag(fristEnde(d.heute))}.` })
        }}
      />
      <Rueckfrage
        open={frage === "einschraenkung"}
        onOpenChange={(offen) => setFrage(offen ? "einschraenkung" : null)}
        icon={CirclePause}
        ton="butter"
        titel="Einschränkung anfragen?"
        text="Du verlangst, dass die Schule deine Daten vorerst nicht weiter verwendet: Sie bleiben gespeichert, aber es passiert nichts Neues damit, bis die Sache geklärt ist (Art. 18 DSGVO). Das passt zum Beispiel, solange eine Berichtigung oder ein Widerspruch geprüft wird."
        bestaetigen="Einschränkung anfragen"
        onBestaetigen={() => {
          datenAnfrageStellen(ich, "einschraenkung")
          toast.success("Einschränkung angefragt", { description: `Antwort bis spätestens ${datumOhneTag(fristEnde(d.heute))}.` })
        }}
      >
        <RechtErklaerung
          punkte={[
            "Die Verwaltung antwortet innerhalb eines Monats. Bevor sie die Einschränkung wieder aufhebt, sagt sie dir Bescheid.",
            "In der echten App ruht dein Konto so lange: kein Tutor-Profil in der Suche, keine neuen Termine und Nachrichten, und nichts wird gelöscht.",
            "Im Prototyp wird nur die Antwort der Verwaltung vermerkt. An deinen Daten hier ändert sich nichts.",
          ]}
        />
      </Rueckfrage>
      <Rueckfrage
        open={frage === "widerspruch"}
        onOpenChange={(offen) => setFrage(offen ? "widerspruch" : null)}
        icon={Hand}
        ton="pfirsich"
        titel="Widerspruch einlegen?"
        text="Du sagst der Schule: Ich will nicht, dass meine Daten in dieser App verwendet werden (Art. 21 DSGVO). Die Schule muss dann damit aufhören, außer sie hat zwingende Gründe, und diese Gründe muss sie dir nennen."
        bestaetigen="Widerspruch einlegen"
        onBestaetigen={() => {
          datenAnfrageStellen(ich, "widerspruch")
          toast.success("Widerspruch eingelegt", { description: `Antwort bis spätestens ${datumOhneTag(fristEnde(d.heute))}.` })
        }}
      >
        <RechtErklaerung
          punkte={[
            "Die Verwaltung antwortet innerhalb eines Monats. Einen Grund musst du hier nicht eintippen, sie fragt bei dir nach.",
            "Ohne deine Daten lässt sich die App nicht nutzen: Wird der Widerspruch anerkannt, endet in der echten App dein Konto wie bei einer Löschung.",
            "Im Prototyp wird nur die Antwort der Verwaltung vermerkt. Dein Konto hier bleibt, wie es ist.",
          ]}
        />
      </Rueckfrage>
      <Rueckfrage
        open={frage === "loeschung"}
        onOpenChange={(offen) => setFrage(offen ? "loeschung" : null)}
        icon={Trash2}
        titel="Löschung anfragen?"
        text="Die Verwaltung prüft deine Anfrage und antwortet innerhalb eines Monats. Bis dahin kannst du die App normal weiter nutzen und die Anfrage mit der Verwaltung noch klären."
        bestaetigen="Löschung anfragen"
        gefaehrlich
        onBestaetigen={() => {
          datenAnfrageStellen(ich, "loeschung")
          toast.success("Löschung angefragt", { description: `Antwort bis spätestens ${datumOhneTag(fristEnde(d.heute))}.` })
        }}
      >
        <div className="grid grid-cols-1 gap-2 text-small">
          <p className="font-bold">Was beim Löschen passiert</p>
          <ul className="grid list-disc grid-cols-1 gap-1 pl-5 marker:text-marke">
            <li>
              {kommende === 0 ? "Du hast keine offenen Termine." : kommende === 1 ? "Dein offener Termin wird vorher abgesagt, die andere Person bekommt Bescheid." : `Deine ${kommende} offenen Termine werden vorher abgesagt, die anderen bekommen Bescheid.`}
            </li>
            <li>
              Dein Konto wird sofort gesperrt und nach 30 Tagen endgültig gelöscht, mit Nachrichten, Anmeldungen und Einstellungen.
              {persona.person.foto ? " Dein Profilfoto ist schon mit der Sperre weg." : ""}
            </li>
            {hatStunden ? <li>Es bleibt nur die Summe deiner gegebenen Stunden je Schuljahr, damit dein Zertifikat gültig bleibt. Einzelne Termine bleiben nicht.</li> : null}
          </ul>
        </div>
      </Rueckfrage>
      <Rueckfrage
        open={frage === "kenntnis"}
        onOpenChange={(offen) => setFrage(offen ? "kenntnis" : null)}
        icon={Undo2}
        titel="Kenntnisnahme zurücknehmen?"
        text="Die Datenschutz-Info erscheint dann sofort wieder, und du bestätigst sie neu. Deine Termine, Nachrichten und Einstellungen bleiben, wie sie sind."
        bestaetigen="Zurücknehmen"
        onBestaetigen={() => kenntnisnahmeZuruecknehmen(ich)}
      />
    </div>
  )
}

/** Liste in einer Rückfrage: was die Anfrage auslöst, in der echten App und ehrlich im Prototyp */
function RechtErklaerung({ punkte }: { punkte: string[] }) {
  return (
    <ul className="grid list-disc grid-cols-1 gap-1 pl-5 text-small marker:text-marke">
      {punkte.map((p) => (
        <li key={p}>{p}</li>
      ))}
    </ul>
  )
}

// Was eine erledigte Anfrage für die Person bedeutet, ehrlich auch dort, wo der Prototyp selbst nichts weiter tut
// (Löschung und Zustimmung der Eltern erklären sich über die Hinweise auf dieser Seite).
const erledigtHeisst: Partial<Record<DatenAnfrageArt, string>> = {
  auskunft: "Die Schule hat dir Auskunft gegeben, auch über das, was außerhalb der App liegt. Was die App selbst speichert, siehst du jederzeit oben unter „Ansehen“.",
  berichtigung: "Die Schule hat die Angabe im Schulkonto korrigiert. Die echte App übernimmt sie bei der nächsten Anmeldung. Im Prototyp bleiben Name und Klasse der Testperson gleich.",
  einschraenkung: "Die Schule verwendet deine Daten vorerst nicht weiter und sagt dir Bescheid, bevor sich das ändert. Im Prototyp bleibt dein Konto dabei, wie es ist.",
  widerspruch: "Die Schule hat deinen Widerspruch anerkannt und verwendet deine Daten in der App nicht weiter. Im Prototyp bleibt dein Konto trotzdem, wie es ist.",
  eltern: "Deine Eltern haben zugestimmt. Sie können das jederzeit im Sekretariat zurücknehmen.",
}

function AnfrageZeile({ a, heute, elternFehlt }: { a: DatenAnfrage; heute: ISODatum; elternFehlt: boolean }) {
  const geprueft = a.status === "offen" ? null : pruefungNeutral(a)
  const eltern = a.art === "eltern"
  const ergebnis = anfrageErgebnis(a)
  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="flex flex-wrap items-baseline gap-x-2 font-bold">
          {datenAnfrageArten[a.art]}
          {a.art === "eltern" ? null : <span className="text-xs font-semibold text-muted-foreground">{datenAnfrageArtikel[a.art]} DSGVO</span>}
        </span>
        <StatusBadge status={a.status} label={eltern && a.status !== "offen" ? (a.status === "erledigt" ? "Eingetragen" : "Keine Zustimmung") : undefined} />
      </div>
      <p className="text-small text-muted-foreground">
        Gestellt {relativeZeit(a.am, heute)}
        {a.status === "offen"
          ? a.art === "eltern"
            ? " · wartet auf das Formular deiner Eltern"
            : ` · Antwort bis spätestens ${datumOhneTag(fristEnde(a.am))}`
          : a.erledigtAm
            ? ` · ${ergebnis} ${relativeZeit(a.erledigtAm, heute)}`
            : ""}
      </p>
      {a.status !== "offen" && a.notiz ? (
        <p className="text-small">
          <span className="font-bold">{a.status === "abgelehnt" ? "Begründung der Verwaltung:" : "Notiz der Verwaltung:"}</span> {a.notiz}
        </p>
      ) : null}
      {a.status === "erledigt" && erledigtHeisst[a.art] ? <p className="text-small">{erledigtHeisst[a.art]}</p> : null}
      {eltern && a.status === "abgelehnt" && elternFehlt ? (
        <p className="text-small">Es wurde keine Zustimmung eingetragen. Du kannst dich weiter umsehen. Stimmt das nicht, frag im Sekretariat nach.</p>
      ) : null}
      {geprueft ? <p className="text-small text-muted-foreground">{geprueft}</p> : null}
      {a.status === "abgelehnt" && a.art !== "eltern" ? (
        <p className="text-small text-muted-foreground">
          Nicht einverstanden? Du kannst dich bei der Datenschutzbehörde beschweren. Wie das geht, steht unter{" "}
          <Link href="/datenschutz#ds-beschwerde" className="font-bold text-marke-tief underline underline-offset-2">
            Datenschutz, Abschnitt „Beschwerde“
          </Link>
          .
        </p>
      ) : null}
    </>
  )
}

// ---------------------------------------------------------------------------
// (e) Rechtliches und Kontakt
// ---------------------------------------------------------------------------

const rechtsLinks = [
  { href: "/datenschutz", titel: "Datenschutz", text: "Was gespeichert wird und wer es sieht.", icon: ShieldCheck, ton: "minze" },
  { href: "/cookies", titel: "Cookies und Speicher", text: "Was dein Browser für die App ablegt.", icon: Cookie, ton: "butter" },
  { href: "/impressum", titel: "Impressum", text: "Wer hinter dem Projekt steht.", icon: UsersRound, ton: "lila" },
] as const

function RechtlichesKarte({ kontakt }: { kontakt: string }) {
  return (
    <div id="rechtliches" className={sprungmarke}>
      <Panel icon={Scale} ton="pfirsich" title="Rechtliches und Kontakt">
        <div className="grid grid-cols-1 gap-4">
          <ul className="grid grid-cols-1 gap-3 @2xl:grid-cols-3">
            {rechtsLinks.map((l) => (
              <li key={l.href}>
                <Link
                  href={l.href}
                  data-neigung=""
                  className="group flex h-full items-start gap-3 rounded-tile bg-vertieft/70 p-4 ring-1 ring-linie/70 transition-[translate] outline-none hover:-translate-y-0.5 focus-visible:ring-3 focus-visible:ring-ring/50"
                >
                  <SymbolKachel icon={l.icon} ton={l.ton} mass="klein" />
                  <span className="grid min-w-0 flex-1 grid-cols-1 gap-0.5">
                    <span className="font-bold">{l.titel}</span>
                    <span className="text-small text-muted-foreground">{l.text}</span>
                  </span>
                  <ArrowRight className="mt-0.5 size-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
                </Link>
              </li>
            ))}
          </ul>
          <div className="flex items-start gap-3 rounded-tile bg-minze/55 p-4">
            <Mail className="mt-0.5 size-5 shrink-0 text-gut-text dark:text-foreground" aria-hidden="true" />
            <div className="grid grid-cols-1 gap-0.5 text-small">
              <p className="font-bold">Fragen zum Datenschutz an deiner Schule</p>
              <p className="wrap-anywhere">{kontakt}</p>
              <p className="text-muted-foreground">Im Prototyp ist das eine erfundene Adresse: Dort kommt nichts an. Die echte Adresse legt die Schule vor dem Start fest.</p>
            </div>
          </div>
        </div>
      </Panel>
    </div>
  )
}
