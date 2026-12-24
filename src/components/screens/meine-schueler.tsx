"use client"

// Meine Schüler: alle, mit denen ich als Tutorin oder Tutor Termine habe oder hatte.
// Die Zahlen kommen aus den Terminen (nur abgeschlossene zählen), nichts ist fest eingetippt.

import Link from "next/link"
import { CalendarClock, GraduationCap, MessageCircle } from "lucide-react"

import { Hinweis, Leer } from "@/components/bausteine"
import { FachTags } from "@/components/ds"
import { PersonAvatar } from "@/components/person-avatar"
import { useAnsicht } from "@/components/shell/use-ansicht"
import { Button } from "@/components/ui/button"
import { elternOkOffen, klasseFuer, meineSchueler, nameFuer } from "@/lib/abfragen"
import { relativerTag, stundenText } from "@/lib/dates"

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

      <ul className="grid grid-cols-1 gap-klein @xl:grid-cols-2 @4xl:grid-cols-3">
        {liste.map((s) => {
          const id = s.person.id
          const name = nameFuer(d, id, ich)
          const klasse = klasseFuer(d, id, ich)
          // Online-Punkt nur, wenn die Person ihn eingeschaltet hat UND die Schule ihn erlaubt
          const online = d.privatsphaere[id]?.onlineStatus === true && d.einstellungen.datenschutz.onlineStatusErlaubt
          return (
            <li key={id} data-neigung="" className="grid grid-cols-1 content-start gap-4 rounded-card bg-card p-5 shadow-weich ring-1 ring-linie/70 transition-[translate] duration-200 hover:-translate-y-0.5 motion-reduce:transition-none motion-reduce:hover:translate-y-0">
              <div className="flex items-center gap-4">
                <PersonAvatar id={id} size="xl" online={online} />
                <div className="grid min-w-0 flex-1 grid-cols-1 gap-1.5">
                  <h2 className="font-heading text-h3 break-words">{name}</h2>
                  {klasse ? <p className="text-small text-muted-foreground">Klasse {klasse}</p> : null}
                  <FachTags faecher={s.faecher} />
                </div>
              </div>

              <dl className="grid grid-cols-2 gap-2">
                <div className="rounded-tile bg-vertieft px-3 py-2.5">
                  <dt className="text-label text-muted-foreground uppercase">Termine</dt>
                  <dd className="font-heading text-h2 tabular-nums">{s.termine}</dd>
                </div>
                <div className="rounded-tile bg-vertieft px-3 py-2.5">
                  <dt className="text-label text-muted-foreground uppercase">Stunden</dt>
                  <dd className="font-heading text-h2 tabular-nums">{stundenText(s.minuten)}</dd>
                </div>
                {/* Immer untereinander: Sonst bricht die Zeile bei „Mittwoch, 15:00“ um, bei „noch keiner“ nicht, und die Karten werden ungleich hoch */}
                <div className="col-span-2 grid grid-cols-1 gap-0.5 rounded-tile bg-vertieft px-3 py-2.5">
                  <dt className="text-label text-muted-foreground uppercase">Nächster Termin</dt>
                  <dd className={s.naechster ? "text-small font-bold tabular-nums" : "text-small text-muted-foreground"}>{s.naechster ? `${relativerTag(s.naechster.datum, d.heute)}, ${s.naechster.von}` : "noch keiner"}</dd>
                </div>
              </dl>

              <div className="flex flex-wrap gap-2">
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
            </li>
          )
        })}
      </ul>

      <p className="text-small text-muted-foreground">
        Gezählt werden abgeschlossene Termine dieses Schuljahres. Du siehst von anderen nur, was ihr für eure Termine braucht: Name, Klasse und Fach.
      </p>
    </div>
  )
}
