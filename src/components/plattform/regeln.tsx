"use client"

// Plattform → Regeln & Benachrichtigungen: alles, was nur der Plattform-Admin einstellt und was nicht ein Menüpunkt ist.
//
//  1. Wer gibt Tutor-Anmeldungen frei (SV, Schuladmins; der Plattform-Admin immer)?
//  2. Wer bekommt wann Bescheid (sobald die Blätter erstellt sind / sobald sie unterschrieben gesendet sind)?
//  3. Ab welcher Klasse darf man Tutor werden? Wer unterschreibt das Blatt (Lehrperson im Fach oder Klassenvorstand),
//     und darf die Lehrperson gleich in der App unterschreiben?
//  4. Kontakt bei Problemen (steht ganz oben auf der Hilfe-Seite) und Endung der Schul-Adressen.
//  5. Hilfe-Bot ein/aus, auf Wunsch auch als Griff am Rand jeder Seite.
//  6. Beispieldaten und Beispiel-Schulen ein/aus.
//
// Jede Karte speichert für sich, sofort beim Umschalten (Schalter) oder mit „Speichern“ (Textfelder).

import { useState } from "react"
import { BellRing, Bot, Building2, Database, FileSignature, GraduationCap, Mail, ShieldCheck } from "lucide-react"
import { toast } from "sonner"

import { Feld, Hinweis, radioPfeile, Rueckfrage, SchalterZeile } from "@/components/bausteine"
import { Panel } from "@/components/ds"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { beispieldatenSetzen, plattformSpeichern } from "@/lib/aktionen"
import { plattformStandard } from "@/lib/beispiel"
import { ECHT } from "@/lib/fassung"
import { werbungAn } from "@/lib/funktionen"
import type { MeldeEmpfaenger } from "@/lib/modell"
import { useDaten } from "@/lib/prototype-store"
import { empfaengerName } from "@/lib/tutor-anmeldung"
import { cn } from "@/lib/utils"

const empfaenger: MeldeEmpfaenger[] = ["plattform", "sv", "schuladmin"]

