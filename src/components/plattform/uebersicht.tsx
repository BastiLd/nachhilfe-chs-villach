"use client"

// Plattform → Übersicht: Was wartet auf dich, die wichtigsten Zahlen, und der schnelle Weg zu jeder Seite. Darunter die
// Schulen. Die Kacheln stehen in denselben Gruppen wie im Menü („Verwalten“, „Einstellen“) und zeigen gleich den Stand.
// Was unter „Menüs & Tabs“ ausgeblendet ist, fehlt auch hier.

import { useMemo, useSyncExternalStore } from "react"
import Link from "next/link"
import {
  ArrowRight,
  BellRing,
  ChartNoAxesCombined,
  ClipboardCheck,
  FileLock2,
  FilePenLine,
  FileSignature,
  GraduationCap,
  Megaphone,
  MessagesSquare,
  PanelLeft,
  PartyPopper,
  QrCode,
  School,
  Send,
  ShieldUser,
  Users,
  UsersRound,
  Wallet,
  type LucideIcon,
} from "lucide-react"

import { StatReihe, StatTile } from "@/components/dashboard/stat-tile"
import { SymbolKachel, type Pastell } from "@/components/ds"
import { LageKarte } from "@/components/lage-karte"
import { PersonAvatar } from "@/components/person-avatar"
import { Funke } from "@/components/plattform/diagramme"
import { SchulenScreen } from "@/components/screens/plattform"
import { useAnsicht } from "@/components/shell/use-ansicht"
import { Button } from "@/components/ui/button"
import { tutorenListe, vornameVon } from "@/lib/abfragen"
import { schulenAn } from "@/lib/funktionen"
import { abonniere, beispielZaehlungen, eigeneZaehlungen, jeTag, type Zaehlung } from "@/lib/statistik"
import { cn } from "@/lib/utils"

type Ziel = { href: string; icon: LucideIcon; ton: Pastell; titel: string; text: string; /** Rote Zahl: So viele warten */ offen?: number }

const LEER: Zaehlung[] = []

/** „Ben, Jonas und Mia“; ab vier Namen „Ben, Jonas und 3 andere“ */
function aufzaehlung(namen: string[]) {
  if (namen.length > 3) return `${namen.slice(0, 2).join(", ")} und ${namen.length - 2} andere`
  return namen.length > 1 ? `${namen.slice(0, -1).join(", ")} und ${namen.at(-1)}` : (namen[0] ?? "")
}

