"use client"

// Startseite für Schülerinnen und Schüler (und Tutoren): alles aus dem Bestand der aktuellen Person.
// Oben die Fächer als Schlüsselanhänger, darunter was zu erledigen ist, Kennzahlen, nächste Termine,
// letzte Aktivität und die eigenen Tutoren. Wer nur als Schülerin oder Schüler unterwegs ist,
// sieht keine Tutor-Zahlen und keine Tutor-Hinweise.

import Link from "next/link"
import { AnimatePresence, motion } from "motion/react"
import {
  ArrowRight,
  Bell,
  BookOpen,
  CalendarClock,
  CalendarPlus,
  CircleCheck,
  CircleHelp,
  CircleX,
  Clock,
  GraduationCap,
  Hourglass,
  Inbox,
  MapPin,
  MessageCircle,
  Reply,
  Search,
  ShieldCheck,
  Users,
  Video,
  type LucideIcon,
} from "lucide-react"

import { Hinweis, Leer } from "@/components/bausteine"
import { PageHeader } from "@/components/dashboard/page-header"
import { DatumBlock, FachTag, Panel, StatusBadge } from "@/components/ds"
import { AdSlot } from "@/components/home/ad-slot"
import { StartseiteEinfach } from "@/components/home/startseite-einfach"
import { SubjectChains } from "@/components/home/subject-chains"
import { PersonAvatar } from "@/components/person-avatar"
import { elternOkOffen } from "@/components/shell/datenschutz-wache"
import { useAnsicht } from "@/components/shell/use-ansicht"
import { BookTutorButton } from "@/components/tutors/booking-dialog"
import { naherTag, offeneAnfragen } from "@/components/tutors/tutor-daten"
import { Button } from "@/components/ui/button"
import {
  anfragenAn,
  anstehende,
  benachrichtigungenVon,
  benachrichtigungText,
  gegebeneMinuten,
  gegenueber,
  klasseFuer,
  meineSchueler,
  meineTutoren,
  nameFuer,
  rolleIn,
  rueckmeldungOffen,
  tutorenListe,
} from "@/lib/abfragen"
import { benachrichtigungGelesen } from "@/lib/aktionen"
import { datumLang, relativeZeit, schuljahrVon, stundenText, zeitspanne } from "@/lib/dates"
import type { Benachrichtigung, BenachrichtigungArt, Daten, Termin } from "@/lib/modell"
import { tutorSeiten } from "@/lib/nav"
import { cn } from "@/lib/utils"

/** Die sechs Fächer an den Ketten (Sprachen und Mathematik); alle anderen findet man über den Link darunter */
const KETTEN_FAECHER = ["Mathematik", "Deutsch", "Englisch", "Italienisch", "Spanisch", "Slowenisch"]

const zahlwort = (n: number, eins: string, mehr: string) => `${n} ${n === 1 ? eins : mehr}`

/**
 * Startseite im Schüler-Bereich. Standard ist die einfache Fassung (Kontakt über Teams). Die ausführliche mit
 * Terminen und Kennzahlen gibt es, wenn der Plattform-Admin das Buchen in der App für die Schule eingeschaltet hat.
 */
export function Startseite() {
  const { tab } = useAnsicht()
  return tab("/buchungen") ? <StartseiteMitBuchung /> : <StartseiteEinfach />
}