export function RegelnScreen() {
  const d = useDaten()
  const p = d.plattform

  return (
    <div className="grid grid-cols-1 gap-gross">
      <div className="grid grid-cols-1 gap-gross xl:grid-cols-2">
        <Panel title="Wer gibt Tutoren frei?" description="Freigeben, Rückfragen, Ablehnen und Pausieren. Du selbst darfst es immer." action={<Symbol icon={ShieldCheck} />}>
          <div className="grid grid-cols-1 gap-4">
            <SchalterZeile
              titel="Schülervertretung"
              text="Alle mit der Rolle SV. Standard: ja"
              an={p.freigabeDurch.sv}
              onChange={(sv) => plattformSpeichern({ freigabeDurch: { ...p.freigabeDurch, sv } })}
            />
            <SchalterZeile
              titel="Schuladmins"
              text="Die Verwaltung der Schule. Standard: ja"
              an={p.freigabeDurch.schuladmin}
              onChange={(schuladmin) => plattformSpeichern({ freigabeDurch: { ...p.freigabeDurch, schuladmin } })}
            />
            {!p.freigabeDurch.sv && !p.freigabeDurch.schuladmin ? (
              <Hinweis art="achtung">
                <p>Jetzt gibst nur noch du frei. Alle anderen können Anmeldungen nur mitlesen.</p>
              </Hinweis>
            ) : null}
          </div>
        </Panel>

        <Panel title="Wer bekommt wann Bescheid?" description="Benachrichtigung bei der Glocke (und als Zähler im Menü)." action={<Symbol icon={BellRing} />}>
          <div className="grid grid-cols-1 gap-5">
            <MeldeWahl
              titel="Stufe 1: Blatt erstellt"
              text="Jemand hat die Angaben gespeichert und das Blatt für die Lehrperson bekommen. Noch nichts zu tun. Standard: nur du."
              wert={p.melden.blatt}
              onChange={(blatt) => plattformSpeichern({ melden: { ...p.melden, blatt } })}
            />
            <MeldeWahl
              titel="Stufe 2: Unterschrieben gesendet"
              text="Die unterschriebenen Blätter sind hochgeladen. Jetzt wird freigegeben. Standard: alle."
              wert={p.melden.eingereicht}
              onChange={(eingereicht) => plattformSpeichern({ melden: { ...p.melden, eingereicht } })}
            />
          </div>
        </Panel>

        <Panel title="Ab welcher Klasse?" description="Wer jünger ist, kann sich nicht als Tutorin oder Tutor anmelden." action={<Symbol icon={GraduationCap} />}>
          <div role="radiogroup" aria-label="Tutor werden ab Klasse" onKeyDown={radioPfeile} className="flex flex-wrap gap-2">
            {[1, 2, 3, 4, 5].map((stufe) => {
              const an = p.tutorAbStufe === stufe
              return (
                <button
                  key={stufe}
                  type="button"
                  role="radio"
                  aria-checked={an}
                  tabIndex={an ? 0 : -1}
                  onClick={() => plattformSpeichern({ tutorAbStufe: stufe })}
                  className={cn(
                    "flex h-12 min-w-20 flex-1 flex-col items-center justify-center rounded-ctl px-2 text-small font-bold ring-2 outline-none transition-colors focus-visible:ring-ring",
                    an ? "bg-marke-hell text-marke-tief ring-marke/60 hover:ring-marke" : "bg-vertieft text-muted-foreground ring-transparent hover:text-foreground hover:ring-linie"
                  )}
                >
                  ab der {stufe}.
                  {stufe === plattformStandard.tutorAbStufe ? <span className="text-[0.65rem] font-normal">Standard</span> : null}
                </button>
              )
            })}
          </div>
        </Panel>

        <Panel title="Wer unterschreibt das Blatt?" description="Die Bestätigung für Tutor-Anmeldungen. Gilt ab der nächsten Anmeldung." action={<Symbol icon={FileSignature} />}>
          <div className="grid grid-cols-1 gap-4">
            <div role="radiogroup" aria-label="Wer unterschreibt das Blatt" onKeyDown={radioPfeile} className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {(
                [
                  { wert: "fach", titel: "Lehrperson im Fach", text: "Wer das Fach unterrichtet, ein Blatt je Lehrperson (Standard)" },
                  { wert: "klassenvorstand", titel: "Klassenvorstand", text: "Ein Blatt für alle Fächer, eingetragen unter Klassenlisten" },
                ] as const
              ).map((o) => {
                const an = p.unterschrift.durch === o.wert
                return (
                  <button
                    key={o.wert}
                    type="button"
                    role="radio"
                    aria-checked={an}
                    tabIndex={an ? 0 : -1}
                    onClick={() => plattformSpeichern({ unterschrift: { ...p.unterschrift, durch: o.wert } })}
                    className={cn(
                      "flex min-h-16 flex-col items-start justify-center gap-0.5 rounded-ctl px-4 py-2.5 text-left ring-2 outline-none transition-colors focus-visible:ring-ring",
                      an ? "bg-marke-hell text-marke-tief ring-marke/60 hover:ring-marke" : "bg-vertieft text-muted-foreground ring-transparent hover:text-foreground hover:ring-linie"
                    )}
                  >
                    <span className="font-bold">{o.titel}</span>
                    <span className="text-xs">{o.text}</span>
                  </button>
                )
              })}
            </div>
            <SchalterZeile
              titel="In der App unterschreiben"
              text="Die Lehrperson bekommt das Blatt in ihr Konto und unterschreibt dort mit Finger oder Maus. Auf Papier geht es immer. Standard: ja"
              an={p.unterschrift.inApp}
              onChange={(inApp) => plattformSpeichern({ unterschrift: { ...p.unterschrift, inApp } })}
            />
            {p.unterschrift.durch === "klassenvorstand" && !Object.keys(d.einstellungen.klassenvorstaende).length ? (
              <Hinweis art="achtung">
                <p>Es ist noch kein Klassenvorstand eingetragen. Bis dahin tragen die Schülerinnen und Schüler die Lehrperson selbst ein.</p>
              </Hinweis>
            ) : null}
          </div>
        </Panel>

        <HilfeBotKarte />

        <Panel title="Verwaltung der Schule" description="Wer erledigt, was sonst ein Schuladmin macht? Praktisch, wenn an der Schule niemand dafür Zeit hat." action={<Symbol icon={Building2} />}>
          <div className="grid grid-cols-1 gap-4">
            <SchalterZeile
              titel="Diese Schule hat Schuladmins"
              // „Ansicht als …“ gibt es nur im Prototyp (lib/fassung.ts)
              text={`Aus: Die Rolle ruht. Freigaben, Nutzer und Meldungen landen bei dir (und bei der SV, soweit oben erlaubt). ${ECHT ? "" : "Ansehen kannst du den Bereich trotzdem, oben rechts über „Ansicht als …“. "}Standard: nein`}
              an={p.verwaltung.schuladmin}
              onChange={(schuladmin) => plattformSpeichern({ verwaltung: { ...p.verwaltung, schuladmin } })}
            />
            <SchalterZeile
              titel="Schülervertretung beantwortet Datenanfragen"
              text="Auskunft, Berichtigung und Löschung. Du selbst kannst das immer (Plattform → Datenanfragen). Standard: nein"
              an={p.verwaltung.datenanfragenSv}
              onChange={(datenanfragenSv) => plattformSpeichern({ verwaltung: { ...p.verwaltung, datenanfragenSv } })}
            />
            {werbungAn(d) ? (
              <SchalterZeile
                titel="Mir selbst Werbung zeigen"
                text="Als Plattform-Admin siehst du nie Werbung. Ein: Du siehst sie so, wie Schülerinnen und Schüler sie sehen. Standard: nein"
                an={p.eigeneWerbung}
                onChange={(eigeneWerbung) => plattformSpeichern({ eigeneWerbung })}
              />
            ) : null}
            {p.verwaltung.datenanfragenSv ? (
              <Hinweis art="achtung" titel="Bitte mit der Direktion abklären">
                <p>In Datenanfragen stehen persönliche Angaben von Mitschülerinnen und Mitschülern. Rechtlich verantwortlich bleibt die Schule: Sie muss zustimmen, dass Schülerinnen und Schüler das übernehmen.</p>
              </Hinweis>
            ) : null}
            <p className="text-small text-muted-foreground">
              Einzelne Seiten der Schuladmins (zum Beispiel nur „Datenanfragen“) blendest du unter „Menüs &amp; Tabs“ aus.
            </p>
          </div>
        </Panel>
      </div>

      <KontaktKarte />
      <BeispielKarte />
    </div>
  )
}

