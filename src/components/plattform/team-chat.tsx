"use client"

// Team-Chat: ein gemeinsamer Raum für den Plattform-Admin, die SV und wen er sonst dazunimmt.
// Standard: aus (die SV schreibt sich über Teams). Der Plattform-Admin schaltet ihn unter Plattform → Nachrichten ein,
// wählt die Mitglieder und kann Nachrichten löschen. Mitglieder finden ihn dann im Menü unter „Team-Chat“.
//
// Die privaten Chats zwischen Schülerinnen und Schülern sind etwas anderes (Menüpunkt „Nachrichten“, Standard aus).

import { useEffect, useRef, useState } from "react"
import { AnimatePresence, motion } from "motion/react"
import { MessagesSquare, Send, Settings2, Trash2, UserPlus, Users, X } from "lucide-react"
import { toast } from "sonner"

import { Feld, Hinweis, Leer, SchalterZeile } from "@/components/bausteine"
import { Abflug } from "@/components/bewegung/abflug"
import { wenigerBewegung } from "@/components/bewegung/feder"
import { Panel, SymbolKachel } from "@/components/ds"
import { PersonAvatar } from "@/components/person-avatar"
import { useAnsicht } from "@/components/shell/use-ansicht"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Textarea } from "@/components/ui/textarea"
import { personVon, vollerName } from "@/lib/abfragen"
import { plattformSpeichern, teamNachrichtLoeschen, teamNachrichtSenden } from "@/lib/aktionen"
import { chatZeit } from "@/lib/dates"
import type { Daten } from "@/lib/modell"
import { useDaten } from "@/lib/prototype-store"
import { deutsch } from "@/lib/suche"
import { istTeamMitglied, teamMitglieder } from "@/lib/tutor-anmeldung"
import { cn } from "@/lib/utils"