function StartseiteMitBuchung() {
  const { ich, daten: d, istTutor } = useAnsicht()
  const heute = d.heute
  const gesperrt = elternOkOffen(d, ich)

  const rollen: ("schueler" | "tutor")[] = istTutor ? ["schueler", "tutor"] : ["schueler"]
  const kommende = anstehende(d, ich, rollen)
  const fest = kommende.filter((t) => t.status === "bestaetigt")
  const festAlsTutor = fest.filter((t) => rolleIn(t, ich) === "tutor").length
  const meineAnfragen = offeneAnfragen(d, ich)
  const tutoren = meineTutoren(d, ich)
  // Hinweise, die zum Tutor-Bereich führen, sieht nur, wer ihn gerade hat
  const aktivitaet = benachrichtigungenVon(d, ich)
    .filter((b) => istTutor || !tutorSeiten.some((s) => b.href.startsWith(s)))
    .slice(0, 5)
  // Gezählt wird, wen die Suche für das Fach zeigt: ohne Tutor-Bereich also ohne die eigene Karte
  const buchbar = tutorenListe(d).filter((t) => istTutor || t.person.id !== ich)
  const ketten = KETTEN_FAECHER.filter((f) => d.einstellungen.faecher.includes(f)).map((fach) => ({ fach, tutoren: buchbar.filter((t) => t.profil.faecher.includes(fach)).length }))

  return (
    <div className="grid grid-cols-1 gap-gross">
      <PageHeader
        eyebrow={`Schuljahr ${schuljahrVon(heute)}`}
        // Die Begrüßung mit Namen steht schon in der Kopfzeile, deshalb hier nur Titel und Datum
        title="Deine Übersicht"
        description={`Heute ist ${datumLang(heute)}`}
        actions={
          // Erst ab lg: Am Tablet ist neben dem Menü kein Platz für Titel UND Knopf (der Titel bräche um, der Knopf
          // rutschte in die Datumszeile). Dort führen das Fächer-Band und „Finde Tutoren“ im Menü zur Buchung.
          <Button asChild variant="cta" size="xl" className="hidden lg:inline-flex">
            <Link href="/tutoren">
              <CalendarPlus className="size-5" />
              Session buchen
            </Link>
          </Button>
        }
      />

      {gesperrt ? (
        <Hinweis art="achtung" titel="Das Okay deiner Eltern fehlt noch">
          <p>
            Du kannst dich schon umsehen. Buchen und Schreiben geht, sobald deine Eltern im Sekretariat zugestimmt haben. Wie es weitergeht, steht bei{" "}
            <Link href="/profil">Profil &amp; Privatsphäre</Link>.
          </p>
        </Hinweis>
      ) : null}

      {/* Fächer-Band mit Ketten */}
      <section aria-labelledby="faecher-titel" data-tour="faecher" className="relative overflow-hidden rounded-band bg-card px-4 pt-5 pb-5 shadow-weich ring-1 ring-linie/70 md:px-8 md:pt-7 md:pb-7">
        <div className="mb-5 flex items-center gap-4">
          <PersonAvatar id={ich} size="lg" lebendig />
          <div className="relative rounded-tile bg-vertieft px-4 py-2.5 before:absolute before:top-1/2 before:-left-1.5 before:size-3 before:-translate-y-1/2 before:rotate-45 before:bg-vertieft">
            <h2 id="faecher-titel" className="font-heading text-h3 md:text-h2">
              Wobei brauchst du Hilfe?
            </h2>
            <p className="text-small text-muted-foreground">
              <span className="hidden md:inline">Fahr über ein Fach und gib ihm einen Schubs. Ein Klick zeigt dir, wer dir dabei hilft.</span>
              <span className="md:hidden">Tipp ein Fach an und sieh, wer dir dabei hilft.</span>
            </p>
          </div>
        </div>
        {ketten.length ? <SubjectChains subjects={ketten} /> : null}
        <p className="mt-1 text-center">
          <Link
            href="/tutoren"
            className="inline-flex min-h-10 items-center gap-1.5 rounded-[10px] px-3 text-small font-bold text-marke underline-offset-4 outline-none hover:underline focus-visible:ring-3 focus-visible:ring-ring/50 dark:text-marke-tief"
          >
            Alle {d.einstellungen.faecher.length} Fächer ansehen
            <ArrowRight className="size-4" aria-hidden="true" />
          </Link>
        </p>
      </section>

      <ZuErledigen d={d} ich={ich} istTutor={istTutor} />

      <section aria-label="Kennzahlen" className={cn("grid grid-cols-2 gap-3 md:gap-klein", istTutor && "lg:grid-cols-4")}>
        <Kachel
          label="Anstehende Termine"
          wert={fest.length}
          icon={CalendarClock}
          farbe="lila"
          href={istTutor ? "/kalender" : "/buchungen"}
          hinweis={!fest.length ? "noch nichts fix" : istTutor && festAlsTutor ? `${fest.length - festAlsTutor} nimmst du, ${festAlsTutor} gibst du` : "fix zugesagt"}
        />
        <Kachel
          label="Offene Anfragen"
          wert={meineAnfragen.length}
          icon={Hourglass}
          farbe="butter"
          href="/buchungen"
          hinweis={!meineAnfragen.length ? "alles beantwortet" : meineAnfragen.length === 1 ? "wartet auf Antwort" : "warten auf Antwort"}
        />
        {istTutor ? (
          <>
            <Kachel label="Aktive Schüler" wert={meineSchueler(d, ich).length} icon={Users} farbe="minze" href="/meine-schueler" hinweis="die du betreust" />
            <Kachel
              label="Gegebene Stunden"
              wert={stundenText(gegebeneMinuten(d, ich))}
              icon={GraduationCap}
              farbe="pfirsich"
              href={d.einstellungen.module.zertifikat ? "/zertifikat" : "/sessions"}
              hinweis={`im Schuljahr ${schuljahrVon(heute)}`}
            />
          </>
        ) : null}
      </section>

      {/* Erst ab xl nebeneinander: Neben dem Menü wäre die rechte Spalte vorher zu schmal für die Texte */}
      <div className="grid grid-cols-1 gap-gross xl:grid-cols-3">
        <Panel
          className="xl:col-span-2"
          title="Nächste Termine"
          action={
            <Button asChild variant="ghost" className="-my-2 -mr-4">
              <Link href="/kalender">
                Kalender
                <ArrowRight />
              </Link>
            </Button>
          }
        >
          {kommende.length ? (
            <ul className="-mx-2 grid grid-cols-1 gap-1">
              {kommende.slice(0, 5).map((t) => (
                <TerminZeile key={t.id} t={t} d={d} ich={ich} mitRolle={istTutor} />
              ))}
            </ul>
          ) : (
            <Leer icon={CalendarClock} titel="Noch keine Termine" text="Sobald du etwas anfragst, steht es hier." className="py-8">
              <Button asChild>
                <Link href="/tutoren">
                  <Search />
                  Tutorinnen und Tutoren finden
                </Link>
              </Button>
            </Leer>
          )}
          {kommende.length > 5 ? (
            <p className="mt-3 text-small text-muted-foreground">
              und {zahlwort(kommende.length - 5, "weiterer Termin", "weitere Termine")} im{" "}
              <Link href="/kalender" className="font-bold text-marke underline underline-offset-2 dark:text-marke-tief">
                Kalender
              </Link>
            </p>
          ) : null}
        </Panel>

        <Panel title="Letzte Aktivität">
          {aktivitaet.length ? (
            <ul className="-mx-2 grid grid-cols-1 gap-1">
              {aktivitaet.map((b) => (
                <AktivitaetZeile key={b.id} b={b} text={benachrichtigungText(d, b.text, ich)} heute={heute} />
              ))}
            </ul>
          ) : (
            <Leer icon={Bell} titel="Noch nichts los" text="Zusagen, Nachrichten und neue Kurse erscheinen hier." className="py-8" />
          )}
        </Panel>
      </div>

      <Panel
        title="Meine Tutoren"
        description="Schnell wieder anfragen"
        action={
          tutoren.length ? (
            <Button asChild variant="ghost" className="-my-2 -mr-4">
              <Link href="/meine-tutoren">
                Alle
                <ArrowRight />
              </Link>
            </Button>
          ) : null
        }
      >
        {tutoren.length ? (
          // Spalten nach dem Platz im Kasten (nicht nach der Fensterbreite): So bleibt neben dem Menü immer Raum für den Namen
          <ul className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,22rem),1fr))] gap-3">
            {tutoren.slice(0, 6).map((t) => (
              <li key={t.person.id} className="flex items-center gap-2.5 rounded-tile bg-vertieft/70 p-3 sm:gap-3">
                {/* Am Handy ist neben Figur und Knopf wenig Platz: Die Figur ist dort etwas kleiner, und ein langer
                    Name bricht lieber um, als abgeschnitten zu werden */}
                <PersonAvatar id={t.person.id} size="lg" className="max-sm:[&>span:first-child]:size-11 max-sm:[&>span:first-child]:rounded-[12px]" />
                <div className="min-w-0 flex-1">
                  <p className="leading-snug font-bold text-pretty">{nameFuer(d, t.person.id, ich)}</p>
                  <p className="text-small text-pretty text-muted-foreground">{[klasseFuer(d, t.person.id, ich), t.profil.faecher.join(", ")].filter(Boolean).join(" · ")}</p>
                </div>
                <BookTutorButton tutorId={t.person.id} label="Buchen" variant="outline" />
              </li>
            ))}
          </ul>
        ) : (
          <Leer icon={Users} titel="Noch keine Tutoren" text="Nach deinem ersten zugesagten Termin findest du die Person hier wieder." className="py-8">
            <Button asChild variant="outline">
              <Link href="/tutoren">
                <Search />
                Jemanden finden
              </Link>
            </Button>
          </Leer>
        )}
      </Panel>

      <AdSlot />
    </div>
  )
}

