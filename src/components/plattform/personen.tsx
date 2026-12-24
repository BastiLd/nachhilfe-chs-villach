"use client"

// Plattform → Personen & Rollen: jede Person der Schule, mit allen Rollen zum Geben und Nehmen und mit Pause.
//
// Rollen: Schüler, Tutor, SV, Lehrperson, Schuladmin. Pausieren geht nur mit Begründung; die Person sieht dann einen
// Hinweis mit dem Grund und kann nichts mehr tun, bis die Pause endet. Sich selbst kann man nicht pausieren und die
// eigene Plattform-Rolle nicht wegnehmen.
//
// Übersicht: oben Zahlen je Rolle (antippen = filtern), Suche mit Umlauten in jeder Schreibweise, eine Zeile je Person.
// Andere Schulen: Dort sieht der Plattform-Admin aus Datenschutzgründen nur die Schuladmins (Plattform → Schuladmins).

import { useMemo, useState } from "react"
import Link from "next/link"
import { AnimatePresence, motion } from "motion/react"
import { Backpack, Ban, Check, GraduationCap, Megaphone, MoreHorizontal, Pause, Play, Presentation, Search, ShieldCheck, ShieldUser, UserPlus, Users, type LucideIcon } from "lucide-react"
import { toast } from "sonner"

import { rollenInfo } from "@/components/admin/teile"
import { Feld, Hinweis, Leer, Rueckfrage, Segmente } from "@/components/bausteine"
import { type KachelTon, MailAdresse, StatusBadge, SymbolKachel } from "@/components/ds"
import { PersonAvatar } from "@/components/person-avatar"
import { Button } from "@/components/ui/button"
import { DropdownMenu, DropdownMenuCheckboxItem, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Textarea } from "@/components/ui/textarea"
import { personVon, vollerName } from "@/lib/abfragen"
import { nutzerEinladen, nutzerRollen, nutzerStatus, personFortsetzen, personPausieren } from "@/lib/aktionen"
import { relativeZeit } from "@/lib/dates"
import { TESTPERSONEN, type Person, type Rolle } from "@/lib/modell"
import { useDaten } from "@/lib/prototype-store"
import { deutsch, passtZu } from "@/lib/suche"
import { cn } from "@/lib/utils"

type Filter = "alle" | Exclude<Rolle, "plattform"> | "pausiert"
const rollenReihe: Exclude<Rolle, "plattform">[] = ["schueler", "tutor", "sv", "lehrperson", "schuladmin"]
/** Symbol und Farbe je Kachel: dieselben wie bei „Ansicht als …“ und auf den Rollen-Schildern in der Liste */
const kachel: Record<Filter, { icon: LucideIcon; ton: KachelTon }> = {
  alle: { icon: Users, ton: "marke" },
  schueler: { icon: Backpack, ton: "himmel" },
  tutor: { icon: GraduationCap, ton: "minze" },
  sv: { icon: Megaphone, ton: "rosa" },
  lehrperson: { icon: Presentation, ton: "pfirsich" },
  schuladmin: { icon: ShieldUser, ton: "lila" },
  pausiert: { icon: Pause, ton: "butter" },
}
const rollenLang: Record<Rolle, string> = { schueler: "Schüler", tutor: "Tutor", sv: "Schülervertretung", lehrperson: "Lehrperson", schuladmin: "Schuladmin", plattform: "Plattform-Admin" }

const SEITE = 25