/** Plattform → Nachrichten: Einstellungen und der Chat selbst */
export function TeamChatVerwaltung() {
  const d = useDaten()
  const chat = d.plattform.teamChat
  const [name, setName] = useState(chat.name)
  const [dazu, setDazu] = useState<string>("")
  const mitglieder = teamMitglieder(d)
  const kandidaten = d.personen.filter((p) => p.status !== "deaktiviert" && !mitglieder.some((m) => m.id === p.id)).sort((a, b) => deutsch.compare(a.nachname, b.nachname))
  const speichern = (teil: Partial<typeof chat>) => plattformSpeichern({ teamChat: { ...chat, ...teil } })

  return (
    <div className="grid grid-cols-1 gap-gross xl:grid-cols-[22rem_minmax(0,1fr)]">
      <div className="grid grid-cols-1 content-start gap-gross">
        <Panel icon={Settings2} ton="lila" title="Einstellungen" description="Standard: aus. Wenn aus, sieht niemand außer dir den Chat.">
          <div className="grid grid-cols-1 gap-4">
            <SchalterZeile
              titel="Team-Chat eingeschaltet"
              text={chat.an ? "Mitglieder sehen „Team-Chat“ im Menü." : "Niemand außer dir sieht ihn."}
              an={chat.an}
              onChange={(an) => {
                speichern({ an })
                toast.success(an ? "Team-Chat ist an" : "Team-Chat ist aus")
              }}
            />
            <form
              className="flex items-end gap-2"
              onSubmit={(e) => {
                e.preventDefault()
                if (!name.trim()) return
                speichern({ name: name.trim() })
                toast.success("Name gespeichert")
              }}
            >
              <Feld label="Name des Chats" className="flex-1">
                {(id) => <Input id={id} value={name} maxLength={40} onChange={(e) => setName(e.target.value)} />}
              </Feld>
              <Button type="submit" variant="outline" disabled={!name.trim() || name.trim() === chat.name}>
                Speichern
              </Button>
            </form>
            <SchalterZeile titel="Die ganze SV" text="Alle mit der Rolle SV sind automatisch dabei." an={chat.ganzeSv} onChange={(ganzeSv) => speichern({ ganzeSv })} />
            <SchalterZeile titel="Alle Schuladmins" text="Die Verwaltung ist automatisch dabei." an={chat.alleSchuladmins} onChange={(alleSchuladmins) => speichern({ alleSchuladmins })} />
          </div>
        </Panel>

        <Panel icon={Users} ton="minze" title={`Mitglieder (${mitglieder.length})`}>
          <div className="grid grid-cols-1 gap-3">
            <ul className="grid grid-cols-1 gap-1.5">
              {mitglieder.map((m) => {
                const einzeln = chat.mitglieder.includes(m.id)
                const warum = m.rollen.includes("plattform") ? "Plattform-Admin" : einzeln ? "einzeln dazugenommen" : m.rollen.includes("sv") ? "über „ganze SV“" : "über „alle Schuladmins“"
                return (
                  <li key={m.id} className="flex items-center gap-2.5 rounded-tile bg-vertieft/60 p-2">
                    <PersonAvatar id={m.id} size="sm" />
                    <div className="grid min-w-0 flex-1 grid-cols-1 leading-tight">
                      <span className="text-small font-bold text-pretty">{vollerName(m)}</span>
                      <span className="text-xs text-muted-foreground">{warum}</span>
                    </div>
                    {einzeln ? (
                      <Button size="icon-sm" variant="ghost" aria-label={`${vollerName(m)} entfernen`} onClick={() => speichern({ mitglieder: chat.mitglieder.filter((x) => x !== m.id) })}>
                        <X />
                      </Button>
                    ) : null}
                  </li>
                )
              })}
            </ul>
            <div className="flex items-end gap-2">
              <Feld label="Person dazunehmen" className="flex-1">
                {(id) => (
                  <Select value={dazu} onValueChange={setDazu}>
                    <SelectTrigger id={id} className="w-full">
                      <SelectValue placeholder="Person wählen" />
                    </SelectTrigger>
                    <SelectContent>
                      {kandidaten.map((p) => (
                        <SelectItem key={p.id} value={p.id}>
                          {vollerName(p)}
                          {p.klasse ? ` · ${p.klasse}` : ""}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}
              </Feld>
              <Button
                variant="outline"
                size="icon"
                aria-label="Dazunehmen"
                disabled={!dazu}
                onClick={() => {
                  speichern({ mitglieder: [...chat.mitglieder, dazu] })
                  setDazu("")
                }}
              >
                <UserPlus />
              </Button>
            </div>
          </div>
        </Panel>
      </div>

      <ChatFenster d={d} ich={mitglieder.find((m) => m.rollen.includes("plattform"))?.id ?? ""} darfLoeschen />
    </div>
  )
}

/** /team-chat: der Chat für Mitglieder (SV, Verwaltung …) */
export function TeamChatSeite() {
  const { ich, daten: d } = useAnsicht()
  if (!d.plattform.teamChat.an) {
    return <Leer icon={MessagesSquare} titel="Der Team-Chat ist gerade aus" text="Ihr schreibt euch über Teams. Der Plattform-Admin kann den Chat hier einschalten." />
  }
  if (!istTeamMitglied(d, ich)) {
    return <Leer icon={MessagesSquare} titel="Du bist nicht im Team-Chat" text="Der Plattform-Admin legt fest, wer dabei ist." />
  }
  return <ChatFenster d={d} ich={ich} />
}

function ChatFenster({ d, ich, darfLoeschen = false }: { d: Daten; ich: string; darfLoeschen?: boolean }) {
  const chat = d.plattform.teamChat
  const [text, setText] = useState("")
  const [gesendet, setGesendet] = useState(0)
  const unten = useRef<HTMLDivElement>(null)
  const liste = [...d.teamNachrichten].sort((a, b) => a.zeit.localeCompare(b.zeit))
  const anzahl = liste.length
  // Beim Öffnen steht der Chat gleich unten; kommt später eine Nachricht dazu, rollt er weich nach
  const offen = useRef(false)
  useEffect(() => {
    unten.current?.scrollIntoView({ block: "nearest", behavior: offen.current && !wenigerBewegung() ? "smooth" : "instant" })
    offen.current = true
  }, [anzahl])

  function senden() {
    if (!text.trim()) return
    teamNachrichtSenden(ich, text)
    setGesendet((n) => n + 1)
    setText("")
  }

  return (
    <section aria-label={`Team-Chat ${chat.name}`} className="flex min-h-[32rem] flex-col overflow-hidden rounded-card bg-card shadow-weich ring-1 ring-linie/70">
      <header className="flex items-center gap-3 border-b border-linie/80 px-5 py-3.5">
        <SymbolKachel icon={MessagesSquare} ton="lila" />
        <div className="grid grid-cols-1 leading-tight">
          <h2 className="font-heading text-h3">{chat.name}</h2>
          <p className="text-xs text-muted-foreground">{teamMitglieder(d).length} Mitglieder</p>
        </div>
      </header>
      {!chat.an && darfLoeschen ? (
        <Hinweis art="achtung" className="m-4 mb-0">
          <p>Der Chat ist aus: Nur du siehst ihn. Mit dem Schalter „Team-Chat eingeschaltet“ machst du ihn an, damit die Mitglieder mitlesen und schreiben können.</p>
        </Hinweis>
      ) : null}
      <div data-ohne-welle="" className="flex-1 overflow-x-hidden overflow-y-auto px-4 py-4 md:px-5" aria-live="polite">
        {liste.length ? (
          <ul className="grid grid-cols-1 gap-2.5">
            <AnimatePresence initial={false}>
              {liste.map((n) => {
                const eigene = n.von === ich
                return (
                  <motion.li
                    key={n.id}
                    layout="position"
                    initial={{ opacity: 0, y: 20, scale: 0.84 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.7, transition: { duration: 0.16 } }}
                    transition={{ type: "spring", stiffness: 440, damping: 25, mass: 0.75, opacity: { duration: 0.15 } }}
                    style={{ originX: eigene ? 1 : 0, originY: 1 }}
                    className={cn("group flex max-w-[85%] gap-2.5", eigene ? "flex-row-reverse justify-self-end" : "justify-self-start")}
                  >
                    <PersonAvatar id={n.von} size="sm" />
                    <div className={cn("grid grid-cols-1 gap-0.5 rounded-tile px-3.5 py-2.5", eigene ? "bg-marke-hell" : "bg-vertieft")}>
                      <p className="text-xs font-bold text-muted-foreground">
                        {eigene ? "Du" : vollerName(personVon(d, n.von))} · {chatZeit(n.zeit, d.heute)}
                      </p>
                      <p className="break-words whitespace-pre-line">{n.text}</p>
                    </div>
                    {darfLoeschen ? (
                      <Button size="icon-sm" variant="ghost" className="self-center opacity-0 group-hover:opacity-100 focus-visible:opacity-100" aria-label="Nachricht löschen" onClick={() => teamNachrichtLoeschen(n.id)}>
                        <Trash2 />
                      </Button>
                    ) : null}
                  </motion.li>
                )
              })}
            </AnimatePresence>
          </ul>
        ) : (
          <Leer icon={MessagesSquare} titel="Noch ist es ruhig hier" text="Schreib die erste Nachricht: Alle im Team können sie lesen." farbe="lila" className="h-full justify-center bg-transparent ring-0" />
        )}
        <div ref={unten} />
      </div>
      <form
        className="flex items-end gap-2 border-t border-linie/80 p-3"
        onSubmit={(e) => {
          e.preventDefault()
          senden()
        }}
      >
        <Textarea
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey) {
              e.preventDefault()
              senden()
            }
          }}
          rows={1}
          maxLength={1000}
          placeholder="Nachricht an das Team"
          aria-label="Nachricht an das Team"
          className="max-h-40 min-h-11 flex-1 resize-none"
        />
        <Button type="submit" size="icon-lg" disabled={!text.trim()} aria-label="Senden">
          <Abflug icon={Send} nr={gesendet} />
        </Button>
      </form>
    </section>
  )
}
