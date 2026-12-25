// Kleine Bausteine aus dem Design-System: Symbol-Kachel, Fach-Tag, Status-Badge, Panel (Karte mit Titel), Datums-Block

import Link from "next/link"
import { ArrowRight, Ban, CircleCheck, CircleHelp, CircleX, Clock, GraduationCap, Hourglass, ListOrdered, Reply, type LucideIcon } from "lucide-react"

import { fachFarbe } from "@/lib/data-design"
import { datumTeile, type ISODatum } from "@/lib/dates"
import { cn } from "@/lib/utils"

/** Pastellton mit der Schrift im selben Farbton. Gilt hell und dunkel: Am Einsatzort braucht es kein `dark:`. */
export const pastell = {
  minze: "bg-minze text-auf-minze",
  pfirsich: "bg-pfirsich text-auf-pfirsich",
  lila: "bg-lila text-auf-lila",
  himmel: "bg-himmel text-auf-himmel",
  butter: "bg-butter text-auf-butter",
  rosa: "bg-rosa text-auf-rosa",
} as const
export type Pastell = keyof typeof pastell

const kachelTon = {
  ...pastell,
  marke: "bg-marke text-primary-foreground",
  /** Nur für das, was gerade dran oder wichtig ist */
  cta: "bg-cta text-auf-cta",
  /** Weiße Kachel auf farbigem Grund */
  karte: "bg-card text-marke dark:text-marke-tief",
  ruhig: "bg-vertieft text-muted-foreground",
} as const
export type KachelTon = keyof typeof kachelTon

const kachelMass = {
  klein: "size-9 rounded-[11px] [&>svg]:size-[18px]",
  mittel: "size-11 rounded-[13px] [&>svg]:size-[21px]",
  gross: "size-14 rounded-[16px] [&>svg]:size-7",
} as const

/**
 * Symbol auf einer kleinen Kachel im Knete-Stil der Figuren (Licht von links oben, unten eine Kante). Reiner Schmuck:
 * Was es bedeutet, steht immer daneben.
 */
export function SymbolKachel({ icon: Icon, ton = "lila", mass = "mittel", className }: { icon: LucideIcon; ton?: KachelTon; mass?: keyof typeof kachelMass; className?: string }) {
  return (
    <span aria-hidden="true" className={cn("knete springt-auf flex shrink-0 items-center justify-center", kachelMass[mass], kachelTon[ton], className)}>
      <Icon />
    </span>
  )
}

/** Fach-Tag in der Pastellfarbe des Fachs */
export function FachTag({ fach, className }: { fach: string; className?: string }) {
  return (
    <span
      className={cn(
        // Unter der Maus springt das Schild kurz vor (auch dort, wo man es nicht anklicken kann)
        "inline-flex h-6 items-center rounded-[8px] px-2.5 text-xs font-bold whitespace-nowrap transition-[scale,rotate] duration-300 ease-feder motion-safe:hover:scale-108 motion-safe:hover:-rotate-2",
        pastell[fachFarbe(fach)],
        className
      )}
    >
      {fach}
    </span>
  )
}

export function FachTags({ faecher, className }: { faecher: string[]; className?: string }) {
  return (
    <ul className={cn("flex flex-wrap gap-1.5", className)} aria-label="Fächer">
      {faecher.map((f) => (
        <li key={f}>
          <FachTag fach={f} />
        </li>
      ))}
    </ul>
  )
}

export type StatusArt =
  | "angefragt"
  | "gegenvorschlag"
  | "bestaetigt"
  | "abgelehnt"
  | "storniert"
  | "abgeschlossen"
  | "ausgefallen"
  | "rueckmeldung"
  | "offen"
  | "rueckfrage"
  | "erledigt"
  | "aktiv"
  | "eingeladen"
  | "deaktiviert"
  | "angemeldet"
  | "warteliste"
  | "pausiert"

// Farben: gut (grün), Achtung (gelb), schlecht (rot), neutral (lila/himmel). Text immer dunkel genug für den Grund.
const gut = "bg-gut/12 text-gut-text"
const achtung = "bg-achtung/15 text-achtung-text"
const schlecht = "bg-schlecht/12 text-schlecht-text"
const ruhig = "bg-vertieft text-muted-foreground"

const statusStil: Record<StatusArt, { label: string; className: string; icon: typeof CircleCheck }> = {
  bestaetigt: { label: "Bestätigt", className: gut, icon: CircleCheck },
  aktiv: { label: "Aktiv", className: gut, icon: CircleCheck },
  angemeldet: { label: "Angemeldet", className: gut, icon: CircleCheck },
  erledigt: { label: "Erledigt", className: gut, icon: CircleCheck },
  angefragt: { label: "Anfrage offen", className: achtung, icon: Hourglass },
  offen: { label: "Offen", className: achtung, icon: Hourglass },
  gegenvorschlag: { label: "Neue Zeit vorgeschlagen", className: achtung, icon: Reply },
  rueckfrage: { label: "Rückfrage", className: achtung, icon: CircleHelp },
  rueckmeldung: { label: "Hat es stattgefunden?", className: achtung, icon: CircleHelp },
  warteliste: { label: "Warteliste", className: achtung, icon: ListOrdered },
  eingeladen: { label: "Eingeladen", className: pastell.himmel, icon: Clock },
  pausiert: { label: "Pausiert", className: ruhig, icon: Clock },
  abgelehnt: { label: "Abgelehnt", className: schlecht, icon: CircleX },
  storniert: { label: "Abgesagt", className: schlecht, icon: Ban },
  ausgefallen: { label: "Nicht stattgefunden", className: ruhig, icon: Ban },
  deaktiviert: { label: "Deaktiviert", className: ruhig, icon: Ban },
  abgeschlossen: { label: "Abgeschlossen", className: pastell.lila, icon: GraduationCap },
}

