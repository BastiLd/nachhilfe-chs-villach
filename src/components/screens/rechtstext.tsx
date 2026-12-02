"use client"

// Gemeinsamer Rahmen für die Rechtsseiten (Datenschutz, Cookies, Impressum): lesbare Breite,
// nummerierte Abschnitte mit Sprungmarken, am Computer ein mitlaufendes Inhaltsverzeichnis.
// Die langen Texte selbst stehen in `datenschutz.tsx` und werden auf dem Server gezeichnet; hier liegen
// nur der Rahmen und die kleinen Teile, die den Speicher im Browser lesen (Fristen der Schule,
// eigene Kenntnisnahme, was gerade auf dem Gerät liegt).

import { useEffect, useMemo, useState, useSyncExternalStore } from "react"
import Link from "next/link"
import { useTheme } from "next-themes"
import { Check, ClipboardList, CircleHelp, Cookie, Database, FlaskConical, ListOrdered, School, Trash2 } from "lucide-react"
import { toast } from "sonner"

import { Rueckfrage } from "@/components/bausteine"
import { Erscheinen } from "@/components/erscheinen"
import { useAnsicht } from "@/components/shell/use-ansicht"
import { Button } from "@/components/ui/button"
import { eigeneSchule } from "@/lib/abfragen"
import { datumOhneTag } from "@/lib/dates"
import { ECHT } from "@/lib/fassung"
import { bytesVon } from "@/lib/fotos"
import { werbungAn } from "@/lib/funktionen"
import { DATENSCHUTZ_VERSION } from "@/lib/modell"
import { allesLoeschen, lizenzStufen, SPEICHER_NAME, useBereit, useDaten } from "@/lib/prototype-store"
import { cn } from "@/lib/utils"

// ---------------------------------------------------------------------------
// Rahmen mit Inhaltsverzeichnis
// ---------------------------------------------------------------------------

/** Ein Abschnitt der Seite: Sprungmarke, Titel und (wenn nummeriert) die Nummer */
export type Kapitel = { id: string; titel: string; nr?: number }

function Verzeichnis({ kapitel, aktiv, onWahl }: { kapitel: Kapitel[]; aktiv?: string; onWahl?: (id: string) => void }) {
  return (
    <ol className="grid grid-cols-1 gap-0.5">
      {kapitel.map((k) => (
        <li key={k.id}>
          <a
            href={`#${k.id}`}
            aria-current={aktiv === k.id ? "location" : undefined}
            onClick={() => onWahl?.(k.id)}
            className={cn(
              "flex min-h-10 items-center gap-2.5 rounded-[10px] px-2.5 py-1.5 text-small font-semibold transition-colors outline-none focus-visible:ring-3 focus-visible:ring-ring/50",
              aktiv === k.id ? "bg-marke-hell text-marke-tief" : "text-muted-foreground hover:bg-vertieft hover:text-foreground"
            )}
          >
            <span
              className={cn(
                "flex size-6 shrink-0 items-center justify-center rounded-[7px] text-xs font-bold tabular-nums",
                aktiv === k.id ? "bg-marke text-primary-foreground" : "bg-vertieft"
              )}
              aria-hidden={k.nr === undefined}
            >
              {k.nr ?? "★"}
            </span>
            <span>{k.titel}</span>
          </a>
        </li>
      ))}
    </ol>
  )
}

/**
 * Rahmen einer Rechtsseite. `kapitel` füllt das Inhaltsverzeichnis: am Computer rechts mitlaufend
 * (der gerade gelesene Abschnitt ist markiert), am Handy oben zum Aufklappen.
 */