// ---------------------------------------------------------------------------
// Zu erledigen
// ---------------------------------------------------------------------------

type Aufgabe = { key: string; icon: LucideIcon; titel: string; text: string; href: string }

function aufgabenVon(d: Daten, ich: string, istTutor: boolean): Aufgabe[] {
  const liste: Aufgabe[] = []
  // Online-Termine von heute: der einzige Weg von der Startseite in den Session-Raum, immer mit dem Termin in der Adresse
  if (d.einstellungen.module.online) {
    for (const t of anstehende(d, ich, istTutor ? ["schueler", "tutor"] : ["schueler"])) {
      if (t.status !== "bestaetigt" || t.ort !== "online" || t.datum !== d.heute) continue
      const alsTutor = rolleIn(t, ich) === "tutor"
      liste.push({
        key: `raum-${t.id}`,
        icon: Video,
        titel: `Heute online: ${t.fach} ${alsTutor ? "mit" : "bei"} ${nameFuer(d, gegenueber(t, ich), ich)}`,
        text: `${zeitspanne(t.von, t.bis)}. Hier geht es in den Session-Raum.`,
        href: `/session-raum?termin=${t.id}`,
      })
    }
  }
  const vorschlaege = offeneAnfragen(d, ich).filter((t) => t.status === "gegenvorschlag")
  if (vorschlaege.length) {
    liste.push({
      key: "vorschlag",
      icon: Reply,
      titel: zahlwort(vorschlaege.length, "neuer Zeitvorschlag", "neue Zeitvorschläge"),
      text: `${nameFuer(d, vorschlaege[0].tutorId, ich)} schlägt eine andere Zeit vor. Passt sie dir?`,
      href: "/buchungen",
    })
  }
  const alsSchueler = rueckmeldungOffen(d, ich, "schueler")
  if (alsSchueler.length) {
    liste.push({
      key: "rueckmeldung-schueler",
      icon: CircleHelp,
      titel: zahlwort(alsSchueler.length, "Rückmeldung offen", "Rückmeldungen offen"),
      text: `Hat dein Termin bei ${nameFuer(d, alsSchueler[0].tutorId, ich)} stattgefunden?`,
      href: "/buchungen",
    })
  }
  if (istTutor) {
    const anfragen = anfragenAn(d, ich)
    if (anfragen.length) {
      liste.push({
        key: "anfragen",
        icon: Inbox,
        titel: zahlwort(anfragen.length, "Anfrage an dich", "Anfragen an dich"),
        text: `${anfragen.map((t) => nameFuer(d, t.schuelerId, ich)).slice(0, 2).join(" und ")}${anfragen.length > 2 ? " und weitere" : ""} ${anfragen.length === 1 ? "wartet" : "warten"} auf deine Antwort.`,
        href: "/sessions",
      })
    }
    const alsTutor = rueckmeldungOffen(d, ich, "tutor")
    if (alsTutor.length) {
      liste.push({
        key: "rueckmeldung-tutor",
        icon: GraduationCap,
        titel: zahlwort(alsTutor.length, "Stunde bestätigen", "Stunden bestätigen"),
        text: `Hat dein Termin mit ${nameFuer(d, alsTutor[0].schuelerId, ich)} stattgefunden? Erst dann zählt die Stunde.`,
        href: "/sessions",
      })
    }
  }
  return liste
}

