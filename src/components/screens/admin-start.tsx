"use client"

// Startseite der Verwaltung: Kennzahlen und Aufgaben, alles aus dem Bestand gerechnet.

import Link from "next/link"
import { AnimatePresence, motion } from "motion/react"
import { Activity, ArrowRight, CalendarRange, FileCheck, Flag, ListTodo, PartyPopper, ShieldCheck, UserPlus, UserX, Users, type LucideIcon } from "lucide-react"

import { Sparkline } from "@/components/admin/sparkline"
import { StatusRing } from "@/components/admin/status-ring"
import { nameVon, prozent, useAbgang, useAdmin, type Abgang } from "@/components/admin/teile"
import { Hinweis, Leer } from "@/components/bausteine"
import { PageHeader } from "@/components/dashboard/page-header"
import { StatReihe, StatTile } from "@/components/dashboard/stat-tile"
import { type KachelTon, MitPunkten, Panel, SymbolKachel } from "@/components/ds"
import { LageKarte } from "@/components/lage-karte"
import { Button } from "@/components/ui/button"
import { adminOffen, eigeneSchule, nutzerZahlen, personVon, statusVerteilung, stornoQuote, terminProWoche } from "@/lib/abfragen"
import { datumKurz, datumLang, montagVon, relativeZeit, schulBasis, schuljahrVon } from "@/lib/dates"
import type { Daten, DatenAnfrageArt } from "@/lib/modell"

type AufgabenArt = "bewerbung" | "klaerung" | "daten" | "meldung"

type Aufgabe = { id: string; art: AufgabenArt; titel: string; detail: string; href: string; aktion: string }

const aufgabenStil: Record<AufgabenArt, { icon: LucideIcon; label: string; ton: KachelTon }> = {
  bewerbung: { icon: FileCheck, label: "Bewerbung", ton: "lila" },
  klaerung: { icon: UserX, label: "Nicht erschienen", ton: "rosa" },
  daten: { icon: ShieldCheck, label: "Datenanfrage", ton: "minze" },
  meldung: { icon: Flag, label: "Gemeldete Nachricht", ton: "butter" },
}

const anfrageArt: Record<DatenAnfrageArt, string> = {
  auskunft: "Auskunft",
  loeschung: "Löschung",
  berichtigung: "Berichtigung",
  einschraenkung: "Einschränkung",
  widerspruch: "Widerspruch",
  eltern: "Zustimmung der Eltern",
}

/** Alles, was auf eine Entscheidung wartet: eine Zeile je Bewerbung, Klärungsfall, Datenanfrage und Meldung */
function aufgabenAus(d: Daten): Aufgabe[] {
  const aus: Aufgabe[] = []
  for (const b of d.bewerbungen) {
    if (b.status !== "offen" && b.status !== "rueckfrage") continue
    aus.push({
      id: b.id,
      art: "bewerbung",
      titel: `${nameVon(d, b.personId)} möchte Nachhilfe geben`,
      detail: b.status === "rueckfrage" ? `${b.faecher.join(", ")} · Rückfrage gestellt, Antwort steht aus` : `${b.faecher.join(", ")} · Blätter gesendet ${relativeZeit(b.eingereichtAm ?? b.angelegtAm, d.heute)}`,
      href: "/admin/bewerbungen",
      aktion: "Prüfen",
    })
  }
  for (const f of d.faelle) {
    if (f.status !== "offen") continue
    const t = d.termine.find((x) => x.id === f.terminId)
    if (!t) continue
    aus.push({
      id: f.id,
      art: "klaerung",
      titel: `${nameVon(d, t.tutorId)} und ${nameVon(d, t.schuelerId)} melden Unterschiedliches`,
      detail: `${t.fach} am ${datumKurz(t.datum)}${f.rueckfrageAm ? " · Rückfrage gesendet" : ""}`,
      href: "/admin/nicht-erschienen",
      aktion: "Klären",
    })
  }
  for (const a of d.datenAnfragen) {
    if (a.status !== "offen") continue
    aus.push({
      id: a.id,
      art: "daten",
      titel: `${anfrageArt[a.art]}: ${nameVon(d, a.personId)}`,
      detail: `gestellt ${relativeZeit(a.am, d.heute)}`,
      href: "/admin/datenanfragen",
      aktion: "Bearbeiten",
    })
  }
  for (const m of d.meldungen) {
    if (m.status !== "offen") continue
    aus.push({
      id: m.id,
      art: "meldung",
      titel: "Eine Nachricht wurde gemeldet",
      detail: `gemeldet ${relativeZeit(m.am, d.heute)} · du siehst nur diese eine Nachricht`,
      href: "/admin/nachrichten",
      aktion: "Ansehen",
    })
  }
  return aus
}

