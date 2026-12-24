"use client"

// Nutzer der Schule: suchen, einladen, Rollen und Status ändern, ein unpassendes Profilfoto entfernen.
// Jede Änderung landet im Protokoll.

import { Suspense, useState } from "react"
import Link from "next/link"
import { useRouter, useSearchParams } from "next/navigation"
import { Ban, EyeOff, GraduationCap, ImageOff, MailPlus, MessageCircle, MoreHorizontal, RotateCcw, Search, ShieldCheck, ShieldOff, UserCheck, UserPlus, UserSearch } from "lucide-react"
import { toast } from "sonner"

import { Aufklapp, ListenKopf, nameVon, RollenChips, useAdmin, useZiel, Zelle } from "@/components/admin/teile"
import { FotoBild } from "@/components/avatar/foto-bild"
import { Feld, Hinweis, Leer, Rueckfrage, Segmente } from "@/components/bausteine"
import { MailAdresse, StatusBadge } from "@/components/ds"
import { PersonAvatar } from "@/components/person-avatar"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { elternOkOffen, profilVon, vollerName } from "@/lib/abfragen"
import { nutzerEinladen, nutzerRollen, nutzerStatus, profilfotoEntfernenDurchVerwaltung, profilSpeichern, tutorRolleEntziehen } from "@/lib/aktionen"
import { relativeZeit } from "@/lib/dates"
import { anzeigeFoto } from "@/lib/fotos"
import type { Daten, Person, Rolle, Termin } from "@/lib/modell"
import { cn } from "@/lib/utils"
import { passtZu } from "@/lib/suche"

type RollenFilter = "alle" | "schueler" | "tutor" | "lehrperson" | "schuladmin"
type StatusFilter = "alle" | Person["status"] | "eltern"

type Aktion = "deaktivieren" | "aktivieren" | "tutor-weg" | "tutor-zurueck" | "admin-geben" | "admin-weg" | "lehrperson-geben" | "lehrperson-weg" | "foto-weg"

const SEITE = 20

// Spalten der Tabellen-Ansicht: Person · Klasse · Rollen · Status · Menü
const SPALTEN = "@4xl:grid-cols-[minmax(0,2fr)_4.5rem_minmax(0,1.4fr)_minmax(0,1.6fr)_2.5rem]"

const statusText: Record<StatusFilter, string> = {
  alle: "Alle Status",
  aktiv: "Aktiv",
  eingeladen: "Eingeladen",
  pausiert: "Pausiert",
  deaktiviert: "Deaktiviert",
  eltern: "Zustimmung der Eltern offen",
}

