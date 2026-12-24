"use client"

// Zertifikat: Bestätigung über gegebene Nachhilfe je Schuljahr. Das laufende Jahr wird aus den
// abgeschlossenen Terminen gerechnet, frühere Jahre kommen als Summe aus dem Archiv.
//
// Das Blatt ist bewusst ein festes helles Papier (auch im dunklen Design und beim Drucken): Darum sind
// Hintergrund UND jede Schriftfarbe darauf feste Werte, nie Farben aus dem Design-System, die mit dem
// Design wechseln würden.

import { useState } from "react"
import Link from "next/link"
import { AnimatePresence, motion } from "motion/react"
import { Award, CalendarClock, GraduationCap, Printer } from "lucide-react"

import { AppLogo } from "@/components/app-logo"
import { Hinweis, Leer, Segmente } from "@/components/bausteine"
import { useAnsicht } from "@/components/shell/use-ansicht"
import { Button } from "@/components/ui/button"
import { eigeneSchule, personVon, vollerName, zertifikate, type ZertifikatDaten } from "@/lib/abfragen"
import { datumOhneTag, dauerText, type ISODatum } from "@/lib/dates"

// Beim Drucken: A4 hoch, und von der Hülle bleibt nur der Inhalt übrig (auch das Hinweis-Band unter der Kopfzeile)
const druckRegeln = "@media print{@page{size:A4 portrait;margin:14mm}[data-slot='sidebar-inset']>:not(main){display:none!important}}"

export function ZertifikatScreen() {
  const { ich, daten: d } = useAnsicht()
  const [jahr, setJahr] = useState<string | null>(null)

  if (!d.einstellungen.module.zertifikat) {
    return <Leer icon={Award} titel="Zertifikate sind gerade ausgeschaltet" text="Deine Schule stellt im Moment keine Bestätigungen aus. Deine Stunden werden trotzdem weiter gezählt." />
  }

  const liste = zertifikate(d, ich)
  const z = liste.find((x) => x.schuljahr === jahr) ?? liste[0]
  const person = personVon(d, ich)
  const schule = eigeneSchule(d)
  const leer = z.minuten === 0

  return (
    <div className="grid grid-cols-1 gap-klein">
      <style>{druckRegeln}</style>

      <div className="nicht-drucken flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
        {liste.length > 1 ? (
          <Segmente
            label="Schuljahr wählen"
            aktiv={z.schuljahr}
            onChange={setJahr}
            werte={liste.map((x) => ({ key: x.schuljahr, label: x.laeuft ? `${x.schuljahr} · läuft` : x.schuljahr }))}
          />
        ) : (
          <p className="font-bold">Schuljahr {z.schuljahr}</p>
        )}
        {leer ? null : (
          <Button onClick={() => window.print()}>
            <Printer />
            Drucken / Als PDF speichern
          </Button>
        )}
      </div>

      {leer ? (
        <Leer
          icon={Award}
          titel={z.laeuft ? "Dein Zertifikat wartet auf die erste Stunde" : "In diesem Schuljahr gibt es nichts zu bestätigen"}
          text={
            z.laeuft
              ? "Sobald ein Termin vorbei ist und ihr beide „hat stattgefunden“ gemeldet habt, zählt er hier mit. Jede Stunde wächst dein Zertifikat."
              : "Für dieses Schuljahr sind keine abgeschlossenen Termine gespeichert."
          }
        >
          <Button asChild>
            <Link href="/sessions">
              <CalendarClock />
              Zu meinen Sessions
            </Link>
          </Button>
        </Leer>
      ) : (
        <AnimatePresence initial={false}>
          {/* Der Bogen neigt sich zur Maus (bewegung/neigung.ts). Eigener Rahmen dafür, weil Motion den Bogen selbst bewegt. */}
          <div key={z.schuljahr} data-neigung="" className="mx-auto w-full max-w-3xl rounded-card print:max-w-none">
            <Blatt z={z} name={vollerName(person)} klasse={person?.klasse} schule={schule.name} ort={schule.ort} heute={d.heute} />
          </div>
        </AnimatePresence>
      )}

      <div className="nicht-drucken mx-auto grid w-full max-w-3xl grid-cols-1 gap-3">
        {leer ? null : (
          <p className="text-center text-small text-muted-foreground">Im Druckfenster kannst du als Ziel „Als PDF speichern“ wählen. Die Datei bleibt auf deinem Gerät.</p>
        )}
        <Hinweis art="datenschutz" titel="Nach dem Schuljahr bleiben nur die Summen">
          <p>
            Am Ende des Schuljahres werden deine einzelnen Termine gelöscht. Fürs Zertifikat bleiben nur Stunden, Zahl der Termine und Fächer. Mit wem du gelernt hast, steht
            nirgends auf dem Zertifikat.
          </p>
        </Hinweis>
      </div>
    </div>
  )
}