/** „2 Bewerbungen, 1 Klärungsfall und 2 Datenanfragen“ */
function offenText({ bewerbungen, faelle, datenAnfragen, meldungen }: ReturnType<typeof adminOffen>) {
  const teile = [
    bewerbungen && `${bewerbungen} ${bewerbungen === 1 ? "Bewerbung" : "Bewerbungen"}`,
    faelle && `${faelle} ${faelle === 1 ? "Klärungsfall" : "Klärungsfälle"}`,
    datenAnfragen && `${datenAnfragen} ${datenAnfragen === 1 ? "Datenanfrage" : "Datenanfragen"}`,
    meldungen && `${meldungen} gemeldete ${meldungen === 1 ? "Nachricht" : "Nachrichten"}`,
  ].filter(Boolean)
  return `${teile.length > 1 ? `${teile.slice(0, -1).join(", ")} und ${teile.at(-1)}` : teile[0]}. Alles steht gleich hier unten.`
}

export function AdminStartScreen() {
  const { d, ich } = useAdmin()
  const vorname = personVon(d, ich)?.vorname ?? ""
  const schule = eigeneSchule(d)

  const offen = adminOffen(d)
  const aufgabenZahl = offen.bewerbungen + offen.faelle + offen.datenAnfragen + offen.meldungen
  const aufgaben = aufgabenAus(d)
  // Hier und nicht in der Zeile: Eine Zeile, die geht, behält die Eigenschaften vom letzten Zeichnen als Teil der Liste
  const abgang = useAbgang({ opacity: 0, scale: 0.96 })

  const wochen = terminProWoche(d)
  // Die Kennzahl gilt für die laufende Schulwoche. Am Wochenende und in den Ferien ist das schon die nächste:
  // Dann soll die Kachel nicht „diese Woche“ behaupten.
  const laufendeWoche = montagVon(schulBasis(d.heute)) === montagVon(d.heute)
  const dieseWoche = wochen.at(-1)?.wert ?? 0
  const diff = dieseWoche - (wochen.at(-2)?.wert ?? 0)
  const nutzer = nutzerZahlen(d)
  const storno = stornoQuote(d)
  const termineHeute = d.termine.filter((t) => t.datum === d.heute && t.status === "bestaetigt").length

  return (
    <div className="grid grid-cols-1 gap-gross">
      <PageHeader
        eyebrow={`Verwaltung · ${schule.name}`}
        title={`Hallo, ${vorname}`}
        description={
          <MitPunkten>
            <span>{datumLang(d.heute)}</span>
            {termineHeute ? <span>{termineHeute === 1 ? "1 Termin heute" : `${termineHeute} Termine heute`}</span> : null}
          </MitPunkten>
        }
      />

      {/* Zum Start hat die Schule keine Schuladmins (Plattform → Regeln). Der Plattform-Admin kann den Bereich trotzdem
          über „Ansicht als“ ansehen und herzeigen: Dann steht hier, warum manches (z. B. Freigaben) fehlt. */}
      {d.plattform.verwaltung.schuladmin ? null : (
        <Hinweis titel="Vorschau: Die Rolle Schuladmin ruht an dieser Schule">
          <p>
            Freigaben, Nutzer und Meldungen landen gerade beim Plattform-Admin. Er schaltet die Rolle unter „Regeln &amp; Benachrichtigungen“ ein, mit „Diese Schule hat Schuladmins“. Dann kommen hier auch die
            Freigaben dazu.
          </p>
        </Hinweis>
      )}

      <LageKarte
        personId={ich}
        icon={aufgabenZahl ? ListTodo : PartyPopper}
        farbe={aufgabenZahl ? "pfirsich" : "butter"}
        gesicht={aufgabenZahl ? "neugierig" : "lachend"}
        flaeche={aufgabenZahl ? "bg-butter" : "bg-marke-hell"}
        titel={aufgabenZahl === 0 ? "Alles erledigt" : aufgabenZahl === 1 ? "Eine Aufgabe wartet auf dich" : `${aufgabenZahl} Aufgaben warten auf dich`}
        knopf={
          <Button asChild variant="outline">
            <Link href="/admin/nutzer?einladen=1">
              <UserPlus />
              Nutzer einladen
            </Link>
          </Button>
        }
      >
        {aufgabenZahl === 0 ? "Keine Bewerbung, kein Klärungsfall und keine Datenanfrage ist offen." : offenText(offen)}
      </LageKarte>

      <StatReihe>
        <StatTile
          label={laufendeWoche ? "Termine diese Woche" : "Termine nächste Schulwoche"}
          value={dieseWoche}
          icon={CalendarRange}
          farbe="himmel"
          hint={`${wochen.at(-1)?.label ?? ""} · ${diff === 0 ? "gleich viele wie" : `${Math.abs(diff)} ${diff > 0 ? "mehr" : "weniger"} als`} in der Woche davor`}
        >
          <Sparkline punkte={wochen} unit="Termine" />
        </StatTile>
        <StatTile
          label="Nutzer"
          value={nutzer.gesamt}
          icon={Users}
          farbe="minze"
          hint={`${nutzer.schueler} Schüler · ${nutzer.tutoren} Tutoren · ${nutzer.lehrpersonen} ${nutzer.lehrpersonen === 1 ? "Lehrperson" : "Lehrpersonen"} · ${nutzer.admins} ${nutzer.admins === 1 ? "Admin" : "Admins"}`}
        />
        <StatTile label="Aktive Tutoren" value={nutzer.aktiveTutoren} icon={Activity} farbe="pfirsich" hint={`von ${nutzer.tutoren} Tutoren mit einem Termin in der letzten oder nächsten Woche`} />
      </StatReihe>

      <div className="grid grid-cols-1 gap-gross xl:grid-cols-5">
        <Panel className="xl:col-span-3" title="Aufgaben" description="Was auf eine Entscheidung von dir wartet">
          {aufgaben.length ? (
            <ul className="relative grid grid-cols-1 gap-1">
              <AnimatePresence initial={false} mode="popLayout">
                {aufgaben.map((a) => (
                  // Art und Kennung zusammen: Kennungen sind nur innerhalb ihrer Sammlung eindeutig
                  <AufgabenZeile key={`${a.art}-${a.id}`} aufgabe={a} abgang={abgang} />
                ))}
              </AnimatePresence>
            </ul>
          ) : (
            <Leer icon={PartyPopper} titel="Alles erledigt!" text="Keine Bewerbung, kein Klärungsfall, keine Datenanfrage wartet. Neue Aufgaben erscheinen hier von selbst." gut />
          )}
        </Panel>

        <Panel className="xl:col-span-2" title={`Schuljahr ${schuljahrVon(d.heute)}`} description="Alle Termine nach Status">
          <div className="grid grid-cols-1 gap-5">
            <StatusRing data={statusVerteilung(d)} unit="Termine" />
            <Link
              href="/admin/stornierungen"
              className="group flex items-center justify-between gap-3 rounded-tile bg-vertieft/70 px-4 py-3 outline-none hover:bg-vertieft focus-visible:ring-3 focus-visible:ring-ring/50"
            >
              <span className="grid grid-cols-1 gap-0.5">
                <span className="text-label text-muted-foreground uppercase">Absagequote</span>
                <span className="text-small">
                  <span className="font-heading text-h3 tabular-nums">{prozent(storno.quote)}</span>{" "}
                  <span className="text-muted-foreground">
                    · {storno.abgesagt} von {storno.faellig} fälligen Terminen
                  </span>
                </span>
              </span>
              <ArrowRight className="size-5 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
            </Link>
          </div>
        </Panel>
      </div>
    </div>
  )
}

