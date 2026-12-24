"use client"

// Meine Schüler: alle, mit denen ich als Tutorin oder Tutor Termine habe oder hatte.
// Die Zahlen kommen aus den Terminen (nur abgeschlossene zählen), nichts ist fest eingetippt.

import Link from "next/link"
import { CalendarClock, CalendarPlus, GraduationCap, MessageCircle } from "lucide-react"

import { Hinweis, Leer } from "@/components/bausteine"
import { DatumBlock, FachTags, SymbolKachel } from "@/components/ds"
import { useAnsicht } from "@/components/shell/use-ansicht"
import { KartenBild, KartenMarke } from "@/components/tutors/karten-bild"
import { Button } from "@/components/ui/button"
import { elternOkOffen, klasseFuer, meineSchueler, nameFuer, type SchuelerEintrag } from "@/lib/abfragen"
import { hintergrundFarbe } from "@/lib/avatar"
import { relativerTag, stundenText } from "@/lib/dates"
import type { Daten } from "@/lib/modell"
import { useAvatar } from "@/lib/prototype-store"
import { cn } from "@/lib/utils"

export function MeineSchuelerScreen() {
  const { ich, daten: d } = useAnsicht()
  const liste = meineSchueler(d, ich)
  const gesperrt = elternOkOffen(d, ich)
  const mitChat = d.einstellungen.module.chat

  if (!liste.length) {
    return (
      <Leer
        icon={GraduationCap}
        titel="Noch niemand da"
        text="Sobald du eine Anfrage bestätigst, steht die Person hier, mit euren gemeinsamen Stunden und dem nächsten Termin."
      >
        <Button asChild>
          <Link href="/sessions">
            <CalendarClock />
            Zu den Anfragen
          </Link>
        </Button>
      </Leer>
    )
  }

  return (
    // @container: Spalten nach dem Platz neben der Seitenleiste, nicht nach dem Fenster
    <div className="@container grid grid-cols-1 gap-klein">
      {gesperrt ? (
        <Hinweis art="achtung" titel="Wir brauchen noch das Okay deiner Eltern">
          <p>Du kannst dir alles ansehen. Schreiben geht, sobald deine Eltern im Sekretariat zugestimmt haben.</p>
        </Hinweis>
      ) : null}

      {/* Vier Karten stehen zu zweit: Zu dritt bliebe eine allein in ihrer Zeile */}
      <ul className={cn("grid grid-cols-1 gap-klein @xl:grid-cols-2", liste.length !== 4 && "@4xl:grid-cols-3")}>
        {liste.map((s) => (
          <SchuelerKarte key={s.person.id} eintrag={s} d={d} ich={ich} gesperrt={gesperrt} mitChat={mitChat} />
        ))}
      </ul>

      <p className="text-small text-muted-foreground">
        Gezählt werden abgeschlossene Termine dieses Schuljahres. Du siehst von anderen nur, was ihr für eure Termine braucht: Name, Klasse und Fach.
      </p>
    </div>
  )
}

/** Karte einer Person: Band in ihrer Farbe, darin winkt sie, darunter eure gemeinsamen Zahlen und der nächste Termin */
function SchuelerKarte({ eintrag: s, d, ich, gesperrt, mitChat }: { eintrag: SchuelerEintrag; d: Daten; ich: string; gesperrt: boolean; mitChat: boolean }) {
  const id = s.person.id
  const { hintergrund } = useAvatar(id)
  const name = nameFuer(d, id, ich)
  const klasse = klasseFuer(d, id, ich)
  // Online-Punkt nur, wenn die Person ihn eingeschaltet hat UND die Schule ihn erlaubt
  const online = d.privatsphaere[id]?.onlineStatus === true && d.einstellungen.datenschutz.onlineStatusErlaubt
  return (
    <li
      data-neigung=""
      className="@container flex flex-col overflow-hidden rounded-card bg-card shadow-weich ring-1 ring-linie/70 transition-[translate] duration-200 hover:-translate-y-0.5 motion-reduce:transition-none motion-reduce:hover:translate-y-0"
    >
      <div
        data-buehne=""
        className="relative flex min-h-28 items-stretch gap-3 pr-5 pl-3 after:pointer-events-none after:absolute after:inset-x-0 after:bottom-0 after:h-[3px] after:bg-tinte/7"
        style={{ backgroundColor: hintergrundFarbe[hintergrund] }}
      >
        <span aria-hidden="true" className="relative h-28 w-24 shrink-0 self-end">
          <KartenBild tutorId={id} />
        </span>
        <div className="grid min-w-0 flex-1 grid-cols-1 content-center gap-1.5 py-3.5">
          <h2 className="font-heading text-h2 break-words">{name}</h2>
          {klasse || online ? (
            <p className="flex flex-wrap gap-1.5">
              {klasse ? <KartenMarke>Klasse {klasse}</KartenMarke> : null}
              {online ? (
                <KartenMarke>
                  <span className="size-2 rounded-full bg-gut" aria-hidden="true" />
                  online
                </KartenMarke>
              ) : null}
            </p>
          ) : null}
        </div>
      </div>

      <div className="flex flex-1 flex-col gap-4 p-5">
        <FachTags faecher={s.faecher} />

        <dl className="grid grid-cols-2 gap-2 @lg:grid-cols-[1fr_1fr_2fr]">
          <div className="rounded-tile bg-vertieft px-3 py-2.5">
            <dt className="text-label text-muted-foreground uppercase">Termine</dt>
            <dd className="font-heading text-h2 tabular-nums">{s.termine}</dd>
          </div>
          <div className="rounded-tile bg-vertieft px-3 py-2.5">
            <dt className="text-label text-muted-foreground uppercase">Stunden</dt>
            <dd className="font-heading text-h2 tabular-nums">{stundenText(s.minuten)}</dd>
          </div>
          {/* Gleich hoch, ob mit oder ohne Termin: So stehen die Knöpfe nebeneinander liegender Karten auf einer Linie */}
          <div className="col-span-2 grid min-h-[4.75rem] grid-cols-[3.5rem_minmax(0,1fr)] items-center gap-x-3 rounded-tile bg-vertieft px-3 py-2 @lg:col-span-1">
            <dt className="col-start-2 self-end text-label text-muted-foreground uppercase">Nächster Termin</dt>
            <dd className="contents">
              <span className="col-start-1 row-span-2 row-start-1 flex justify-center">{s.naechster ? <DatumBlock datum={s.naechster.datum} /> : <SymbolKachel icon={CalendarPlus} ton="karte" />}</span>
              <span className={cn("col-start-2 self-start text-small tabular-nums", s.naechster ? "font-bold" : "text-muted-foreground")}>
                {s.naechster ? `${relativerTag(s.naechster.datum, d.heute)}, ${s.naechster.von}` : "noch keiner"}
              </span>
            </dd>
          </div>
        </dl>

        <div className="mt-auto flex flex-wrap gap-2">
          {!mitChat ? null : gesperrt ? (
            <Button variant="outline" className="flex-1" disabled>
              <MessageCircle />
              Nachricht
            </Button>
          ) : (
            <Button asChild variant="outline" className="flex-1">
              <Link href={`/nachrichten?mit=${encodeURIComponent(id)}`} aria-label={`Nachricht an ${name}`}>
                <MessageCircle />
                Nachricht
              </Link>
            </Button>
          )}
          <Button asChild variant="secondary" className="flex-1">
            <Link href="/sessions" aria-label={`Termine mit ${name}`}>
              <CalendarClock />
              Termine
            </Link>
          </Button>
        </div>
      </div>
    </li>
  )
}
