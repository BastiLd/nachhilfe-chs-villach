// Kleine Bausteine aus dem Design-System: Fach-Tag, Status-Badge, Panel (Karte mit Titel), Datums-Block

import { Ban, CircleCheck, CircleHelp, CircleX, Clock, GraduationCap, Hourglass, ListOrdered, Reply } from "lucide-react"

import { fachFarbKlasse, fachFarbe } from "@/lib/data-design"
import { datumTeile, type ISODatum } from "@/lib/dates"
import { cn } from "@/lib/utils"

/** Fach-Tag in der Pastellfarbe des Fachs */
export function FachTag({ fach, className }: { fach: string; className?: string }) {
  return (
    <span
      className={cn(
        // Unter der Maus springt das Schild kurz vor (auch dort, wo man es nicht anklicken kann)
        "inline-flex h-6 items-center rounded-[8px] px-2.5 text-xs font-bold whitespace-nowrap text-tinte transition-[scale,rotate] duration-300 ease-feder motion-safe:hover:scale-108 motion-safe:hover:-rotate-2 dark:text-foreground",
        fachFarbKlasse[fachFarbe(fach)],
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
  eingeladen: { label: "Eingeladen", className: "bg-himmel text-[#1f5d99] dark:text-foreground", icon: Clock },
  pausiert: { label: "Pausiert", className: ruhig, icon: Clock },
  abgelehnt: { label: "Abgelehnt", className: schlecht, icon: CircleX },
  storniert: { label: "Abgesagt", className: schlecht, icon: Ban },
  ausgefallen: { label: "Nicht stattgefunden", className: ruhig, icon: Ban },
  deaktiviert: { label: "Deaktiviert", className: ruhig, icon: Ban },
  abgeschlossen: { label: "Abgeschlossen", className: "bg-lila text-marke-tief", icon: GraduationCap },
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

/** Karte mit Überschrift (H2) und optionaler Aktion rechts */
export function Panel({
  title,
  description,
  action,
  children,
  className,
  contentClassName,
}: {
  title?: React.ReactNode
  description?: React.ReactNode
  action?: React.ReactNode
  children: React.ReactNode
  className?: string
  contentClassName?: string
}) {
  return (
    <section className={cn("grid grid-cols-1 content-start gap-4 rounded-card bg-card p-5 shadow-weich ring-1 ring-linie/70 md:p-6", className)}>
      {title ? (
        // Die Aktion bleibt rechts neben dem Titel, solange dem Titel 11rem bleiben; erst darunter bricht sie um
        <div className="flex flex-wrap items-start justify-between gap-x-3 gap-y-2">
          <div className="grid min-w-[min(11rem,100%)] flex-1 grid-cols-1 gap-0.5">
            <h2 className="font-heading text-h3 md:text-[1.25rem] md:leading-7">{title}</h2>
            {description ? <p className="text-small text-muted-foreground">{description}</p> : null}
          </div>
          {action ? <div className="ml-auto shrink-0">{action}</div> : null}
        </div>
      ) : null}
      <div className={contentClassName}>{children}</div>
    </section>
  )
}

/** Datums-Block (Wochentag, Tag, Monat) für einen Kalendertag */
export function DatumBlock({ datum, className }: { datum: ISODatum; className?: string }) {
  const { wochentag, tag, monat } = datumTeile(datum)
  return (
    <div className={cn("flex w-14 shrink-0 flex-col items-center rounded-tile bg-vertieft py-1.5 leading-tight", className)}>
      <span className="text-label text-muted-foreground uppercase">{wochentag}</span>
      <span className="font-heading text-[1.375rem] font-extrabold">{tag}</span>
      <span className="text-[0.7rem] font-semibold text-muted-foreground">{monat}</span>
    </div>
  )
}