function ZuErledigen({ d, ich, istTutor }: { d: Daten; ich: string; istTutor: boolean }) {
  const aufgaben = aufgabenVon(d, ich, istTutor)
  if (!aufgaben.length) return null
  return (
    <section aria-labelledby="erledigen-titel" className="grid grid-cols-1 gap-3">
      <h2 id="erledigen-titel" className="font-heading text-h3 md:text-[1.25rem] md:leading-7">
        Zu erledigen
      </h2>
      <ul className={cn("grid grid-cols-1 gap-3 lg:grid-cols-2", aufgaben.length === 3 && "xl:grid-cols-3")}>
        {aufgaben.map((a) => (
          <li key={a.key}>
            <Link
              href={a.href}
              data-neigung=""
              className="group flex h-full items-center gap-3 rounded-tile bg-butter/60 p-3.5 ring-1 ring-achtung/30 transition-[translate] outline-none hover:-translate-y-0.5 focus-visible:ring-3 focus-visible:ring-ring/50 active:translate-y-0"
            >
              <span className="flex size-11 shrink-0 items-center justify-center rounded-[12px] bg-card text-[#8a5a00] shadow-[0_2px_0_rgb(34_48_63/0.08)] dark:text-[#f5c45c]">
                <a.icon className="size-5" aria-hidden="true" />
              </span>
              <span className="grid min-w-0 flex-1 grid-cols-1 gap-0.5">
                <span className="font-bold">{a.titel}</span>
                <span className="text-small text-muted-foreground">{a.text}</span>
              </span>
              <ArrowRight className="size-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
            </Link>
          </li>
        ))}
      </ul>
    </section>
  )
}