export function PlattformUebersicht() {
  const { daten: d, ich, tab } = useAnsicht()
  const p = d.plattform
  const wartend = d.bewerbungen.filter((b) => b.status === "offen" || b.status === "rueckfrage")
  const blatt = d.bewerbungen.filter((b) => b.status === "blatt").length
  const anfragen = d.datenAnfragen.filter((a) => a.status === "offen").length
  const personen = d.personen.filter((x) => x.status !== "deaktiviert")
  const geaenderteTabs = Object.values(p.tabs).reduce((s, jeBereich) => s + Object.values(jeBereich).reduce((t, e) => t + Object.keys(e ?? {}).length, 0), 0)
  const letzte = [...d.neuigkeiten].sort((a, b) => b.am.localeCompare(a.am))[0]

  // Aufrufe der letzten 7 Tage: dieselben Zahlen wie unter „Statistik“
  const eigene = useSyncExternalStore(abonniere, eigeneZaehlungen, () => LEER)
  const aufrufe = useMemo(() => jeTag(p.beispieldaten ? [...beispielZaehlungen(d.heute), ...eigene] : eigene, { art: "seite", tage: 7 }, d.heute).map((t) => t.n), [p.beispieldaten, d.heute, eigene])

  const gruppen: { titel: string; spalten: string; ziele: Ziel[] }[] = [
    {
      titel: "Verwalten",
      spalten: "@xl:grid-cols-2 @4xl:grid-cols-3",
      ziele: [
        { href: "/plattform/personen", icon: UsersRound, ton: "himmel", titel: "Personen & Rollen", text: "Rollen geben und nehmen, pausieren" },
        { href: "/plattform/klassen", icon: School, ton: "minze", titel: "Klassenlisten", text: `${d.einstellungen.klassen.length} Klassen zum Ansehen und Drucken` },
        { href: "/plattform/datenanfragen", icon: FileLock2, ton: "lila", titel: "Datenanfragen", text: anfragen ? "Antwort innerhalb eines Monats" : "Gerade ist nichts offen", offen: anfragen },
        { href: "/plattform/neuigkeiten", icon: Send, ton: "pfirsich", titel: "Neuigkeiten senden", text: letzte ? `Zuletzt: „${letzte.titel}“` : "Neuerungen und Infos an alle, mit Bildern" },
        { href: "/plattform/nachrichten", icon: MessagesSquare, ton: "rosa", titel: "Nachrichten", text: p.teamChat.an ? `Team-Chat „${p.teamChat.name}“ ist an` : "Team-Chat ist aus (ihr schreibt über Teams)" },
        { href: "/plattform/statistik", icon: ChartNoAxesCombined, ton: "butter", titel: "Statistik", text: "Was genutzt wird und was gefragt ist" },
      ],
    },
    {
      titel: "Einstellen",
      spalten: "@xl:grid-cols-2",
      ziele: [
        { href: "/plattform/tabs", icon: PanelLeft, ton: "minze", titel: "Menüs & Tabs", text: geaenderteTabs ? `${geaenderteTabs} Änderungen am Standard` : "Alles wie im Standard" },
        { href: "/plattform/regeln", icon: BellRing, ton: "butter", titel: "Regeln & Benachrichtigungen", text: `Tutor ab der ${p.tutorAbStufe}. Klasse · Beispieldaten ${p.beispieldaten ? "an" : "aus"}` },
        { href: "/plattform/regeln-seite", icon: FilePenLine, ton: "lila", titel: "Regeln-Seite", text: p.regelnSeite.an ? `„${p.regelnSeite.titel}“ ist für alle sichtbar` : "Noch ausgeblendet, du kannst sie in Ruhe schreiben" },
        { href: "/plattform/qr", icon: QrCode, ton: "pfirsich", titel: "QR-Code & Teilen", text: "QR-Code gestalten, Texte für Insta, TikTok und Gruppen" },
      ],
    },
    {
      titel: "Weitere Schulen und Geld",
      spalten: "@xl:grid-cols-2 @4xl:grid-cols-3",
      ziele: [
        { href: "/plattform/schuladmins", icon: ShieldUser, ton: "himmel", titel: "Schuladmins", text: "Wer welche Schule verwaltet" },
        { href: "/plattform/werbung", icon: Megaphone, ton: "pfirsich", titel: "Werbung & Lizenzen", text: "Je Schule: mit Werbung oder werbefrei" },
        { href: "/plattform/finanzen", icon: Wallet, ton: "minze", titel: "Finanzen", text: "Einnahmen, Ausgaben und Rechnungen" },
      ],
    },
  ]

  return (
    <div className="grid grid-cols-1 gap-gross">
      {wartend.length ? (
        <LageKarte
          personId={ich}
          icon={ClipboardCheck}
          farbe="pfirsich"
          gesicht="neugierig"
          flaeche="bg-butter"
          titel={wartend.length === 1 ? "Eine Anmeldung wartet auf dich" : `${wartend.length} Anmeldungen warten auf dich`}
          knopf={
            <>
              <span aria-hidden="true" className="flex shrink-0 -space-x-2.5 @max-2xl:hidden">
                {wartend.slice(0, 4).map((b) => (
                  <PersonAvatar key={b.id} id={b.personId} className="rounded-[14px] border-2 border-card" />
                ))}
              </span>
              <Button asChild>
                <Link href="/plattform/freigaben">
                  Ansehen und freigeben
                  <ArrowRight />
                </Link>
              </Button>
            </>
          }
        >
          {aufzaehlung(wartend.map((b) => vornameVon(d, b.personId)))} {wartend.length === 1 ? "möchte" : "möchten"} Nachhilfe geben. Das unterschriebene Blatt ist da.
        </LageKarte>
      ) : (
        <LageKarte
          personId={ich}
          icon={PartyPopper}
          farbe="butter"
          gesicht="lachend"
          flaeche="bg-marke-hell"
          titel="Alles erledigt"
          knopf={
            <Button asChild variant="outline">
              <Link href="/plattform/freigaben">
                Zu den Freigaben
                <ArrowRight />
              </Link>
            </Button>
          }
        >
          Gerade wartet keine Anmeldung auf dich. Kommt eine neue, läutet oben die Glocke.
        </LageKarte>
      )}

      <StatReihe>
        <StatTile label="Tutorinnen und Tutoren" value={tutorenListe(d).length} icon={GraduationCap} farbe="minze" hint="in der Übersicht sichtbar" />
        <StatTile label="Personen" value={personen.length} icon={Users} farbe="himmel" hint="an der CHS Villach" />
        <StatTile label="Blatt erstellt" value={blatt} icon={FileSignature} farbe="lila" hint="Unterschrift fehlt noch" />
        <StatTile label="Seitenaufrufe" value={aufrufe.reduce((s, n) => s + n, 0)} icon={ChartNoAxesCombined} farbe="butter" hint="in den letzten 7 Tagen">
          <span className="@max-lg:hidden">
            <Funke werte={aufrufe} />
          </span>
        </StatTile>
      </StatReihe>

      {gruppen.map((g) => {
        const ziele = g.ziele.filter((z) => tab(z.href))
        return ziele.length ? (
          // Spalten nach der Breite des Inhalts (@container): Am Tablet steht die Seitenleiste daneben
          <section key={g.titel} aria-label={g.titel} className="@container grid grid-cols-1 gap-4">
            <h2 className="font-heading text-h2">{g.titel}</h2>
            <ul className={cn("grid grid-cols-1 gap-3 @xl:gap-klein", g.spalten)}>
              {ziele.map((z) => (
                <li key={z.href}>
                  <ZielKachel {...z} />
                </li>
              ))}
            </ul>
          </section>
        ) : null
      })}

      {/* Weitere Schulen, Lizenzen und Geld sind zum Start versteckt (Plattform → Menüs & Tabs blendet sie ein) */}
      {schulenAn(d) ? (
        <section aria-labelledby="schulen" className="grid grid-cols-1 gap-4">
          <h2 id="schulen" className="font-heading text-h2">
            Schulen
          </h2>
          <SchulenScreen />
        </section>
      ) : null}
    </div>
  )
}