// Feste Farben des Blatts (heller Bogen, auch im dunklen Design)
const tinte = "text-[#22303f]"
const leise = "text-[#5f637a]"

function Blatt({ z, name, klasse, schule, ort, heute }: { z: ZertifikatDaten; name: string; klasse?: string; schule: string; ort: string; heute: ISODatum }) {
  return (
    <motion.article
      data-buehne=""
      aria-label={`Bestätigung für das Schuljahr ${z.schuljahr}`}
      initial={{ opacity: 0, y: 14, rotateX: 9 }}
      animate={{ opacity: 1, y: 0, rotateX: 0 }}
      transition={{ type: "spring", stiffness: 220, damping: 24 }}
      style={{ transformPerspective: 1200 }}
      className={`relative w-full overflow-hidden rounded-card bg-[#fffdf8] p-2 [--glanz:rgb(245_158_11/0.17)] ${tinte} shadow-schwebend ring-1 ring-[#e6dcc6] [-webkit-print-color-adjust:exact] [print-color-adjust:exact] sm:p-3 print:break-inside-avoid print:rounded-none print:p-0 print:shadow-none print:ring-0`}
    >
      <div className="relative grid grid-cols-1 gap-5 overflow-hidden rounded-[14px] border-2 border-[#e6dcc6] px-4 py-8 text-center sm:gap-6 sm:px-12 sm:pt-10 sm:pb-14 print:gap-7 print:px-12 print:pt-12 print:pb-14">
        {/* Schmuck: Rauten in den Farben der CHS (wie im Logo der Schule) in zwei Ecken */}
        <Rauten className="-top-7 -right-7 sm:-top-10 sm:-right-10" />
        <Rauten className="-bottom-7 -left-7 rotate-180 sm:-bottom-10 sm:-left-10" />

        <div className="relative flex items-center justify-center gap-3">
          <AppLogo className="size-10 text-[#007987]" />
          <span className="text-left leading-tight">
            <span className="block font-heading text-h3">Nachhilfe</span>
            <span className={`text-small ${leise}`}>{schule} · Schülervertretung</span>
          </span>
        </div>

        <div className="relative grid grid-cols-1 gap-2">
          <p className={`text-label tracking-[0.18em] uppercase ${leise}`}>
            {z.laeuft ? "Zwischenstand" : "Bestätigung"} · Schuljahr {z.schuljahr}
          </p>
          <h2 className="font-heading text-[2rem] leading-[1.1] font-extrabold tracking-[-0.02em] sm:text-display print:text-display">Nachhilfe gegeben</h2>
          {/* Farbband der Schule unter dem Titel */}
          <span aria-hidden="true" className="mx-auto mt-1 flex h-1.5 w-28 overflow-hidden rounded-full">
            {["bg-[#008c9d]", "bg-[#e74131]", "bg-[#f59d15]", "bg-[#32435d]"].map((farbe) => (
              <span key={farbe} className={`flex-1 ${farbe}`} />
            ))}
          </span>
        </div>

        <p className="relative mx-auto max-w-lg text-body text-balance">
          Hiermit wird bestätigt, dass <b className="font-heading text-h3 break-words">{name}</b>
          {klasse ? ` (Klasse ${klasse})` : ""} im Schuljahr {z.schuljahr} an der {schule} Mitschülerinnen und Mitschülern Nachhilfe gegeben hat.
        </p>

        {z.faecher.length ? (
          <div className="relative grid grid-cols-1 gap-2">
            <p className={`text-label uppercase ${leise}`}>{z.faecher.length === 1 ? "Fach" : "Fächer"}</p>
            <ul className="flex flex-wrap justify-center gap-2">
              {z.faecher.map((f) => (
                <li key={f} className="rounded-[8px] border-2 border-[#e6dcc6] bg-white px-3 py-1 text-small font-bold">
                  {f}
                </li>
              ))}
            </ul>
          </div>
        ) : null}

        <dl className="relative mx-auto grid w-full max-w-lg grid-cols-2 gap-3">
          <div className="rounded-tile bg-[#dcdcf8] px-3 py-4 shadow-[inset_0_-4px_0_rgb(34_48_63/0.08)]">
            <dt className="text-label text-[#4a3f9f] uppercase">Stunden</dt>
            <dd className="font-heading text-[1.75rem] leading-tight font-extrabold tabular-nums sm:text-h1">{dauerText(z.minuten)}</dd>
          </div>
          <div className="rounded-tile bg-[#c7eedd] px-3 py-4 shadow-[inset_0_-4px_0_rgb(34_48_63/0.08)]">
            <dt className="text-label text-[#0f6b46] uppercase">Termine</dt>
            <dd className="font-heading text-[1.75rem] leading-tight font-extrabold tabular-nums sm:text-h1">{z.termine}</dd>
          </div>
        </dl>

        <p className={`relative mx-auto max-w-lg text-small text-balance ${leise}`}>
          Gezählt werden nur gebuchte Termine, die beide Seiten als „hat stattgefunden“ gemeldet haben (1 Stunde = 60 Minuten).
          {z.laeuft ? " Das Schuljahr läuft noch, die Zahlen wachsen weiter." : ""}
        </p>

        {/* Datum, Siegel, Unterschrift. Am Handy steht das Siegel oben, sonst zwischen den beiden */}
        <div className="relative mt-1 grid grid-cols-1 items-end gap-5 text-left text-small sm:grid-cols-[1fr_auto_1fr] sm:gap-6 print:mt-8 print:grid-cols-[1fr_auto_1fr] print:gap-6">
          <Siegel className="mx-auto h-32 w-[6.6rem] sm:order-2 sm:h-36 sm:w-[7.4rem] print:order-2 print:h-36 print:w-[7.4rem]" />
          <div className="sm:order-1 print:order-1">
            <p className="font-bold">
              {ort}, {datumOhneTag(heute)}
            </p>
            <p className={leise}>Ausstellungsdatum</p>
          </div>
          <div className="sm:order-3 print:order-3">
            <div className="mb-1 h-10 border-b-2 border-[#22303f]/50" />
            <p className={leise}>Schulverwaltung</p>
          </div>
        </div>

        <p className="relative mx-auto rounded-[8px] border-2 border-dashed border-[#22303f]/35 bg-white/70 px-3 py-1.5 text-xs font-bold">Design-Prototyp, kein gültiges Dokument</p>

        {/* Wasserzeichen quer über alles (liegt zuletzt, damit es auch über den Kacheln zu sehen ist): ein Muster, kein Schuldokument */}
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 flex items-center justify-center overflow-hidden select-none">
          <span className="rotate-[-24deg] font-heading text-[4.75rem] leading-none font-extrabold tracking-[0.12em] whitespace-nowrap text-[#22303f]/10 sm:text-[8.5rem] print:text-[9rem]">
            MUSTER
          </span>
        </div>
      </div>
    </motion.article>
  )
}