function Symbol({ icon: Icon }: { icon: typeof BellRing }) {
  return (
    <span className="flex size-10 items-center justify-center rounded-[12px] bg-marke-hell text-marke-tief">
      <Icon className="size-5" aria-hidden="true" />
    </span>
  )
}

function MeldeWahl({ titel, text, wert, onChange }: { titel: string; text: string; wert: MeldeEmpfaenger[]; onChange: (w: MeldeEmpfaenger[]) => void }) {
  return (
    <fieldset className="grid grid-cols-1 gap-2">
      <legend className="font-bold">{titel}</legend>
      <p className="text-small text-muted-foreground">{text}</p>
      <div className="flex flex-wrap gap-2">
        {empfaenger.map((e) => {
          const an = wert.includes(e)
          return (
            <button
              key={e}
              type="button"
              aria-pressed={an}
              onClick={() => onChange(an ? wert.filter((x) => x !== e) : [...wert, e])}
              className={cn(
                "h-10 rounded-[10px] px-3.5 text-small font-bold ring-2 outline-none transition-colors focus-visible:ring-ring",
                an ? "bg-marke-hell text-marke-tief ring-marke/60 hover:ring-marke" : "bg-vertieft text-muted-foreground ring-transparent hover:text-foreground hover:ring-linie"
              )}
            >
              {empfaengerName[e]}
            </button>
          )
        })}
      </div>
      {wert.length === 0 ? <p className="text-small font-bold text-achtung-text">Niemand bekommt Bescheid. Die Anmeldungen siehst du trotzdem unter „Freigaben“.</p> : null}
    </fieldset>
  )
}

function HilfeBotKarte() {
  const p = useDaten().plattform
  return (
    <Panel title="Hilfe-Bot" description="Beantwortet Fragen zur App, direkt im Browser, ohne Server." action={<Symbol icon={Bot} />}>
      <div className="grid grid-cols-1 gap-4">
        <SchalterZeile titel="Bot auf der Hilfe-Seite" text="Unter deinem Kontakt. Standard: an" an={p.bot.an} onChange={(an) => plattformSpeichern({ bot: { ...p.bot, an } })} />
        <SchalterZeile
          titel="Griff auf jeder Seite"
          text="Klebt schmal am rechten Rand, lässt sich verschieben und öffnet den Bot als Fenster. Standard: aus"
          an={p.bot.an && p.bot.knopf}
          disabled={!p.bot.an}
          onChange={(knopf) => plattformSpeichern({ bot: { ...p.bot, knopf } })}
        />
      </div>
    </Panel>
  )
}