export function PersonenScreen() {
  const d = useDaten()
  const ich = TESTPERSONEN.plattform
  const [filter, setFilter] = useState<Filter>("alle")
  const [suche, setSuche] = useState("")
  const [mehr, setMehr] = useState(1)
  const [pauseFuer, setPauseFuer] = useState<string | null>(null)
  const [pauseOffen, setPauseOffen] = useState(false)
  const [grund, setGrund] = useState("")
  const [einladen, setEinladen] = useState(false)

  const alle = useMemo(() => [...d.personen].sort((a, b) => deutsch.compare(a.nachname, b.nachname) || deutsch.compare(a.vorname, b.vorname)), [d.personen])
  const zahl = (f: Filter) => alle.filter((p) => passtFilter(p, f)).length
  const liste = alle.filter((p) => passtFilter(p, filter) && (passtZu(vollerName(p), suche) || passtZu(p.klasse ?? "", suche)))
  const sichtbar = liste.slice(0, SEITE * mehr)
  const pauseName = personVon(d, pauseFuer ?? "")?.vorname ?? "die Person"

  function rolleUmschalten(p: Person, r: Rolle) {
    const hat = p.rollen.includes(r)
    const neu = hat ? p.rollen.filter((x) => x !== r) : [...p.rollen, r]
    if (neu.length === 0) return toast.error("Mindestens eine Rolle muss bleiben")
    nutzerRollen(p.id, neu, ich)
    toast.success(`${p.vorname}: ${rollenLang[r]} ${hat ? "weggenommen" : "gegeben"}`)
  }

  return (
    <div className="@container grid grid-cols-1 gap-gross">
      {/* Spalten nach der Breite des Inhalts: Am Tablet neben der Seitenleiste passte „Schülervertretung“ sonst nicht in die Kachel */}
      {/* Sieben Kacheln: „Alle“ ist doppelt so breit, bis alle nebeneinander passen (sonst stünde die letzte allein da) */}
      <div className="grid grid-cols-2 gap-3 @lg:grid-cols-4 @5xl:grid-cols-7 @max-5xl:[&>:first-child]:col-span-2">
        {(["alle", ...rollenReihe, "pausiert"] as Filter[]).map((f) => (
          <button
            key={f}
            type="button"
            aria-pressed={filter === f}
            onClick={() => {
              setFilter(f)
              setMehr(1)
            }}
            className={cn(
              "grid grid-cols-[auto_minmax(0,1fr)] items-center gap-x-2 gap-y-2 rounded-tile bg-card p-3 text-left shadow-weich ring-1 outline-none transition-colors focus-visible:ring-3 focus-visible:ring-ring/50",
              filter === f ? "ring-2 ring-marke" : "ring-linie/70 hover:ring-marke/40"
            )}
          >
            <span className={cn("col-span-2 row-start-2 text-small font-bold tracking-tight break-words hyphens-auto", filter === f ? "text-foreground" : "text-muted-foreground")}>
              {f === "alle" ? "Alle" : f === "pausiert" ? "Pausiert" : rollenLang[f]}
            </span>
            <SymbolKachel icon={kachel[f].icon} ton={kachel[f].ton} mass="klein" />
            <span className="text-right font-heading text-[1.75rem] leading-none font-extrabold tabular-nums">{zahl(f)}</span>
          </button>
        ))}
      </div>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
          <Input type="search" value={suche} onChange={(e) => setSuche(e.target.value)} placeholder="Name oder Klasse suchen" aria-label="Personen suchen" className="h-11 pl-10" />
        </div>
        <Button onClick={() => setEinladen(true)}>
          <UserPlus />
          Person hinzufügen
        </Button>
      </div>

      <Hinweis art="datenschutz">
        <p>
          Hier stehen nur Personen der CHS Villach. Von anderen Schulen siehst du nur die Schuladmins (<Link href="/plattform/schuladmins">Schuladmins</Link>). Jede Änderung steht im Protokoll der Schule.
        </p>
      </Hinweis>

      {liste.length ? (
        <ul className="grid grid-cols-1 divide-y divide-linie/70 rounded-card bg-card shadow-weich ring-1 ring-linie/70">
          <AnimatePresence initial={false}>
            {sichtbar.map((p) => {
              const binIch = p.id === ich
              return (
                <motion.li key={p.id} layout="position" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 p-3.5 md:px-5 @3xl:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)_auto]">
                  <div className="flex min-w-0 items-center gap-3">
                    <PersonAvatar id={p.id} size="default" />
                    <div className="grid min-w-0 grid-cols-1">
                      <span className="font-bold text-pretty">
                        {vollerName(p)}
                        {binIch ? <span className="font-normal text-muted-foreground"> (du)</span> : null}
                      </span>
                      {/* Ist es zu schmal, rutscht die Schul-Adresse in die nächste Zeile, statt abgeschnitten zu werden */}
                      <span className="flex flex-wrap gap-x-2 text-small text-muted-foreground">
                        {p.klasse ? <span>Klasse {p.klasse}</span> : null}
                        {p.email ? <MailAdresse adresse={p.email} /> : null}
                      </span>
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5 @max-3xl:col-span-2 @max-3xl:row-start-2">
                    {rollenReihe.map((r) =>
                      p.rollen.includes(r) ? (
                        <span key={r} className={cn("inline-flex h-6 items-center rounded-[8px] px-2 text-xs font-bold text-tinte dark:text-foreground", rollenInfo[r].klasse)}>
                          {rollenLang[r]}
                        </span>
                      ) : null
                    )}
                    {p.rollen.includes("plattform") ? <span className="inline-flex h-6 items-center rounded-[8px] bg-butter px-2 text-xs font-bold text-tinte dark:text-foreground">Plattform-Admin</span> : null}
                    {p.status === "pausiert" ? <StatusBadge status="pausiert" label="Pausiert" /> : p.status === "deaktiviert" ? <StatusBadge status="deaktiviert" /> : p.status === "eingeladen" ? <StatusBadge status="eingeladen" /> : null}
                  </div>
                  {/* Der Menü-Knopf steht am Handy und Tablet oben rechts neben dem Namen, nicht allein in einer eigenen Zeile */}
                  <div className="flex items-center justify-end gap-2 @max-3xl:col-start-2 @max-3xl:row-start-1">
                    {p.status === "pausiert" ? (
                      <Button
                        size="sm"
                        variant="outline"
                        className="max-sm:hidden"
                        onClick={() => {
                          personFortsetzen(p.id, ich)
                          toast.success(`${p.vorname} ist wieder freigeschaltet`)
                        }}
                      >
                        <Play />
                        Pause beenden
                      </Button>
                    ) : null}
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button size="icon-sm" variant="ghost" aria-label={`Rollen und Konto von ${vollerName(p)}`}>
                          <MoreHorizontal />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end" className="w-64 rounded-tile p-2">
                        <DropdownMenuLabel className="text-label text-muted-foreground uppercase">Rollen</DropdownMenuLabel>
                        {rollenReihe.map((r) => (
                          <DropdownMenuCheckboxItem key={r} checked={p.rollen.includes(r)} onSelect={(e) => e.preventDefault()} onCheckedChange={() => rolleUmschalten(p, r)}>
                            {rollenLang[r]}
                          </DropdownMenuCheckboxItem>
                        ))}
                        <DropdownMenuSeparator />
                        <DropdownMenuLabel className="text-label text-muted-foreground uppercase">Konto</DropdownMenuLabel>
                        {p.status === "pausiert" ? (
                          <DropdownMenuItem
                            onSelect={() => {
                              personFortsetzen(p.id, ich)
                              toast.success(`${p.vorname} ist wieder freigeschaltet`)
                            }}
                          >
                            <Play />
                            Pause beenden
                          </DropdownMenuItem>
                        ) : (
                          <DropdownMenuItem
                            disabled={binIch || p.status === "deaktiviert"}
                            onSelect={() => {
                              setGrund("")
                              setPauseFuer(p.id)
                              setPauseOffen(true)
                            }}
                          >
                            <Pause />
                            Pausieren …
                          </DropdownMenuItem>
                        )}
                        {p.status === "deaktiviert" ? (
                          <DropdownMenuItem
                            onSelect={() => {
                              nutzerStatus(p.id, "aktiv", ich)
                              toast.success(`${p.vorname} ist wieder aktiv`)
                            }}
                          >
                            <Check />
                            Wieder aktivieren
                          </DropdownMenuItem>
                        ) : (
                          <DropdownMenuItem
                            disabled={binIch}
                            onSelect={() => {
                              nutzerStatus(p.id, "deaktiviert", ich)
                              toast(`${p.vorname} ist deaktiviert`)
                            }}
                          >
                            <Ban />
                            Deaktivieren
                          </DropdownMenuItem>
                        )}
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </div>
                  {p.status === "pausiert" && p.pause ? (
                    <p className="rounded-tile bg-vertieft/70 px-3 py-2 text-small text-muted-foreground @max-3xl:col-span-2 @3xl:col-span-3">
                      Grund: {p.pause.grund} · {vollerName(personVon(d, p.pause.von))}, {relativeZeit(p.pause.am, d.heute)}
                    </p>
                  ) : null}
                </motion.li>
              )
            })}
          </AnimatePresence>
        </ul>
      ) : (
        <Leer icon={Users} titel="Niemand gefunden" text="Anderer Filter oder andere Schreibweise?" />
      )}
      {liste.length > sichtbar.length ? (
        <Button variant="outline" className="justify-self-center" onClick={() => setMehr((m) => m + 1)}>
          Weitere {Math.min(SEITE, liste.length - sichtbar.length)} zeigen ({liste.length - sichtbar.length} übrig)
        </Button>
      ) : null}

      <Rueckfrage
        open={pauseOffen}
        onOpenChange={setPauseOffen}
        icon={Pause}
        ton="butter"
        titel={`${pauseName} pausieren?`}
        text={`${pauseName} kann dann nichts mehr tun und ist für andere nicht zu sehen, bis du die Pause beendest. ${pauseName} liest deine Begründung.`}
        bestaetigen="Pausieren"
        gefaehrlich
        gesperrt={grund.trim().length < 10}
        onBestaetigen={() => {
          if (!pauseFuer) return
          personPausieren(pauseFuer, grund, ich)
          toast(`${pauseName} ist pausiert`, { description: "Die Begründung steht im Protokoll." })
        }}
      >
        <Feld label="Warum? (Pflicht)" hinweis="Bitte keine Gesundheits- oder Familienangaben. Mindestens ein kurzer Satz.">
          {(id) => <Textarea id={id} value={grund} maxLength={300} onChange={(e) => setGrund(e.target.value)} placeholder="z. B. Es gab ein Problem zwischen zwei Schülern, wir sehen uns das an." className="min-h-24" />}
        </Feld>
      </Rueckfrage>

      <PersonEinladen open={einladen} onOpenChange={setEinladen} />
    </div>
  )
}