/** Vier Rauten wie im Logo der CHS, blass und halb aus der Ecke gerückt */
function Rauten({ className }: { className: string }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 120 120" className={`absolute size-24 opacity-35 sm:size-40 ${className}`}>
      {[
        ["#e74131", 60, 28],
        ["#008c9d", 92, 60],
        ["#f59d15", 28, 60],
        ["#32435d", 60, 92],
      ].map(([farbe, x, y]) => (
        <rect key={farbe} x={Number(x) - 19} y={Number(y) - 19} width="38" height="38" rx="4" fill={String(farbe)} transform={`rotate(45 ${x} ${y})`} />
      ))}
    </svg>
  )
}

// Rand des Siegels: 18 weiche Bögen um einen Kreis
const ZACKEN = Array.from({ length: 18 }, (_, i) => {
  const w = (i / 18) * Math.PI * 2
  return [Math.round((60 + Math.cos(w) * 47) * 10) / 10, Math.round((58 + Math.sin(w) * 47) * 10) / 10] as const
})

/** Siegel mit Bändern: „Schüler helfen Schülern“ rund um den Doktorhut. Springt beim Öffnen wie gestempelt auf. */
function Siegel({ className }: { className: string }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 120 146" className={`springt-auf overflow-visible ${className}`}>
      <path d="M36 88 22 142l18-9 11 13 12-52z" fill="#008c9d" />
      <path d="M84 88l14 54-18-9-11 13-12-52z" fill="#e74131" />
      <g fill="#f59d15">
        <circle cx="60" cy="58" r="49" />
        {ZACKEN.map(([x, y]) => (
          <circle key={`${x}-${y}`} cx={x} cy={y} r="8.4" />
        ))}
      </g>
      <circle cx="60" cy="58" r="44" fill="none" stroke="#fff" strokeOpacity="0.65" strokeWidth="1.6" />
      <circle cx="60" cy="58" r="27" fill="#fffdf8" />
      <path id="siegel-kreis" d="M60 91.500a33.5 33.5 0 1 1 .01 0" fill="none" />
      <text className="font-heading" fill="#3a2400" fontSize="9.2" fontWeight="800" letterSpacing="0.5">
        <textPath href="#siegel-kreis" startOffset="50%" textAnchor="middle">
          SCHÜLER HELFEN SCHÜLERN
        </textPath>
      </text>
      <GraduationCap x="42" y="40" width="36" height="36" color="#32435d" strokeWidth="1.8" />
    </svg>
  )
}