function KontaktKarte() {
  const p = useDaten().plattform
  const [name, setName] = useState(p.kontakt.name)
  const [klasse, setKlasse] = useState(p.kontakt.klasse)
  const [email, setEmail] = useState(p.kontakt.email)
  const [domain, setDomain] = useState(p.schulDomain)
  const emailOk = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())
  const geaendert = name.trim() !== p.kontakt.name || klasse.trim() !== p.kontakt.klasse || email.trim() !== p.kontakt.email || domain.trim() !== p.schulDomain
  const s = plattformStandard
  const istStandard = name === s.kontakt.name && klasse === s.kontakt.klasse && email === s.kontakt.email && domain === s.schulDomain

  return (
    <Panel title="Kontakt bei Problemen" description="Steht ganz oben auf der Hilfe-Seite, auf der Startseite und auf jedem Bestätigungsblatt. „In Teams schreiben“ öffnet den Chat mit dieser Adresse." action={<Symbol icon={Mail} />}>
      <form
        className="grid grid-cols-1 gap-4"
        onSubmit={(e) => {
          e.preventDefault()
          if (!emailOk || !name.trim()) return
          plattformSpeichern({ kontakt: { name: name.trim(), klasse: klasse.trim(), email: email.trim() }, schulDomain: domain.trim().replace(/^@/, "") })
          toast.success("Kontakt gespeichert")
        }}
      >
        <div className="grid grid-cols-1 gap-4 md:grid-cols-[1fr_8rem_1.4fr]">
          <Feld label="Name">{(id) => <Input id={id} value={name} onChange={(e) => setName(e.target.value)} maxLength={60} />}</Feld>
          <Feld label="Klasse">{(id) => <Input id={id} value={klasse} onChange={(e) => setKlasse(e.target.value)} maxLength={10} />}</Feld>
          <Feld label="Schul-Adresse (Teams)" fehler={email && !emailOk ? "Das sieht nicht wie eine E-Mail-Adresse aus." : undefined}>
            {(id) => <Input id={id} type="email" value={email} onChange={(e) => setEmail(e.target.value)} maxLength={120} />}
          </Feld>
        </div>
        <Feld label="Endung der Schul-Adressen" hinweis="In der echten App dürfen sich nur Schulkonten mit dieser Endung anmelden (Microsoft-Anmeldung). Die Adresse jeder Person kommt dann von dort.">
          {(id) => (
            <div className="flex items-center gap-2">
              <span className="text-muted-foreground">@</span>
              <Input id={id} value={domain} onChange={(e) => setDomain(e.target.value)} maxLength={80} className="max-w-sm" />
            </div>
          )}
        </Feld>
        <div className="flex flex-wrap gap-2">
          <Button type="submit" disabled={!geaendert || !emailOk || !name.trim()}>
            Speichern
          </Button>
          <Button
            type="button"
            variant="ghost"
            disabled={istStandard}
            onClick={() => {
              setName(s.kontakt.name)
              setKlasse(s.kontakt.klasse)
              setEmail(s.kontakt.email)
              setDomain(s.schulDomain)
            }}
          >
            Standard eintragen
          </Button>
        </div>
      </form>
    </Panel>
  )
}

function BeispielKarte() {
  const d = useDaten()
  const p = d.plattform
  const [frage, setFrage] = useState<null | boolean>(null)
  return (
    <Panel title="Beispieldaten" description="Die erfundenen Personen, Tutoren und Anmeldungen der CHS und die erfundenen anderen Schulen." action={<Symbol icon={Database} />}>
      <div className="grid grid-cols-1 gap-4">
        <SchalterZeile
          titel="Beispiel-Personen an der CHS"
          text={p.beispieldaten ? "An: Die App zeigt erfundene Schülerinnen, Tutoren und Anmeldungen zum Ausprobieren." : "Aus: Es gibt nur noch die Testpersonen. So sieht die App am ersten Tag aus."}
          an={p.beispieldaten}
          onChange={(an) => setFrage(an)}
        />
        <SchalterZeile
          titel="Beispiel-Schulen"
          text="BG Lindenweg, HTL Drauufer, MS Seebach, HLW Kreuzberg (alle erfunden)"
          an={p.beispielSchulen}
          onChange={(beispielSchulen) => plattformSpeichern({ beispielSchulen })}
        />
        <Hinweis art="info">
          <p>Im Prototyp liegt alles nur auf diesem Gerät. In der echten App wären die Beispieldaten an einer echten Schule von Anfang an aus.</p>
        </Hinweis>
      </div>
      <Rueckfrage
        open={frage !== null}
        onOpenChange={(o) => !o && setFrage(null)}
        titel={frage ? "Beispieldaten einschalten?" : "Beispieldaten ausschalten?"}
        text="Dabei fällt alles weg, was du im Prototyp an einzelnen Personen, Anmeldungen oder Terminen geändert hast. Deine Einstellungen (Menüs, Regeln, QR-Code, Aussehen) bleiben."
        bestaetigen={frage ? "Einschalten" : "Ausschalten"}
        onBestaetigen={() => {
          if (frage === null) return
          beispieldatenSetzen(frage)
          toast.success(frage ? "Beispieldaten sind wieder da" : "Beispieldaten sind aus", { description: frage ? undefined : "Es gibt jetzt nur noch die Testpersonen." })
        }}
      />
    </Panel>
  )
}