function passtFilter(p: Person, f: Filter) {
  if (f === "alle") return true
  if (f === "pausiert") return p.status === "pausiert"
  return p.rollen.includes(f)
}

function PersonEinladen({ open, onOpenChange }: { open: boolean; onOpenChange: (o: boolean) => void }) {
  const d = useDaten()
  const [vorname, setVorname] = useState("")
  const [nachname, setNachname] = useState("")
  const [rolle, setRolle] = useState<"schueler" | "lehrperson" | "sv">("schueler")
  const [klasse, setKlasse] = useState(d.einstellungen.klassen[0] ?? "")
  const ok = vorname.trim().length > 0 && nachname.trim().length > 0
  return (
    <Rueckfrage
      open={open}
      onOpenChange={onOpenChange}
      icon={UserPlus}
      ton="minze"
      titel="Person hinzufügen"
      text="In der echten App kommt jede Person mit dem Schulkonto (Microsoft) dazu. Im Prototyp legst du sie hier an."
      bestaetigen="Hinzufügen"
      gesperrt={!ok}
      onBestaetigen={() => {
        const domain = d.plattform.schulDomain
        const id = nutzerEinladen(
          { vorname, nachname, rolle: rolle === "lehrperson" ? "lehrperson" : "schueler", klasse: rolle === "lehrperson" ? undefined : klasse, email: `${nachname.trim().toLowerCase()}.${vorname.trim().toLowerCase()}@${domain}` },
          TESTPERSONEN.plattform
        )
        if (id && rolle === "sv") nutzerRollen(id, ["schueler", "sv"], TESTPERSONEN.plattform)
        toast.success(`${vorname.trim()} ${nachname.trim()} hinzugefügt`)
        setVorname("")
        setNachname("")
      }}
    >
      <div className="grid grid-cols-1 gap-3">
        <div className="grid grid-cols-2 gap-3">
          <Feld label="Vorname">{(id) => <Input id={id} value={vorname} onChange={(e) => setVorname(e.target.value)} maxLength={40} />}</Feld>
          <Feld label="Nachname">{(id) => <Input id={id} value={nachname} onChange={(e) => setNachname(e.target.value)} maxLength={40} />}</Feld>
        </div>
        <Segmente
          label="Rolle"
          aktiv={rolle}
          onChange={setRolle}
          werte={[
            { key: "schueler", label: "Schüler" },
            { key: "sv", label: "SV" },
            { key: "lehrperson", label: "Lehrperson" },
          ]}
        />
        {rolle !== "lehrperson" ? (
          <Feld label="Klasse">
            {(id) => (
              <Select value={klasse} onValueChange={setKlasse}>
                <SelectTrigger id={id} className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {d.einstellungen.klassen.map((k) => (
                    <SelectItem key={k} value={k}>
                      {k}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
          </Feld>
        ) : null}
        <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
          <ShieldCheck className="size-3.5" aria-hidden="true" />
          Schuladmins lädst du unter „Schuladmins“ ein.
        </p>
      </div>
    </Rueckfrage>
  )
}