function ZielKachel({ href, icon, ton, titel, text, offen }: Ziel) {
  return (
    <Link
      href={href}
      data-neigung=""
      className="group flex h-full items-center gap-4 rounded-card bg-card p-4 shadow-weich ring-1 ring-linie/70 outline-none transition-[translate,box-shadow] hover:ring-marke/40 focus-visible:ring-3 focus-visible:ring-ring/50 md:p-5 motion-safe:hover:-translate-y-0.5"
    >
      <SymbolKachel icon={icon} ton={ton} className="transition-[scale,rotate] duration-500 ease-feder motion-safe:group-hover:scale-110 motion-safe:group-hover:-rotate-6" />
      <span className="grid min-w-0 flex-1 grid-cols-1 gap-0.5">
        <span className="font-heading text-h3 text-balance">{titel}</span>
        <span className="text-small text-pretty text-muted-foreground">{text}</span>
      </span>
      {offen ? (
        <span className="flex h-7 min-w-7 shrink-0 items-center justify-center rounded-[9px] bg-gefahr px-2 text-small font-bold text-white tabular-nums">
          {offen}
          <span className="sr-only"> offen</span>
        </span>
      ) : (
        <ArrowRight className="size-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-1" aria-hidden="true" />
      )}
    </Link>
  )
}