// ---------------------------------------------------------------------------
// Kennzahl-Kachel (sieht aus wie StatTile, ist aber ein Link und lebt im Browser)
// ---------------------------------------------------------------------------

const kachelFarben = {
  lila: "bg-lila text-marke-tief",
  minze: "bg-minze text-[#11704a]",
  pfirsich: "bg-pfirsich text-cta-tief",
  butter: "bg-butter text-[#7a5a00]",
} as const

function Kachel({ label, wert, hinweis, icon: Icon, farbe, href }: { label: string; wert: number | string; hinweis: string; icon: LucideIcon; farbe: keyof typeof kachelFarben; href: string }) {
  // Schmale Kachel (zwei nebeneinander am kleinen Handy, vier neben dem Menü): Das Symbol rutscht neben die Zahl,
  // damit „ANSTEHENDE TERMINE“ die ganze Breite hat. Ab 8,75rem Innenbreite sitzt es wie gewohnt oben rechts.
  // Schmal bekommt die Beschriftung immer zwei Zeilen Höhe: So stehen die Zahlen einer Reihe auf einer Linie.
  return (
    <Link
      href={href}
      data-neigung=""
      className="@container block rounded-tile bg-card p-4 shadow-[0_5px_0_var(--ds-linie),0_14px_28px_rgb(34_48_63/0.06)] ring-1 ring-linie transition-[translate,box-shadow] outline-none hover:-translate-y-0.5 focus-visible:ring-3 focus-visible:ring-ring/50 active:translate-y-[3px] active:shadow-[0_2px_0_var(--ds-linie)] md:p-5"
    >
      <span className="grid grid-cols-[minmax(0,1fr)_auto] content-start gap-x-2 gap-y-3">
        <span className="col-span-2 min-h-[2lh] text-label text-muted-foreground uppercase @[8.75rem]:col-span-1 @[8.75rem]:min-h-0">{label}</span>
        <span
          className={cn(
            "col-start-2 row-start-2 flex size-9 shrink-0 items-center justify-center self-end rounded-[12px] @[8.75rem]:row-start-1 @[8.75rem]:self-start dark:bg-vertieft dark:text-foreground",
            kachelFarben[farbe]
          )}
        >
          <Icon className="size-[18px]" aria-hidden="true" />
        </span>
        {/* Ändert sich die Zahl (z. B. nach einer Buchung), hüpft sie kurz; beim ersten Zeichnen steht sie still */}
        <AnimatePresence initial={false} mode="popLayout">
          <motion.span
            key={wert}
            initial={{ scale: 0.7, opacity: 0.4 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ type: "spring", stiffness: 420, damping: 18 }}
            className="col-start-1 row-start-2 origin-left font-heading text-[2.5rem] leading-none font-extrabold tracking-tight tabular-nums"
          >
            {wert}
          </motion.span>
        </AnimatePresence>
        <span className="col-span-2 text-small text-muted-foreground">{hinweis}</span>
      </span>
    </Link>
  )
}

// ---------------------------------------------------------------------------
// Zeilen
// ---------------------------------------------------------------------------