export function Rechtstext({ kapitel, children }: { kapitel: Kapitel[]; children: React.ReactNode }) {
  const [aktiv, setAktiv] = useState<string | undefined>(kapitel[0]?.id)

  // Markiert im Verzeichnis den Abschnitt, der gerade im oberen Teil des Fensters steht
  useEffect(() => {
    if (!("IntersectionObserver" in window)) return
    const sichtbar = new Set<string>()
    // Ganz unten angekommen gilt der letzte Abschnitt: Kurze Abschnitte am Ende erreichen den oberen Teil
    // des Fensters sonst nie und würden im Verzeichnis nie markiert.
    const waehle = () => {
      const ganzUnten = window.scrollY > 0 && window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4
      const treffer = ganzUnten ? kapitel.at(-1) : kapitel.find((k) => sichtbar.has(k.id))
      if (treffer) setAktiv(treffer.id)
    }
    const beobachter = new IntersectionObserver(
      (eintraege) => {
        for (const e of eintraege) {
          if (e.isIntersecting) sichtbar.add(e.target.id)
          else sichtbar.delete(e.target.id)
        }
        waehle()
      },
      { rootMargin: "-96px 0px -55% 0px" }
    )
    for (const k of kapitel) {
      const element = document.getElementById(k.id)
      if (element) beobachter.observe(element)
    }
    window.addEventListener("scroll", waehle, { passive: true })
    return () => {
      beobachter.disconnect()
      window.removeEventListener("scroll", waehle)
    }
  }, [kapitel])

  // Spalten nach der Breite des Inhalts, nicht des Fensters: Mit offener Seitenleiste ist der Inhalt bei 1024 px
  // schmal. Das Verzeichnis rechts kommt erst, wenn daneben noch genug Platz für den Text bleibt.
  return (
    <div className="@container">
    <div className="grid grid-cols-1 gap-gross @min-[56rem]:grid-cols-[minmax(0,46rem)_16rem] @min-[56rem]:items-start @min-[56rem]:justify-between @min-[70rem]:grid-cols-[minmax(0,48rem)_18rem]">
      <div className="grid min-w-0 grid-cols-1 gap-klein">
        <details className="group rounded-card bg-card shadow-weich ring-1 ring-linie/70 @min-[56rem]:hidden">
          <summary className="flex min-h-12 cursor-pointer list-none items-center gap-2.5 rounded-card px-4 font-bold outline-none transition-colors hover:bg-vertieft/45 focus-visible:ring-3 focus-visible:ring-ring/50 [&::-webkit-details-marker]:hidden">
            <ListOrdered className="size-5 text-marke" aria-hidden="true" />
            Inhalt dieser Seite
            <span className="ml-auto text-small font-semibold text-muted-foreground group-open:hidden">anzeigen</span>
            <span className="ml-auto hidden text-small font-semibold text-muted-foreground group-open:inline">schließen</span>
          </summary>
          <div className="px-2 pb-3">
            <Verzeichnis kapitel={kapitel} />
          </div>
        </details>
        {children}
      </div>

      {/* Unten endet das Verzeichnis über dem Hilfe-Bot-Knopf (der sitzt rechts unten über allem) */}
      <nav aria-label="Inhalt dieser Seite" className="sticky top-24 hidden max-h-[calc(100dvh-12rem)] overflow-y-auto rounded-card bg-card p-3 shadow-weich ring-1 ring-linie/70 @min-[56rem]:block">
        <p className="px-2.5 pt-1 pb-2 text-label text-muted-foreground uppercase">Inhalt</p>
        <Verzeichnis kapitel={kapitel} aktiv={aktiv} onWahl={setAktiv} />
      </nav>
    </div>
    </div>
  )
}