function AufgabenZeile({ aufgabe, abgang, ref }: { aufgabe: Aufgabe; abgang: Abgang; ref?: React.Ref<HTMLLIElement> }) {
  const { icon, label, ton } = aufgabenStil[aufgabe.art]
  return (
    <motion.li
      ref={ref}
      layout="position"
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      exit={abgang}
      transition={{ type: "spring", stiffness: 420, damping: 34 }}
      className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-x-3 gap-y-2 rounded-tile p-2.5 hover:bg-vertieft/60 sm:grid-cols-[auto_minmax(0,1fr)_auto] sm:gap-x-4"
    >
      <SymbolKachel icon={icon} ton={ton} className="self-start sm:self-center" />
      <div className="grid min-w-0 grid-cols-1 gap-0.5">
        <p className="text-label text-muted-foreground uppercase">{label}</p>
        <p className="font-bold">{aufgabe.titel}</p>
        <p className="text-small text-muted-foreground">{aufgabe.detail}</p>
      </div>
      {/* Am Handy steht der Knopf unter dem Text, damit der Text die ganze Breite hat */}
      <Button asChild variant="outline" className="col-start-2 justify-self-start sm:col-start-3">
        <Link href={aufgabe.href}>
          {aufgabe.aktion}
          <span className="sr-only">: {aufgabe.titel}</span>
        </Link>
      </Button>
    </motion.li>
  )
}