/** Status-Badge (gut, Achtung, schlecht); immer mit Symbol und Text, nie nur über Farbe */
export function StatusBadge({ status, label, className }: { status: StatusArt; label?: string; className?: string }) {
  const s = statusStil[status]
  return (
    <span className={cn("inline-flex h-6 shrink-0 items-center gap-1 rounded-[8px] px-2.5 text-xs font-bold whitespace-nowrap transition-[scale,rotate] duration-300 ease-feder motion-safe:hover:scale-108 motion-safe:hover:rotate-2", s.className, className)}>
      <s.icon className="size-3.5 shrink-0" aria-hidden="true" />
      <span className="min-w-0">{label ?? s.label}</span>
    </span>
  )
}

/**
 * Kurze Angaben hintereinander mit „·“ dazwischen (jedes Kind ist eine Angabe). Bricht die Zeile um, steht am Rand
 * kein einsamer Punkt: Jeder Punkt liegt links vor seiner Angabe, am Zeilenanfang also außerhalb, und wird dort abgeschnitten.
 */
export function MitPunkten({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <span className={cn("block overflow-x-clip", className)}>
      <span className="-ml-3.5 flex flex-wrap gap-y-0.5 [&>*]:relative [&>*]:pl-3.5 [&>*]:before:absolute [&>*]:before:left-[0.3rem] [&>*]:before:font-normal [&>*]:before:text-muted-foreground [&>*]:before:content-['·'_/_'']">{children}</span>
    </span>
  )
}

/** Schul-Adresse, die bei Platzmangel nach dem @ umbricht statt mitten im Wort („edu.chs.exa / mple“). */
export function MailAdresse({ adresse, className }: { adresse: string; className?: string }) {
  const [name, ...rest] = adresse.split("@")
  return (
    <span className={cn("min-w-0 [overflow-wrap:anywhere]", className)}>
      {name}
      {rest.length ? (
        <>
          @<wbr />
          {rest.join("@")}
        </>
      ) : null}
    </span>
  )
}

/** „Alle ansehen“ neben einer Überschrift: führt zur ganzen Liste. Sieht überall gleich aus und sitzt auf der Höhe des Titels. */
export function WeiterLink({ href, children, className }: { href: string; children: React.ReactNode; className?: string }) {
  return (
    <Link
      href={href}
      className={cn(
        "-my-1.5 -mr-2 inline-flex min-h-10 items-center gap-1.5 rounded-[10px] px-2 text-small font-bold whitespace-nowrap text-marke underline-offset-4 outline-none hover:underline focus-visible:ring-3 focus-visible:ring-ring/50 dark:text-marke-tief",
        className
      )}
    >
      {children}
      <ArrowRight className="size-4" aria-hidden="true" />
    </Link>
  )
}

/** Karte mit Überschrift (H2) und optionaler Aktion rechts */
export function Panel({
  title,
  description,
  icon,
  ton,
  action,
  children,
  className,
  contentClassName,
}: {
  title?: React.ReactNode
  description?: React.ReactNode
  /** Farbiges Symbol vor dem Titel: für Seiten mit vielen Karten (Einstellungen, Profil), damit man sie beim Überfliegen findet */
  icon?: LucideIcon
  ton?: KachelTon
  action?: React.ReactNode
  children: React.ReactNode
  className?: string
  contentClassName?: string
}) {
  return (
    <section className={cn("grid grid-cols-1 content-start gap-4 rounded-card bg-card p-5 shadow-weich ring-1 ring-linie/70 md:p-6", className)}>
      {title ? (
        // Die Aktion bleibt rechts neben dem Titel, solange dem Text 11 bis 12rem bleiben; erst darunter bricht sie um
        <div className="flex flex-wrap items-start justify-between gap-x-3 gap-y-2">
          <div className={cn("flex flex-1 gap-3.5", icon && description ? "min-w-[min(15.5rem,100%)]" : "min-w-[min(11rem,100%)]", !description && "items-center")}>
            {icon ? <SymbolKachel icon={icon} ton={ton} /> : null}
            <div className="grid min-w-0 flex-1 grid-cols-1 gap-0.5">
              <h2 className="font-heading text-h3 md:text-[1.25rem] md:leading-7">{title}</h2>
              {description ? <p className="text-small text-muted-foreground">{description}</p> : null}
            </div>
          </div>
          {action ? <div className="ml-auto shrink-0">{action}</div> : null}
        </div>
      ) : null}
      <div className={contentClassName}>{children}</div>
    </section>
  )
}

/** Datums-Block für einen Kalendertag: ein Kalenderblatt mit farbigem Kopf (Wochentag), darunter Tag und Monat */
export function DatumBlock({ datum, className }: { datum: ISODatum; className?: string }) {
  const { wochentag, tag, monat } = datumTeile(datum)
  return (
    <div className={cn("flex w-14 shrink-0 flex-col items-center overflow-hidden rounded-[13px] bg-card pb-1.5 leading-tight shadow-klein ring-1 ring-linie", className)}>
      <span className="mb-1 w-full bg-marke py-0.5 text-center text-[0.7rem] font-bold tracking-[0.08em] text-primary-foreground uppercase">{wochentag}</span>
      <span className="font-heading text-[1.375rem] leading-6 font-extrabold tabular-nums">{tag}</span>
      <span className="text-[0.7rem] font-semibold text-muted-foreground">{monat}</span>
    </div>
  )
}