/** Ein Abschnitt als Karte mit Nummer und Überschrift (H2). Die id ist die Sprungmarke. */
export function Abschnitt({ id, nr, titel, children }: Kapitel & { children: React.ReactNode }) {
  return (
    // Erscheint ruhig beim Hinscrollen (gedruckt ist alles sofort sichtbar)
    <Erscheinen as="section" id={id} aria-labelledby={`${id}-titel`} className="grid scroll-mt-24 grid-cols-1 gap-4 rounded-card bg-card p-5 shadow-weich ring-1 ring-linie/70 md:p-7">
      <div className="flex items-start gap-3">
        {nr !== undefined ? (
          <span className="flex size-9 shrink-0 items-center justify-center rounded-[10px] bg-marke-hell font-heading text-h3 text-marke-tief tabular-nums" aria-hidden="true">
            {nr}
          </span>
        ) : null}
        <h2 id={`${id}-titel`} className="pt-0.5 font-heading text-h2">
          {nr !== undefined ? <span className="sr-only">{nr}. </span> : null}
          {titel}
        </h2>
      </div>
      {/* @container: Tabellen und Kästen darin richten sich nach der Breite dieses Abschnitts */}
      <div className="@container grid grid-cols-1 gap-3.5 text-body leading-[1.6] [&_a:not([data-slot=button])]:font-bold [&_a:not([data-slot=button])]:text-marke-tief [&_a:not([data-slot=button])]:underline [&_a:not([data-slot=button])]:underline-offset-2 [&_h3]:mt-2 [&_h3]:font-heading [&_h3]:text-h3">
        {children}
      </div>
    </Erscheinen>
  )
}

/** Aufzählung mit Punkten in der Markenfarbe */
export function Punkte({ children, className }: { children: React.ReactNode; className?: string }) {
  return <ul className={cn("grid list-disc grid-cols-1 gap-1.5 pl-5 marker:text-marke", className)}>{children}</ul>
}

// ---------------------------------------------------------------------------
// Markierte Kästen: was noch offen ist, was heute gilt
// ---------------------------------------------------------------------------

const offenArt = {
  start: { label: "Vor dem Start festzulegen", icon: ClipboardList },
  klaeren: { label: "Noch zu klären", icon: CircleHelp },
} as const

/**
 * Deutlich markierter Kasten für alles, was die echte Schule noch entscheiden oder eintragen muss.
 * Hier steht nie etwas Erfundenes: nur was fehlt und wer es entscheidet.
 */
export function Offen({ art = "start", titel, wer, children }: { art?: keyof typeof offenArt; titel?: string; wer: string; children: React.ReactNode }) {
  const a = offenArt[art]
  return (
    <div className="grid grid-cols-1 gap-2.5 rounded-tile border-2 border-dashed border-achtung/70 bg-butter/45 p-4 dark:bg-butter/35">
      <p className="flex flex-wrap items-center gap-2">
        <span className="inline-flex h-7 items-center gap-1.5 rounded-[8px] bg-achtung/25 px-2.5 text-label text-[#7a5a00] uppercase dark:text-[#f5c45c]">
          <a.icon className="size-4" aria-hidden="true" />
          {a.label}
        </span>
        {titel ? <span className="font-bold">{titel}</span> : null}
      </p>
      <div className="grid grid-cols-1 gap-2 text-small leading-relaxed">{children}</div>
      <p className="text-small">
        <span className="font-bold">Entscheidet:</span> {wer}
      </p>
    </div>
  )
}

/** Zwei Kästen nebeneinander: was heute im Prototyp gilt und was für die echte App geplant ist */
export function HeuteSpaeter({ heute, spaeter }: { heute: React.ReactNode; spaeter: React.ReactNode }) {
  // Die echte App ist kein Prototyp mehr: Dort gilt, was für sie geplant war
  if (ECHT) return <div className="grid grid-cols-1 gap-1.5 rounded-tile bg-vertieft/70 p-4 text-small leading-relaxed">{spaeter}</div>
  return (
    <div className="grid grid-cols-1 gap-3 @lg:grid-cols-2">
      <div className="grid grid-cols-1 content-start gap-1.5 rounded-tile bg-minze/55 p-4">
        <p className="flex items-center gap-2 text-label text-gut-text uppercase dark:text-foreground">
          <FlaskConical className="size-4" aria-hidden="true" />
          Heute im Prototyp
        </p>
        <div className="grid grid-cols-1 gap-1.5 text-small leading-relaxed">{heute}</div>
      </div>
      <div className="grid grid-cols-1 content-start gap-1.5 rounded-tile bg-lila/55 p-4">
        <p className="flex items-center gap-2 text-label text-marke-tief uppercase dark:text-foreground">
          <School className="size-4" aria-hidden="true" />
          Geplant für die echte App
        </p>
        <div className="grid grid-cols-1 gap-1.5 text-small leading-relaxed">{spaeter}</div>
      </div>
    </div>
  )
}