export function NutzerScreen() {
  const { d, ich } = useAdmin()

  const [rolle, setRolle] = useState<RollenFilter>("alle")
  const [status, setStatus] = useState<StatusFilter>("alle")
  const [q, setQ] = useState("")
  const [sichtbar, setSichtbar] = useState(SEITE)
  const [einladenOffen, setEinladen] = useState(false)
  // `foto`: beim Öffnen festgehalten (nur „foto-weg“), damit die Vorschau beim Ausblenden nicht auf die Figur springt
  const frage = useZiel<{ aktion: Aktion; id: string; foto?: string | null }>()

  const zahl = (r: Rolle) => d.personen.filter((p) => p.rollen.includes(r)).length
  const liste = d.personen
    .filter((p) => rolle === "alle" || p.rollen.includes(rolle))
    .filter((p) => status === "alle" || (status === "eltern" ? elternOkOffen(d, p.id) : p.status === status))
    // Umlaute in jeder Schreibweise: „Müller“ findet man auch mit „mueller“ oder „muller“
    .filter((p) => passtZu(`${vollerName(p)} ${p.klasse ?? ""}`, q))
    .sort((a, b) => a.nachname.localeCompare(b.nachname, "de") || a.vorname.localeCompare(b.vorname, "de"))
  const gezeigt = liste.slice(0, sichtbar)
  const gefiltert = rolle !== "alle" || status !== "alle" || q.trim() !== ""

  // Neueste zuerst. Die Zeit ist auf die Minute genau: Bei gleicher Minute steht der spätere Eintrag oben
  const protokoll = d.protokoll
    .map((e, i) => ({ e, i }))
    .sort((a, b) => b.e.zeit.localeCompare(a.e.zeit) || b.i - a.i)
    .slice(0, 10)
    .map(({ e }) => e)

  function filterLeeren() {
    setRolle("alle")
    setStatus("alle")
    setQ("")
    setSichtbar(SEITE)
  }

  // --- Rückfrage vor Rollen- und Statusänderungen ---
  const ziel = frage.ziel ? d.personen.find((p) => p.id === frage.ziel?.id) : undefined
  const zielName = ziel ? vollerName(ziel) : ""
  // So viele Termine sagt das Entziehen der Tutor-Rolle ab (dieselbe Auswahl wie in der Aktion)
  const laeuft = (t: Termin) => t.datum >= d.heute && (t.status === "bestaetigt" || t.status === "angefragt" || t.status === "gegenvorschlag")
  const zielTermine = ziel ? d.termine.filter((t) => t.tutorId === ziel.id && laeuft(t)).length : 0
  // Beim Deaktivieren bleiben Termine stehen (als Tutor und als Schüler): Die Verwaltung soll das vorher wissen
  const zielAlleTermine = ziel ? d.termine.filter((t) => (t.tutorId === ziel.id || t.schuelerId === ziel.id) && laeuft(t)).length : 0
  const fragen: Record<Aktion, { titel: string; text: string; knopf: string; gefaehrlich?: boolean }> = {
    deaktivieren: {
      titel: `${zielName} deaktivieren?`,
      text: `Die Person kann sich nicht mehr anmelden${ziel?.rollen.includes("tutor") ? " und ist nicht mehr buchbar" : ""}. ${
        zielAlleTermine === 0
          ? "Kommende Termine hat sie keine."
          : `${zielAlleTermine === 1 ? "Ein kommender Termin bleibt" : `${zielAlleTermine} kommende Termine und Anfragen bleiben`} stehen. Wer dort wartet, bekommt keine Nachricht: Sag bitte selbst Bescheid.`
      } Gegebene Stunden bleiben erhalten. Du kannst das Konto jederzeit wieder aktivieren.`,
      knopf: "Deaktivieren",
      gefaehrlich: true,
    },
    aktivieren: { titel: `${zielName} wieder aktivieren?`, text: "Die Person kann sich wieder anmelden und die App wie vorher nutzen.", knopf: "Aktivieren" },
    "tutor-weg": {
      titel: `Tutor-Rolle von ${zielName} entziehen?`,
      text: `Die Person ist dann nicht mehr in der Tutorensuche und nicht mehr buchbar, das Profil wird pausiert. ${
        zielTermine === 0
          ? "Kommende Nachhilfe-Termine gibt es gerade keine."
          : zielTermine === 1
            ? "Ein kommender Nachhilfe-Termin wird abgesagt, die Schülerin oder der Schüler bekommt Bescheid."
            : `${zielTermine} kommende Nachhilfe-Termine und Anfragen werden abgesagt, die Schülerinnen und Schüler bekommen Bescheid.`
      } Auch ${zielName} wird verständigt. Gegebene Stunden und das Zertifikat bleiben.`,
      knopf: "Rolle entziehen",
      gefaehrlich: true,
    },
    "tutor-zurueck": { titel: `${zielName} wieder als Tutor freischalten?`, text: "Das frühere Tutor-Profil wird wieder sichtbar und buchbar.", knopf: "Freischalten" },
    "admin-geben": {
      titel: `${zielName} zum Schuladmin machen?`,
      text: "Schuladmins sehen alle Nutzer, Termine und Datenanfragen der Schule. Vergib die Rolle nur an Mitarbeitende, die sie für ihre Arbeit brauchen.",
      knopf: "Zum Schuladmin machen",
    },
    "admin-weg": { titel: `Admin-Rechte von ${zielName} entziehen?`, text: "Die Person kommt nicht mehr in die Verwaltung. Ihre Rolle als Lehrperson bleibt.", knopf: "Rechte entziehen", gefaehrlich: true },
    "lehrperson-geben": { titel: `${zielName} auch zur Lehrperson machen?`, text: "Die Person sieht dann den Bereich für Lehrpersonen: die Blätter, die auf ihren Namen ausgestellt sind, und die Tutoren-Übersicht.", knopf: "Zur Lehrperson machen" },
    "lehrperson-weg": { titel: `Lehrperson-Rolle von ${zielName} entziehen?`, text: "Die Person sieht den Bereich für Lehrpersonen nicht mehr. Ihre Admin-Rechte bleiben.", knopf: "Rolle entziehen", gefaehrlich: true },
    "foto-weg": {
      titel: `Profilfoto von ${zielName} entfernen?`,
      text: `${frage.ziel?.foto ? "Das Foto wird gelöscht, und die Person erscheint wieder mit ihrer Figur. Sie" : "Das Foto wird gelöscht. Die Person"} bekommt Bescheid und kann jederzeit ein anderes Foto hochladen. Im Protokoll steht, wer es entfernt hat.`,
      knopf: "Foto entfernen",
      gefaehrlich: true,
    },
  }
  const f = frage.ziel ? fragen[frage.ziel.aktion] : undefined

  function ausfuehren() {
    if (!ziel || !frage.ziel) return
    const mit = (r: Rolle) => [...new Set<Rolle>([...ziel.rollen, r])]
    const ohne = (r: Rolle) => ziel.rollen.filter((x) => x !== r)
    switch (frage.ziel.aktion) {
      case "deaktivieren":
        nutzerStatus(ziel.id, "deaktiviert", ich)
        toast(`${zielName} deaktiviert`)
        break
      case "aktivieren":
        nutzerStatus(ziel.id, "aktiv", ich)
        toast.success(`${zielName} ist wieder aktiv`)
        break
      case "tutor-weg":
        tutorRolleEntziehen(ziel.id, ich)
        toast(`${zielName} gibt keine Nachhilfe mehr`, { description: zielTermine ? (zielTermine === 1 ? "Ein Termin wurde abgesagt." : `${zielTermine} Termine wurden abgesagt.`) : undefined })
        break
      case "tutor-zurueck":
        nutzerRollen(ziel.id, mit("tutor"), ich)
        profilSpeichern(ziel.id, { pausiert: false })
        toast.success(`${zielName} gibt wieder Nachhilfe`)
        break
      case "admin-geben":
        nutzerRollen(ziel.id, mit("schuladmin"), ich)
        toast.success(`${zielName} ist jetzt Schuladmin`)
        break
      case "admin-weg":
        nutzerRollen(ziel.id, ohne("schuladmin"), ich)
        toast(`${zielName} ist kein Schuladmin mehr`)
        break
      case "lehrperson-geben":
        nutzerRollen(ziel.id, mit("lehrperson"), ich)
        toast.success(`${zielName} ist jetzt auch Lehrperson`)
        break
      case "lehrperson-weg":
        nutzerRollen(ziel.id, ohne("lehrperson"), ich)
        toast(`${zielName} ist keine Lehrperson mehr`)
        break
      case "foto-weg":
        profilfotoEntfernenDurchVerwaltung(ziel.id, ich)
        toast.success(`Profilfoto von ${zielName} entfernt`, { description: frage.ziel.foto ? "Die Person hat Bescheid bekommen und erscheint wieder mit ihrer Figur." : "Die Person hat Bescheid bekommen." })
        break
    }
  }

  return (
    <div className="grid grid-cols-1 gap-klein">
      <div className="grid grid-cols-1 gap-3">
        <Segmente
          label="Nutzer nach Rolle filtern"
          aktiv={rolle}
          onChange={(r) => {
            setRolle(r)
            setSichtbar(SEITE)
          }}
          werte={[
            { key: "alle", label: "Alle", zahl: d.personen.length },
            { key: "schueler", label: "Schüler", zahl: zahl("schueler") },
            { key: "tutor", label: "Tutoren", zahl: zahl("tutor") },
            { key: "lehrperson", label: "Lehrpersonen", zahl: zahl("lehrperson") },
            { key: "schuladmin", label: "Admins", zahl: zahl("schuladmin") },
          ]}
        />
        <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center">
          <div className="relative sm:w-64">
            <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
            <Input
              type="search"
              value={q}
              onChange={(e) => {
                setQ(e.target.value)
                setSichtbar(SEITE)
              }}
              placeholder="Name oder Klasse"
              aria-label="Nutzer suchen (Name oder Klasse)"
              className="pl-9"
            />
          </div>
          <Select
            value={status}
            onValueChange={(v) => {
              setStatus(v as StatusFilter)
              setSichtbar(SEITE)
            }}
          >
            <SelectTrigger className="w-full sm:w-64" aria-label="Nach Status filtern">
              {/* Text direkt mitgeben: Sonst ist das Feld leer, bis der Browser übernommen hat */}
              <SelectValue>{statusText[status]}</SelectValue>
            </SelectTrigger>
            <SelectContent>
              {/* „Zustimmung der Eltern offen“ nur, wenn es so jemanden gibt (an der CHS nie: alle sind 14 oder älter) */}
              {(Object.keys(statusText) as StatusFilter[])
                .filter((s) => s !== "eltern" || d.personen.some((x) => elternOkOffen(d, x.id)))
                .map((s) => (
                <SelectItem key={s} value={s} className="min-h-10">
                  {statusText[s]}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Button className="sm:ml-auto" onClick={() => setEinladen(true)}>
            <UserPlus />
            Einladen
          </Button>
        </div>
      </div>

      {liste.length ? (
        <div className="@container rounded-card bg-card shadow-weich ring-1 ring-linie/70">
          <ListenKopf spalten={["Person", "Klasse", "Rollen", "Status", ""]} className={cn("@4xl:grid", SPALTEN)} />
          <ul className="divide-y divide-linie/70">
            {gezeigt.map((p) => (
              <NutzerZeile key={p.id} d={d} p={p} ich={ich} onAktion={(aktion) => frage.oeffnen({ aktion, id: p.id, foto: aktion === "foto-weg" ? anzeigeFoto(d, p.id) : null })} />
            ))}
          </ul>
        </div>
      ) : (
        <Leer icon={UserSearch} titel="Niemand gefunden" text="Zu dieser Suche und diesen Filtern gibt es keine Person.">
          <Button variant="outline" onClick={filterLeeren}>
            Filter zurücksetzen
          </Button>
        </Leer>
      )}

      {liste.length ? (
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-small text-muted-foreground" role="status">
            {gezeigt.length} von {liste.length} {gefiltert ? "gefundenen Personen" : "Personen"}
            {gefiltert ? ` (${d.personen.length} insgesamt)` : ""}
          </p>
          {liste.length > gezeigt.length ? (
            <Button variant="outline" onClick={() => setSichtbar((s) => s + SEITE)}>
              Mehr anzeigen
            </Button>
          ) : null}
        </div>
      ) : null}

      <Hinweis art="datenschutz">
        <p>Wir zeigen bewusst nicht, wann jemand zuletzt aktiv war. Für die Verwaltung ist das nicht nötig, also wird es gar nicht erst erfasst.</p>
      </Hinweis>

      <Aufklapp titel="Protokoll der Verwaltung" zahl={d.protokoll.length}>
        {protokoll.length ? (
          <div className="grid grid-cols-1 gap-3">
            <ul className="grid grid-cols-1 divide-y divide-linie/70">
              {protokoll.map((e) => (
                <li key={e.id} className="grid grid-cols-1 gap-0.5 py-2.5 first:pt-0 last:pb-0">
                  <span className="font-bold">{e.was}</span>
                  <span className="text-small text-muted-foreground">
                    {nameVon(d, e.wer)} · {relativeZeit(e.zeit, d.heute)}
                  </span>
                </li>
              ))}
            </ul>
            <p className="text-xs text-muted-foreground">Du siehst die letzten 10 Einträge. Das Protokoll kann niemand ändern oder löschen.</p>
          </div>
        ) : (
          <p className="text-small text-muted-foreground">Noch keine Einträge.</p>
        )}
      </Aufklapp>

      {/* Nur der Dialog liest die Adresse (?einladen=1); die Liste selbst ist sofort da */}
      <Suspense fallback={null}>
        <EinladenMitAdresse
          d={d}
          offen={einladenOffen}
          setOffen={setEinladen}
          onEinladen={(eingabe) => {
            const id = nutzerEinladen(eingabe, ich)
            if (!id) return false
            const name = `${eingabe.vorname.trim()} ${eingabe.nachname.trim()}`
            toast.success(`${name} eingeladen`, {
              description: "Steht jetzt als „eingeladen“ in der Liste.",
              action: {
                label: "Anzeigen",
                onClick: () => {
                  filterLeeren()
                  setQ(name)
                },
              },
            })
            return true
          }}
        />
      </Suspense>

      <Rueckfrage open={frage.offen} onOpenChange={frage.setOffen} titel={f?.titel ?? ""} text={f?.text} bestaetigen={f?.knopf ?? "Bestätigen"} gefaehrlich={f?.gefaehrlich} onBestaetigen={ausfuehren}>
        {frage.ziel?.aktion === "foto-weg" && ziel ? <FotoVorschau foto={frage.ziel.foto ?? null} vorname={ziel.vorname} /> : null}
      </Rueckfrage>
    </div>
  )
}

/**
 * Welches Foto gelöscht wird, damit die Verwaltung sicher die richtige Person erwischt. Ein Foto, das gerade niemand
 * sieht (Fotos sind an der Schule aus, die Zustimmung der Eltern fehlt oder das Konto ist deaktiviert), zeigt die
 * Verwaltung hier auch nicht an: Löschen geht trotzdem.
 */
function FotoVorschau({ foto, vorname }: { foto: string | null; vorname: string }) {
  return (
    <div className="flex items-center gap-3.5 rounded-tile bg-vertieft/70 p-3 ring-1 ring-linie/70">
      {foto ? (
        <span className="relative size-16 shrink-0 overflow-hidden rounded-[16px] bg-card shadow-[0_2px_0_rgb(34_48_63/0.1)] ring-1 ring-linie">
          <FotoBild src={foto} onFehler={() => undefined} />
        </span>
      ) : (
        <span className="flex size-16 shrink-0 items-center justify-center rounded-[16px] bg-card text-muted-foreground ring-1 ring-linie" aria-hidden="true">
          <EyeOff className="size-6" />
        </span>
      )}
      <p className="text-small text-muted-foreground">
        {foto ? `So erscheint ${vorname} gerade für alle an der Schule.` : "Dieses Foto ist gerade für niemanden sichtbar. Löschen kannst du es trotzdem."}
      </p>
    </div>
  )
}

// ---------------------------------------------------------------------------
// Eine Person in der Liste
// ---------------------------------------------------------------------------

function NutzerZeile({ d, p, ich, onAktion }: { d: Daten; p: Person; ich: string; onAktion: (a: Aktion) => void }) {
  const name = vollerName(p)
  const elternOffen = elternOkOffen(d, p.id)
  return (
    <li className={cn("grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-2.5 px-4 py-3.5 md:px-5 @4xl:py-3", SPALTEN)}>
      <div className="flex min-w-0 items-center gap-3 @4xl:col-start-1 @4xl:row-start-1">
        <PersonAvatar id={p.id} size="default" />
        <div className="grid min-w-0 grid-cols-1">
          <span className="flex flex-wrap items-center gap-x-2 font-bold">
            <span className="break-words">{name}</span>
            {p.id === ich ? <span className="rounded-[8px] bg-marke-hell px-1.5 py-0.5 text-xs text-marke-tief">Du</span> : null}
          </span>
          {p.email ? <MailAdresse adresse={p.email} className="text-small text-muted-foreground" /> : null}
        </div>
      </div>

      <div className="@4xl:col-start-5 @4xl:row-start-1 @4xl:justify-self-end">
        <NutzerMenue d={d} p={p} ich={ich} elternOffen={elternOffen} onAktion={onAktion} />
      </div>

      {/* Als Karte eine Zeile unter dem Namen, in der Tabelle je eine Spalte */}
      <div className="col-span-2 flex flex-wrap items-center gap-x-3 gap-y-2 @4xl:contents">
        <Zelle label="Klasse" className={cn("@4xl:col-start-2 @4xl:row-start-1", !p.klasse && "hidden @4xl:grid")}>
          {p.klasse ? (
            <span className="text-small font-bold @4xl:font-medium">
              <span className="@4xl:hidden" aria-hidden="true">
                Klasse{" "}
              </span>
              {p.klasse}
            </span>
          ) : (
            <span className="text-small text-muted-foreground">
              <span aria-hidden="true">–</span>
              <span className="sr-only">keine</span>
            </span>
          )}
        </Zelle>
        <Zelle label="Rollen" className="@4xl:col-start-3 @4xl:row-start-1">
          <RollenChips rollen={p.rollen} />
        </Zelle>
        <Zelle label="Status" className="@4xl:col-start-4 @4xl:row-start-1">
          <span className="flex flex-wrap gap-1.5">
            <StatusBadge status={p.status} />
            {elternOffen ? <StatusBadge status="offen" label="Zustimmung der Eltern offen" className="h-auto min-h-6 py-0.5 whitespace-normal" /> : null}
          </span>
        </Zelle>
      </div>
    </li>
  )
}

const eintrag = "min-h-10 gap-2.5 px-2.5 text-small font-bold"

function NutzerMenue({ d, p, ich, elternOffen, onAktion }: { d: Daten; p: Person; ich: string; elternOffen: boolean; onAktion: (a: Aktion) => void }) {
  const name = vollerName(p)
  const selbst = p.id === ich
  const hat = (r: Rolle) => p.rollen.includes(r)
  const personal = hat("lehrperson") || hat("schuladmin")
  const aktiveAdmins = d.personen.filter((x) => x.rollen.includes("schuladmin") && x.status === "aktiv").length

  return (
    // Nicht modal: Aus dem Menü öffnen sich Rückfragen, die den Fokus selbst übernehmen
    <DropdownMenu modal={false}>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="icon" aria-label={`Aktionen für ${name}`}>
          <MoreHorizontal />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-72 rounded-tile p-1.5">
        {selbst ? (
          <DropdownMenuLabel className="px-2.5 py-2 text-small leading-snug font-medium whitespace-normal">Das bist du. Eigene Rollen und das eigene Konto ändert eine zweite Person aus der Verwaltung.</DropdownMenuLabel>
        ) : (
          <>
            {/* Nur aktive Konten: Wer erst eingeladen ist, kann noch nichts lesen */}
            {p.status === "aktiv" && d.einstellungen.module.chat ? (
              <DropdownMenuItem asChild className={eintrag}>
                <Link href={`/admin/nachrichten?mit=${p.id}`}>
                  <MessageCircle />
                  Nachricht schreiben
                </Link>
              </DropdownMenuItem>
            ) : null}
            {p.status === "eingeladen" ? (
              <DropdownMenuItem
                className={eintrag}
                onSelect={() => {
                  nutzerStatus(p.id, "eingeladen", ich)
                  toast.success(`Einladung für ${name} erneuert`, { description: "Im Prototyp wird keine E-Mail verschickt." })
                }}
              >
                <MailPlus />
                Erneut einladen
              </DropdownMenuItem>
            ) : null}
            {elternOffen ? (
              <DropdownMenuItem asChild className={eintrag}>
                <Link href="/admin/datenanfragen">
                  <ShieldCheck />
                  Zustimmung der Eltern ansehen
                </Link>
              </DropdownMenuItem>
            ) : null}

            {hat("tutor") ? (
              <DropdownMenuItem className={eintrag} onSelect={() => onAktion("tutor-weg")}>
                <GraduationCap />
                Tutor-Rolle entziehen
              </DropdownMenuItem>
            ) : hat("schueler") && profilVon(d, p.id) && p.status === "aktiv" ? (
              <DropdownMenuItem className={eintrag} onSelect={() => onAktion("tutor-zurueck")}>
                <GraduationCap />
                Wieder als Tutor freischalten
              </DropdownMenuItem>
            ) : null}

            {personal && p.status === "aktiv" ? (
              <>
                {hat("lehrperson") && !hat("schuladmin") ? (
                  <DropdownMenuItem className={eintrag} onSelect={() => onAktion("admin-geben")}>
                    <ShieldCheck />
                    Zum Schuladmin machen
                  </DropdownMenuItem>
                ) : null}
                {hat("schuladmin") && !hat("lehrperson") ? (
                  <DropdownMenuItem className={eintrag} onSelect={() => onAktion("lehrperson-geben")}>
                    <UserCheck />
                    Zur Lehrperson machen
                  </DropdownMenuItem>
                ) : null}
                {hat("schuladmin") && hat("lehrperson") ? (
                  <>
                    <DropdownMenuItem className={eintrag} disabled={aktiveAdmins < 2} onSelect={() => onAktion("admin-weg")}>
                      <ShieldOff />
                      Admin-Rechte entziehen
                    </DropdownMenuItem>
                    <DropdownMenuItem className={eintrag} onSelect={() => onAktion("lehrperson-weg")}>
                      <UserCheck />
                      Lehrperson-Rolle entziehen
                    </DropdownMenuItem>
                  </>
                ) : null}
              </>
            ) : null}

            <DropdownMenuSeparator />
            {/* Ein Foto ist ohne Freigabe sofort für alle an der Schule sichtbar: Ein unpassendes nimmt die Verwaltung hier weg */}
            {p.foto ? (
              <DropdownMenuItem className={eintrag} variant="destructive" onSelect={() => onAktion("foto-weg")}>
                <ImageOff />
                Profilfoto entfernen
              </DropdownMenuItem>
            ) : null}
            {p.status === "deaktiviert" ? (
              <DropdownMenuItem className={eintrag} onSelect={() => onAktion("aktivieren")}>
                <RotateCcw />
                Aktivieren
              </DropdownMenuItem>
            ) : (
              <DropdownMenuItem className={eintrag} variant="destructive" onSelect={() => onAktion("deaktivieren")}>
                <Ban />
                Deaktivieren
              </DropdownMenuItem>
            )}

            {hat("schueler") ? (
              <DropdownMenuLabel className="px-2.5 pt-2 pb-1.5 leading-snug whitespace-normal">
                {hat("tutor") ? "" : "Tutorin oder Tutor wird man über eine Bewerbung. "}
                Schuladmin können nur erwachsene Mitarbeitende der Schule werden, nie Schülerinnen oder Schüler.
              </DropdownMenuLabel>
            ) : null}
          </>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

// ---------------------------------------------------------------------------
// Einladen
// ---------------------------------------------------------------------------

type Eingabe = { vorname: string; nachname: string; klasse?: string; rolle: "schueler" | "lehrperson"; email?: string }

const LEER_FORM = { vorname: "", nachname: "", klasse: "", email: "" }

/** Klassen in der Auswahl: nach Zahl und Buchstaben (2AK vor 10AK), wie in den Einstellungen */
const klassenFolge = new Intl.Collator("de", { numeric: true })

/** Der Einladen-Dialog, der auch über die Adresse aufgeht: Die Startseite verlinkt mit ?einladen=1 */
function EinladenMitAdresse({ d, offen, setOffen, onEinladen }: { d: Daten; offen: boolean; setOffen: (offen: boolean) => void; onEinladen: (e: Eingabe) => boolean }) {
  const router = useRouter()
  const ausAdresse = useSearchParams().get("einladen") === "1"
  return (
    <EinladenDialog
      d={d}
      open={offen || ausAdresse}
      onOpenChange={(o) => {
        setOffen(o)
        if (!o && ausAdresse) router.replace("/admin/nutzer", { scroll: false })
      }}
      onEinladen={onEinladen}
    />
  )
}

function EinladenDialog({ d, open, onOpenChange, onEinladen }: { d: Daten; open: boolean; onOpenChange: (offen: boolean) => void; onEinladen: (e: Eingabe) => boolean }) {
  const [rolle, setRolle] = useState<"schueler" | "lehrperson">("schueler")
  const [form, setForm] = useState(LEER_FORM)
  const [geprueft, setGeprueft] = useState(false)

  // Die Seite bleibt im Hintergrund offen: Beim nächsten Öffnen soll das Formular leer sein. Geleert wird
  // beim Aufgehen und nicht beim Zugehen, sonst stehen während des Ausblendens plötzlich leere Felder da.
  const [warOffen, setWarOffen] = useState(open)
  if (open !== warOffen) {
    setWarOffen(open)
    if (open) {
      setForm(LEER_FORM)
      setRolle("schueler")
      setGeprueft(false)
    }
  }

  const buchstaben = (s: string) => /\p{L}{2,}/u.test(s.trim())
  const fehler = {
    vorname: buchstaben(form.vorname) ? undefined : "Bitte den Vornamen eintragen.",
    nachname: buchstaben(form.nachname) ? undefined : "Bitte den Nachnamen eintragen.",
    klasse: rolle === "lehrperson" || form.klasse ? undefined : "Bitte eine Klasse wählen.",
    email: rolle === "schueler" || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim()) ? undefined : "Bitte die Schul-Adresse eintragen, z. B. m.muster@chs.example.",
  }
  const gueltig = !fehler.vorname && !fehler.nachname && !fehler.klasse && !fehler.email

  function schliessen(offen: boolean) {
    onOpenChange(offen)
  }

  return (
    <Dialog open={open} onOpenChange={schliessen}>
      <DialogContent className="max-h-[calc(100dvh-2rem)] overflow-y-auto sm:max-w-md">
        <form
          noValidate
          className="grid grid-cols-1 gap-5"
          onSubmit={(e) => {
            e.preventDefault()
            setGeprueft(true)
            if (!gueltig) return
            const ok = onEinladen({
              vorname: form.vorname,
              nachname: form.nachname,
              rolle,
              klasse: rolle === "schueler" ? form.klasse : undefined,
              email: rolle === "lehrperson" ? form.email : undefined,
            })
            if (ok) schliessen(false)
          }}
        >
          <DialogHeader>
            <DialogTitle>Jemanden einladen</DialogTitle>
            <DialogDescription>Die Person bekommt Zugang, sobald sie sich mit ihrem Schulkonto anmeldet.</DialogDescription>
          </DialogHeader>

          <Segmente
            label="Rolle"
            aktiv={rolle}
            onChange={setRolle}
            className="w-full [&>button]:flex-1 [&>button]:justify-center"
            werte={[
              { key: "schueler", label: "Schüler" },
              { key: "lehrperson", label: "Lehrperson" },
            ]}
          />

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Feld label="Vorname" fehler={geprueft ? fehler.vorname : undefined}>
              {(id) => <Input id={id} value={form.vorname} maxLength={40} autoComplete="off" aria-invalid={geprueft && !!fehler.vorname} onChange={(e) => setForm((f) => ({ ...f, vorname: e.target.value }))} />}
            </Feld>
            <Feld label="Nachname" fehler={geprueft ? fehler.nachname : undefined}>
              {(id) => <Input id={id} value={form.nachname} maxLength={40} autoComplete="off" aria-invalid={geprueft && !!fehler.nachname} onChange={(e) => setForm((f) => ({ ...f, nachname: e.target.value }))} />}
            </Feld>
          </div>

          {rolle === "schueler" ? (
            <Feld label="Klasse" fehler={geprueft ? fehler.klasse : undefined}>
              {(id) => (
                <Select value={form.klasse} onValueChange={(klasse) => setForm((f) => ({ ...f, klasse }))}>
                  <SelectTrigger id={id} className="w-full" aria-invalid={geprueft && !!fehler.klasse}>
                    <SelectValue placeholder="Klasse wählen" />
                  </SelectTrigger>
                  <SelectContent>
                    {[...d.einstellungen.klassen].sort(klassenFolge.compare).map((k) => (
                      <SelectItem key={k} value={k} className="min-h-10">
                        {k}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
            </Feld>
          ) : (
            <Feld label="E-Mail (Schul-Adresse)" fehler={geprueft ? fehler.email : undefined}>
              {(id) => (
                <Input id={id} type="email" inputMode="email" autoComplete="off" value={form.email} maxLength={80} aria-invalid={geprueft && !!fehler.email} onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))} />
              )}
            </Feld>
          )}

          <Hinweis art={rolle === "schueler" ? "datenschutz" : "info"}>
            {rolle === "schueler" ? <p>Schülerinnen und Schüler melden sich mit dem Schulkonto an. Eine private E-Mail-Adresse brauchen wir nicht.</p> : null}
            <p>Im Prototyp wird keine E-Mail verschickt. Die Person steht danach als „eingeladen“ in der Liste.</p>
          </Hinweis>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => schliessen(false)}>
              Zurück
            </Button>
            <Button type="submit">
              <UserPlus />
              Einladen
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