function TerminZeile({ t, d, ich, mitRolle }: { t: Termin; d: Daten; ich: string; mitRolle: boolean }) {
  const alsTutor = rolleIn(t, ich) === "tutor"
  const andere = gegenueber(t, ich)
  const klasse = alsTutor ? klasseFuer(d, andere, ich) : undefined
  const tag = naherTag(t.datum, d.heute)
  return (
    <li>
      <Link
        href={alsTutor ? "/sessions" : "/buchungen"}
        className="flex items-center gap-3 rounded-tile p-2 transition-colors outline-none hover:bg-vertieft/60 focus-visible:ring-3 focus-visible:ring-ring/50 sm:gap-4"
      >
        <DatumBlock datum={t.datum} className="self-start" />
        <span className="grid min-w-0 flex-1 grid-cols-1 gap-1">
          <span className="flex flex-wrap items-center gap-1.5">
            <FachTag fach={t.fach} />
            {mitRolle ? (
              <span className={cn("inline-flex h-6 items-center rounded-[8px] px-2.5 text-xs font-bold", alsTutor ? "bg-marke text-primary-foreground" : "bg-vertieft text-muted-foreground")}>
                {alsTutor ? "Du gibst" : "Du nimmst"}
              </span>
            ) : null}
            {t.status !== "bestaetigt" ? <StatusBadge status={t.status} /> : null}
          </span>
          <span className="truncate font-semibold">
            {alsTutor ? "mit" : "bei"} {nameFuer(d, andere, ich)}
            {klasse ? ` (${klasse})` : ""}
          </span>
          <span className="flex flex-wrap items-center gap-x-3 gap-y-0.5 text-small text-muted-foreground">
            <span className="inline-flex items-center gap-1">
              <Clock className="size-3.5" aria-hidden="true" />
              <span>
                {tag ? `${tag}, ` : null}
                <span className="tabular-nums">{zeitspanne(t.von, t.bis)}</span>
              </span>
            </span>
            <span className="inline-flex items-center gap-1">
              {t.ort === "online" ? <Video className="size-3.5" aria-hidden="true" /> : <MapPin className="size-3.5" aria-hidden="true" />}
              {t.ort === "online" ? "Online" : (t.raum ?? "Vor Ort, Raum folgt")}
            </span>
          </span>
        </span>
        <ArrowRight className="size-4 shrink-0 text-muted-foreground max-sm:hidden" aria-hidden="true" />
      </Link>
    </li>
  )
}

const aktivitaetStil: Record<BenachrichtigungArt, { icon: LucideIcon; className: string }> = {
  anfrage: { icon: Inbox, className: "bg-lila text-marke-tief" },
  bestaetigt: { icon: CircleCheck, className: "bg-minze text-gut-text" },
  abgelehnt: { icon: CircleX, className: "bg-rosa text-[#b42339]" },
  storniert: { icon: CircleX, className: "bg-rosa text-[#b42339]" },
  gegenvorschlag: { icon: Reply, className: "bg-butter text-[#7a5a00]" },
  abgeschlossen: { icon: GraduationCap, className: "bg-butter text-[#7a5a00]" },
  nachricht: { icon: MessageCircle, className: "bg-himmel text-[#1f5d99]" },
  kurs: { icon: BookOpen, className: "bg-pfirsich text-cta-tief" },
  neuigkeit: { icon: Inbox, className: "bg-himmel text-[#1f5d99]" },
  bewerbung: { icon: GraduationCap, className: "bg-lila text-marke-tief" },
  klaerung: { icon: CircleHelp, className: "bg-butter text-[#7a5a00]" },
  daten: { icon: ShieldCheck, className: "bg-minze text-gut-text" },
  team: { icon: MessageCircle, className: "bg-himmel text-[#1f5d99]" },
  system: { icon: Bell, className: "bg-himmel text-[#1f5d99]" },
}

function AktivitaetZeile({ b, text, heute }: { b: Benachrichtigung; text: string; heute: string }) {
  const { icon: Icon, className } = aktivitaetStil[b.art]
  return (
    <li>
      <Link
        href={b.href}
        onClick={() => {
          if (!b.gelesen) benachrichtigungGelesen(b.id)
        }}
        className="flex gap-3 rounded-tile p-2 transition-colors outline-none hover:bg-vertieft/60 focus-visible:ring-3 focus-visible:ring-ring/50"
      >
        <span className={cn("flex size-9 shrink-0 items-center justify-center rounded-[12px] dark:bg-vertieft dark:text-foreground", className)}>
          <Icon className="size-4" aria-hidden="true" />
        </span>
        <span className="grid min-w-0 flex-1 grid-cols-1 gap-0.5">
          <span className={cn("leading-snug", !b.gelesen && "font-bold")}>{text}</span>
          <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
            {b.gelesen ? null : (
              <>
                <span className="size-2 rounded-full bg-cta" aria-hidden="true" />
                <span className="font-bold text-foreground">Neu</span>
                <span aria-hidden="true">·</span>
              </>
            )}
            {relativeZeit(b.zeit, heute)}
          </span>
        </span>
      </Link>
    </li>
  )
}