/** Nur ein Kasten „Heute im Prototyp“ */
export function Heute({ children }: { children: React.ReactNode }) {
  if (ECHT) return null
  return (
    <div className="grid grid-cols-1 gap-1.5 rounded-tile bg-minze/55 p-4">
      <p className="flex items-center gap-2 text-label text-gut-text uppercase dark:text-foreground">
        <FlaskConical className="size-4" aria-hidden="true" />
        Heute im Prototyp
      </p>
      <div className="grid grid-cols-1 gap-1.5 text-small leading-relaxed">{children}</div>
    </div>
  )
}

// ---------------------------------------------------------------------------
// Tabelle, die am Handy zu Karten wird
// ---------------------------------------------------------------------------

/**
 * Tabelle für Rechtstexte. Die erste Spalte ist die Zeilenüberschrift. Unter 768 px wird jede Zeile
 * zu einer kleinen Karte, damit nichts seitlich aus dem Bild läuft.
 */
export function Tabelle({ titel, kopf, zeilen }: { titel: string; kopf: string[]; zeilen: React.ReactNode[][] }) {
  return (
    <>
      <div className="hidden overflow-hidden rounded-tile ring-1 ring-linie @lg:block">
        <table className="w-full border-collapse text-left text-small leading-relaxed">
          <caption className="sr-only">{titel}</caption>
          <thead>
            <tr className="bg-vertieft">
              {kopf.map((k) => (
                <th key={k} scope="col" className="px-3.5 py-2.5 text-label text-muted-foreground uppercase">
                  {k}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {zeilen.map((zeile, i) => (
              <tr key={i} className="border-t border-linie align-top">
                {zeile.map((zelle, j) =>
                  j === 0 ? (
                    <th key={j} scope="row" className="w-[30%] px-3.5 py-3 font-bold">
                      {zelle}
                    </th>
                  ) : (
                    <td key={j} className="px-3.5 py-3">
                      {zelle}
                    </td>
                  )
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <ul className="grid grid-cols-1 gap-2.5 @lg:hidden" aria-label={titel}>
        {zeilen.map((zeile, i) => (
          <li key={i} className="grid grid-cols-1 gap-2 rounded-tile bg-vertieft/70 p-3.5 ring-1 ring-linie/70">
            <p className="font-bold">{zeile[0]}</p>
            <dl className="grid grid-cols-1 gap-1.5 text-small leading-relaxed">
              {zeile.slice(1).map((zelle, j) => (
                <div key={j} className="grid grid-cols-1 gap-0.5">
                  <dt className="text-label text-muted-foreground uppercase">{kopf[j + 1]}</dt>
                  <dd>{zelle}</dd>
                </div>
              ))}
            </dl>
          </li>
        ))}
      </ul>
    </>
  )
}

// ---------------------------------------------------------------------------
// Kleine Teile, die den Bestand lesen
// ---------------------------------------------------------------------------

/** Ein Wert, den die Schule in ihren Einstellungen festlegt (steht mitten im Fließtext) */
export function SchulWert({ was }: { was: "nachrichtenTage" | "kontakt" | "absageFrist" | "fotos" | "onlineStatus" }) {
  const d = useDaten()
  const e = d.einstellungen
  if (was === "nachrichtenTage") return <>{e.datenschutz.nachrichtenTage}</>
  if (was === "absageFrist") return <>{e.regeln.absageFristStunden}</>
  if (was === "fotos") return <>{e.datenschutz.fotosErlaubt ? "erlaubt" : "nicht erlaubt"}</>
  if (was === "onlineStatus") return <>{e.datenschutz.onlineStatusErlaubt ? "erlaubt" : "nicht erlaubt"}</>
  return <span className="font-bold wrap-anywhere">{e.datenschutz.kontakt}</span>
}

/** Nur in Vorschau und Entwicklung zu sehen (zum Beispiel der Hinweis „Das hier ist noch ein Prototyp“) */
export function NurPrototyp({ children }: { children: React.ReactNode }) {
  return ECHT ? null : children
}

/**
 * Kapitel „Werbung“: Standard ist „keine Werbung“. Die Regeln für Anzeigen (children) erscheinen erst, wenn der
 * Plattform-Admin Werbung freigeschaltet hat (lib/funktionen.ts, `werbungAn`).
 */
export function WerbungKapitel({ children }: { children: React.ReactNode }) {
  const d = useDaten()
  if (werbungAn(d)) return children
  return (
    <>
      <p>
        <b>In dieser App gibt es keine Werbung:</b> keine Anzeigen, keine Werbepartner, keine Werbe-Cookies. Niemand verdient an der App, und niemand bekommt Daten für Werbung.
      </p>
      <p>Sollte sich das je ändern, entscheidet das die Direktion (§ 46 Abs. 3 Schulunterrichtsgesetz). Dieser Text wird dann vorher geändert, und die App zeigt ihn dir noch einmal.</p>
    </>
  )
}

/** Was im Prototyp für die eigene Schule bei der Werbung eingestellt ist */
export function WerbungStand() {
  const d = useDaten()
  const schule = eigeneSchule(d)
  const stufe = lizenzStufen[schule.lizenz]
  const kategorien = d.einstellungen.werbeKategorien
  return (
    <Heute>
      <p>
        Für die {schule.name} ist im Prototyp eingestellt: <b>{stufe.name}</b> ({stufe.mitWerbung ? stufe.werbung : "keine Anzeigen"}).
        {stufe.mitWerbung ? (
          <>
            {" "}
            Erlaubte Bereiche: <b>{kategorien.length ? kategorien.join(", ") : "keine"}</b>.
          </>
        ) : null}
      </p>
      <p>Die Anzeigen im Prototyp sind erfundene Beispiele. Dahinter stehen keine echten Firmen, und es fließt kein Geld.</p>
    </Heute>
  )
}

/** Hat die aktuelle Testperson die Datenschutz-Info in der aktuellen Fassung bestätigt? */
export function MeineKenntnisnahme() {
  const { ich, daten: d } = useAnsicht()
  const bereit = useBereit()
  const k = d.kenntnisnahme[ich]
  if (!bereit) return null
  return (
    <Heute>
      {k ? (
        <p>
          Du hast die Fassung <b>{k.version}</b> am {datumOhneTag(k.am.slice(0, 10))} bestätigt.
          {k.version !== DATENSCHUTZ_VERSION ? " Inzwischen gibt es eine neue Fassung: Die App fragt dich beim nächsten Seitenwechsel noch einmal." : ""} Zurücknehmen kannst du das unter{" "}
          <Link href="/profil#daten">Profil &amp; Privatsphäre</Link>.
        </p>
      ) : (
        <p>Du hast die Datenschutz-Info auf diesem Gerät noch nicht bestätigt. Die App fragt dich danach, sobald du diese Seite verlässt.</p>
      )}
    </Heute>
  )
}

// ---------------------------------------------------------------------------
// Was liegt gerade auf diesem Gerät?
// ---------------------------------------------------------------------------

/** Name des Eintrags im Browser-Speicher (als Text im Fließtext) */
export function SpeicherName() {
  return <code className="rounded-[6px] bg-vertieft px-1.5 py-0.5 font-mono text-[0.8125rem] break-all">{SPEICHER_NAME}</code>
}

// Der Browser-Speicher als kleine Quelle: Gelesen wird erst im Browser, nie beim Zeichnen auf dem Server.
function abonniereSpeicher(melden: () => void) {
  window.addEventListener("storage", melden)
  return () => window.removeEventListener("storage", melden)
}

const lies = (name: string) => () => {
  try {
    return window.localStorage.getItem(name)
  } catch {
    return null
  }
}

const liesApp = lies(SPEICHER_NAME)
const liesTheme = lies("theme")

/** Wie viele andere Einträge und (für die Seite lesbare) Cookies es unter dieser Adresse gibt, als Text „Einträge|Cookie-Namen“ */
function liesRest() {
  try {
    let fremd = 0
    for (let i = 0; i < window.localStorage.length; i++) {
      const name = window.localStorage.key(i)
      if (name !== SPEICHER_NAME && name !== "theme") fremd++
    }
    const cookies = document.cookie
      .split(";")
      .map((c) => c.split("=")[0].trim())
      .filter(Boolean)
    return `${fremd}|${cookies.join(", ")}`
  } catch {
    return "0|"
  }
}

const nichts = () => null
const nichtsRest = () => "0|"

function groesse(text: string | null) {
  if (text === null) return "nicht vorhanden"
  const kb = text.length / 1024
  return kb < 0.1 ? `${text.length} Zeichen` : `ca. ${kb.toLocaleString("de-AT", { maximumFractionDigits: 1 })} KB`
}

const themeText: Record<string, string> = { light: "hell", dark: "dunkel", system: "wie dein Gerät" }

/** Zählt, was in den einzelnen Teilen des App-Eintrags steht */
function teileVon(roh: string | null) {
  type Unbekannt = Record<string, unknown>
  let g: Unbekannt = {}
  try {
    const gelesen: unknown = roh ? JSON.parse(roh) : {}
    if (typeof gelesen === "object" && gelesen !== null) g = gelesen as Unbekannt
  } catch {
    g = {}
  }
  const zahl = (w: unknown) => (typeof w === "object" && w !== null ? Object.keys(w).length : 0)
  const summe = (w: unknown, jeEintrag: (v: unknown) => number) => (typeof w === "object" && w !== null ? Object.values(w).reduce<number>((s, v) => s + jeEintrag(v), 0) : 0)
  const geaendert = summe(g.aenderungen, zahl)
  const neu = summe(g.neu, (v) => (Array.isArray(v) ? v.length : 0))
  const entfernt = summe(g.geloescht, (v) => (Array.isArray(v) ? v.length : 0))
  const anzahl = (n: number, eins: string, viele: string) => (n === 0 ? "nichts" : `${n} ${n === 1 ? eins : viele}`)
  // Hochgeladene Profilfotos stehen als data:-Adresse in den Änderungen an Personen (oder bei neu angelegten Personen)
  const teil = (w: unknown, name: string) => (typeof w === "object" && w !== null ? (w as Unbekannt)[name] : undefined)
  const personenGeaendert = teil(g.aenderungen, "personen")
  const personenNeu = teil(g.neu, "personen")
  const fotos = [...(typeof personenGeaendert === "object" && personenGeaendert !== null ? Object.values(personenGeaendert) : []), ...(Array.isArray(personenNeu) ? personenNeu : [])]
    .map((p) => teil(p, "foto"))
    .filter((f): f is string => typeof f === "string" && f.startsWith("data:"))
  // Größe der Fotos selbst (JPEG), wie unter „Meine Daten“ und in der Datenschutz-Info. Als data:-Adresse
  // belegen sie im Speicher etwa ein Drittel mehr (Base64)
  const fotoKb = Math.max(1, Math.round(fotos.reduce((s, f) => s + bytesVon(f), 0) / 1024))
  return [
    {
      name: "Gewählte Ansicht",
      text: "Ob du die App als Schülerin mit oder ohne Tutor-Bereich ansiehst, und welche Rolle zuletzt offen war (damit Profil und Hilfe nach dem Neuladen zur richtigen Testperson gehören).",
      wert: [g.nurSchueler === true ? "nur Schüler-Bereich" : "Standard", typeof g.zuletztBereich === "string" ? `zuletzt ${({ lehrperson: "Lehrperson", schuladmin: "Verwaltung", plattform: "Plattform" } as Record<string, string>)[g.zuletztBereich] ?? "Schüler"}` : null].filter(Boolean).join(", "),
    },
    { name: "Begrüßung gesehen", text: "Damit die Begrüßung nicht jedes Mal wieder kommt.", wert: g.begruesst === true ? "ja" : "nein" },
    {
      name: "Avatare",
      text: "Figuren, die du unter „Dein Look“ umgestaltet hast, und die eigene Kleidung von vor einem Outfit.",
      wert: `${anzahl(zahl(g.avatare), "Figur", "Figuren")}${zahl(g.eigeneKleidung) > 0 ? `, ${zahl(g.eigeneKleidung)}-mal eigene Kleidung gemerkt` : ""}`,
    },
    {
      name: "Profilfotos",
      text: "Fotos, die du hochgeladen hast, je 256 × 256 Pixel. Sie zählen unten auch bei den Änderungen mit.",
      wert: fotos.length === 0 ? "nichts" : `${anzahl(fotos.length, "Foto", "Fotos")}, ca. ${fotoKb} KB`,
    },
    { name: "Kenntnisnahme der Datenschutz-Info", text: "Fassung, Zeitpunkt und „14 oder älter: ja oder nein“.", wert: anzahl(zahl(g.kenntnisnahme), "Testperson", "Testpersonen") },
    { name: "Privatsphäre-Einstellungen", text: "Was du unter „Profil & Privatsphäre“ umgestellt hast.", wert: anzahl(zahl(g.privatsphaere), "Testperson", "Testpersonen") },
    {
      name: "Änderungen und neue Einträge",
      text: "Alles, was du im Prototyp tust: Termine, Nachrichten, Anmeldungen, Bewerbungen, Benachrichtigungen, Datenanfragen …",
      wert: geaendert + neu + entfernt === 0 ? "nichts" : `${neu} neu, ${geaendert} geändert, ${entfernt} entfernt`,
    },
    { name: "Schul-Einstellungen", text: "Was in der Ansicht „Schuladmin“ unter „Einstellungen“ geändert wurde.", wert: zahl(g.einstellungen) === 0 ? "unverändert" : "geändert" },
  ]
}

/**
 * Zeigt, was der Browser für diese Seite gerade wirklich gespeichert hat (zwei Einträge, keine Cookies),
 * und löscht auf Wunsch alles. Die Zahlen werden beim Anzeigen direkt aus dem Browser gelesen.
 */
export function GeraeteSpeicher() {
  // Beide lösen ein neues Zeichnen aus, wenn sich der Prototyp oder das Farbschema in diesem Tab ändert
  useDaten()
  useTheme()
  const bereit = useBereit()
  const app = useSyncExternalStore(abonniereSpeicher, liesApp, nichts)
  const theme = useSyncExternalStore(abonniereSpeicher, liesTheme, nichts)
  const rest = useSyncExternalStore(abonniereSpeicher, liesRest, nichtsRest)
  const teile = useMemo(() => teileVon(app), [app])
  const [fremd, cookies] = rest.split("|")

  return (
    <div className="grid grid-cols-1 gap-4 rounded-tile bg-vertieft/70 p-4 ring-1 ring-linie/70" aria-live="polite">
      <p className="flex items-center gap-2 font-bold">
        <Database className="size-5 text-marke" aria-hidden="true" />
        Auf diesem Gerät liegt gerade
      </p>

      {!bereit ? (
        <p className="text-small text-muted-foreground">Wird im Browser nachgesehen …</p>
      ) : (
        <>
          <ul className="grid grid-cols-1 gap-2.5">
            <li className="grid grid-cols-1 gap-1 rounded-[12px] bg-card p-3.5 ring-1 ring-linie/70">
              <p className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
                <code className="font-mono text-[0.8125rem] font-bold">theme</code>
                <span className="text-small font-bold">{theme === null ? "nicht vorhanden" : (themeText[theme] ?? theme)}</span>
              </p>
              <p className="text-small text-muted-foreground">
                {theme === null ? "Du hast das Farbschema nicht umgestellt: Die App richtet sich nach deinem Gerät." : "Dein gewähltes Farbschema. Wird geschrieben, wenn du im Konto-Menü oben rechts unter „Darstellung“ etwas auswählst."}
              </p>
            </li>
            <li className="grid grid-cols-1 gap-2 rounded-[12px] bg-card p-3.5 ring-1 ring-linie/70">
              <p className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
                <code className="font-mono text-[0.8125rem] font-bold break-all">{SPEICHER_NAME}</code>
                <span className="text-small font-bold">{groesse(app)}</span>
              </p>
              {app === null ? (
                <p className="text-small text-muted-foreground">Noch nichts gespeichert: Du siehst die unveränderten Beispieldaten.</p>
              ) : (
                <dl className="grid grid-cols-1 gap-x-4 gap-y-2 text-small @md:grid-cols-[minmax(0,1fr)_auto]">
                  {teile.map((t) => (
                    <div key={t.name} className="grid grid-cols-1 gap-0.5 border-t border-linie pt-2 @md:col-span-2 @md:grid-cols-subgrid @md:items-baseline">
                      <dt>
                        <span className="font-bold">{t.name}</span>
                        <span className="block text-muted-foreground">{t.text}</span>
                      </dt>
                      <dd className="font-bold @md:text-right">{t.wert}</dd>
                    </div>
                  ))}
                </dl>
              )}
            </li>
          </ul>

          <p className="flex items-start gap-2 text-small">
            <Cookie className="mt-0.5 size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
            {cookies ? (
              <span>
                Diese App setzt keine Cookies. Unter dieser Adresse liegt trotzdem noch etwas: <b className="break-all">{cookies}</b>. Das kann von einer älteren Fassung oder von einem
                anderen Programm unter derselben Adresse stammen. „Alles löschen“ entfernt einen alten Rest dieser App gleich mit.
              </span>
            ) : (
              <span>
                <b>Cookies: keine.</b> Unter dieser Adresse liegt kein einziges Cookie, das die Seite lesen kann.
              </span>
            )}
          </p>
          {fremd !== "0" ? (
            <p className="text-small text-muted-foreground">
              Im Browser-Speicher dieser Adresse {fremd === "1" ? "liegt 1 weiterer Eintrag" : `liegen ${fremd} weitere Einträge`}, die nicht von dieser App stammen (zum Beispiel von einem
              anderen Programm, das unter derselben Adresse lief). Die App liest und löscht sie nicht.
            </p>
          ) : null}
        </>
      )}

      <AllesLoeschenKnopf />
    </div>
  )
}

/** Knopf „Alles auf diesem Gerät löschen“ mit Rückfrage. Danach ist der Prototyp wie beim ersten Öffnen. */
export function AllesLoeschenKnopf({ className }: { className?: string }) {
  const [offen, setOffen] = useState(false)
  const { setTheme } = useTheme()
  return (
    <>
      <Button type="button" variant="destructive" className={cn("w-full @md:w-fit", className)} onClick={() => setOffen(true)}>
        <Trash2 />
        Alles auf diesem Gerät löschen
      </Button>
      <Rueckfrage
        open={offen}
        onOpenChange={setOffen}
        titel="Alles auf diesem Gerät löschen?"
        text="Das entfernt beide Einträge aus dem Browser-Speicher: deine Änderungen im Prototyp (Termine, Nachrichten, Datenanfragen, Avatare, Profilfotos, Einstellungen, Kenntnisnahme) und das gewählte Farbschema. Die Beispieldaten sind danach wieder wie am Anfang, und die Datenschutz-Info erscheint noch einmal. Das lässt sich nicht rückgängig machen."
        bestaetigen="Alles löschen"
        gefaehrlich
        onBestaetigen={() => {
          // Erst das Farbschema zurückstellen (das schreibt noch einmal „theme“), dann beide Einträge entfernen
          setTheme("system")
          allesLoeschen()
          // Rest einer älteren Fassung (Seitenleiste auf/zu); die App setzt dieses Cookie nicht mehr
          document.cookie = "sidebar_state=; path=/; max-age=0"
          toast.success("Alles gelöscht", { description: "Auf diesem Gerät liegt nichts mehr von dieser App.", icon: <Check className="size-4" /> })
        }}
      />
    </>
  )
}
