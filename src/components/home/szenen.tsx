"use client"

// ===== KI START: Szenen der Startseite (ganze Datei) =====
// „So geht's“ als drei kleine Bühnen mit den Figuren der App, verbunden durch Pfeile:
//  1. Tutor finden: ein Fächer aus Tutoren-Karten, darüber eine Lupe.
//  2. In Teams schreiben: du fragst, Jakob antwortet. Die beiden Sprechblasen sind die aus dem Logo.
//  3. Gemeinsam lernen: ihr beide hinter einem Tisch mit Buch, darüber geht ein Licht auf.
// Am Computer stehen die Bilder über dem Text, am Handy links daneben. Gemessen wird der Kasten, nicht das Fenster.
// Alles in den Bühnen ist in em gemessen: Die Schriftgröße der Bühne macht das ganze Bild größer oder kleiner.
// Reiner Schmuck, der Text daneben sagt dasselbe. Was sich unter der Maus bewegt, steht in globals.css („Szenen“).

import { ArrowDown, ArrowRight, Lightbulb } from "lucide-react"

import { AvatarFigure } from "@/components/avatar/avatar-figure"
import { pastell, type Pastell } from "@/components/ds"
import { Gucker } from "@/components/schild-figur"
import { avatarFor, hintergrundFarbe, type AvatarConfig } from "@/lib/avatar"
import { useAvatar } from "@/lib/prototype-store"
import { cn } from "@/lib/utils"

/** Wer in der Geschichte hilft: dieselbe Figur wie im Film der Begrüßung */
const JAKOB = avatarFor("jakob-wieser")

export type Szene = { titel: string; text: string; ton: Pastell; Bild: (p: { ich: AvatarConfig }) => React.ReactNode }

const schritte: Szene[] = [
  { titel: "Tutor finden", text: "Schau in der Übersicht, wer in deinem Fach hilft und wann die Person Zeit hat.", ton: "himmel", Bild: Finden },
  { titel: "In Teams schreiben", text: "Ein Knopf öffnet Teams mit der richtigen Person. Ihr macht euch den Termin selbst aus.", ton: "lila", Bild: Schreiben },
  { titel: "Gemeinsam lernen", text: "In der Schule oder online, so wie es für euch beide passt. Kostet nichts.", ton: "butter", Bild: Lernen },
]

export function SoGehts({ ich }: { ich: string }) {
  return <SzenenReihe titel="So geht's" ich={ich} szenen={schritte} />
}

/** Drei Schritte nebeneinander, jeder mit seiner Bühne. Auch auf der Startseite der Lehrpersonen (szenen-lehrer.tsx). */
export function SzenenReihe({ titel, ich, szenen }: { titel: string; ich: string; szenen: Szene[] }) {
  const config = useAvatar(ich)
  return (
    <section aria-labelledby="so-gehts" className="@container grid grid-cols-1 gap-4">
      <h2 id="so-gehts" className="font-heading text-h2">
        {titel}
      </h2>
      <ol className="grid grid-cols-1 gap-klein @2xl:grid-cols-3">
        {szenen.map((s, i) => (
          <li key={s.titel} className="relative">
            <div data-neigung="" data-szene="" className="flex h-full overflow-hidden rounded-card bg-card shadow-weich ring-1 ring-linie/70 @2xl:flex-col">
              <div
                aria-hidden="true"
                data-buehne=""
                className={cn(
                  "relative isolate flex w-[7.75rem] shrink-0 items-end justify-center overflow-hidden text-[0.67rem] [--ds-kaestchen:rgb(255_255_255/0.75)] @2xl:h-40 @2xl:w-full @2xl:text-[1rem] dark:[--ds-kaestchen:rgb(255_255_255/0.08)]",
                  pastell[s.ton]
                )}
              >
                <span className="kariert absolute inset-0 -z-10" />
                <span className="absolute top-2 left-2 z-10 flex size-6 items-center justify-center rounded-[9px] bg-card font-heading text-small font-extrabold text-marke shadow-klein @2xl:top-3 @2xl:left-3 @2xl:size-8 @2xl:text-base dark:text-marke-tief">{i + 1}</span>
                <span className="relative block h-[8.8em] w-[11em] shrink-0">
                  <s.Bild ich={config} />
                </span>
              </div>
              <div className="grid min-w-0 flex-1 grid-cols-1 content-center gap-1 p-4 @2xl:content-start @2xl:p-5">
                <h3 className="font-heading text-h3 text-balance max-[359px]:hyphens-auto [hyphenate-limit-chars:12_4_4]">{s.titel}</h3>
                <p className="text-small text-muted-foreground">{s.text}</p>
              </div>
            </div>
            {/* Der Weg zum nächsten Schritt: sitzt genau auf der Lücke zwischen zwei Karten */}
            {i < szenen.length - 1 ? (
              <span
                aria-hidden="true"
                className="springt-auf absolute -bottom-[1.625rem] left-[3.875rem] z-10 -ml-3.5 flex size-7 items-center justify-center rounded-[10px] bg-marke text-primary-foreground shadow-klein @2xl:top-16 @2xl:-right-[1.625rem] @2xl:bottom-auto @2xl:left-auto @2xl:ml-0 @2xl:size-8"
              >
                <ArrowDown className="size-4 @2xl:hidden" />
                <ArrowRight className="hidden size-4 @2xl:block" />
              </span>
            ) : null}
          </li>
        ))}
      </ol>
    </section>
  )
}

// ---------------------------------------------------------------------------
// 1. Tutor finden
// ---------------------------------------------------------------------------

const karten: { config: AvatarConfig; fach: string; ort: string }[] = [
  { config: avatarFor("anna-sabitzer"), fach: "bg-minze", ort: "top-[2.5em] left-[0.5em] -rotate-12" },
  { config: avatarFor("tobias-url"), fach: "bg-lila", ort: "top-[2.5em] right-[0.5em] rotate-12" },
  { config: JAKOB, fach: "bg-himmel", ort: "top-[1.25em] left-[3.4em]" },
]

function Finden() {
  return (
    <>
      {karten.map((k, i) => (
        <span key={k.ort} className={cn("absolute", k.ort)}>
          <span data-karte={i === 2 ? "gefunden" : ""} className="aufkleber flex h-[5.7em] w-[4.2em] flex-col gap-[0.35em] rounded-[0.7em] bg-card p-[0.4em] dark:bg-vertieft">
            <span className="block h-[3.1em] w-full overflow-hidden rounded-[0.45em]" style={{ background: hintergrundFarbe[k.config.hintergrund] }}>
              <AvatarFigure config={k.config} crop="kopf" className="mx-auto h-full" />
            </span>
            <span className="h-[0.4em] w-[2.6em] rounded-full bg-tinte/75 dark:bg-foreground/70" />
            <span className={cn("h-[0.62em] w-[2em] rounded-[0.25em]", k.fach)} />
          </span>
        </span>
      ))}
      <svg data-lupe="" viewBox="0 0 48 48" className="absolute right-[0.9em] bottom-[0.35em] size-[4.3em] drop-shadow-[0.12em_0.16em_0_rgb(34_48_63/0.25)]">
        <path d="M31 31 42 42" stroke="#22303f" strokeWidth="9" strokeLinecap="round" />
        <path d="M31.5 31.5 42 42" stroke="var(--chs-orange)" strokeWidth="5" strokeLinecap="round" />
        <circle cx="20" cy="20" r="14.5" fill="rgb(255 255 255 / 0.42)" stroke="#22303f" strokeWidth="3.4" />
        <path d="M11.5 19a9 9 0 0 1 7-8.2" fill="none" stroke="#fff" strokeWidth="2.6" strokeLinecap="round" />
      </svg>
    </>
  )
}

// ---------------------------------------------------------------------------
// 2. In Teams schreiben
// ---------------------------------------------------------------------------

function Schreiben({ ich }: { ich: AvatarConfig }) {
  return (
    <>
      <span data-nickt="" className="absolute -bottom-[0.5em] left-[-0.35em] block size-[6em]">
        <AvatarFigure config={{ ...ich, gesicht: "neugierig" }} crop="buste" className="size-full" />
      </span>
      <span data-nickt="" className="absolute right-[-0.35em] -bottom-[0.5em] block size-[6em]" style={{ "--nr": 1 } as React.CSSProperties}>
        <AvatarFigure config={JAKOB} crop="buste" className="size-full" />
      </span>
      <Blase nr={0} className="top-[0.4em] left-[2.35em] bg-card text-marke dark:bg-vertieft dark:text-marke-tief" spitze="left-[0.75em] fill-card dark:fill-vertieft">
        ?
      </Blase>
      <Blase nr={1} className="top-[1.3em] right-[1.45em] bg-cta text-auf-cta" spitze="right-[0.75em] -scale-x-100 fill-cta">
        !
      </Blase>
    </>
  )
}

/** Sprechblase wie im Logo. Die Spitze deckt den Rand der Blase ab, damit beide eine Form sind. */
function Blase({ nr, className, spitze, children }: { nr: number; className: string; spitze: string; children: string }) {
  return (
    <span data-blase="" className={cn("aufkleber absolute flex h-[2.7em] w-[3.5em] items-center justify-center rounded-[0.95em]", className)} style={{ "--nr": nr } as React.CSSProperties}>
      <span className="font-heading text-[1.75em] leading-none font-extrabold">{children}</span>
      <svg viewBox="0 0 16 13" className={cn("absolute top-[calc(100%-1px)] h-[0.8em] w-[1em] overflow-visible stroke-(--ds-kontur)", spitze)}>
        <path d="M1.5 0 3 11.5 14 0" strokeWidth="2" strokeLinejoin="round" />
      </svg>
    </span>
  )
}

// ---------------------------------------------------------------------------
// 3. Gemeinsam lernen
// ---------------------------------------------------------------------------

export function Lernen({ ich }: { ich: AvatarConfig }) {
  return (
    <>
      <span data-nickt="" className="absolute bottom-[2.1em] left-[-0.35em] text-[0.98em]">
        <Gucker config={ich} gesicht="lachend" />
      </span>
      <span data-nickt="" className="absolute right-[-0.35em] bottom-[2.1em] text-[0.98em]" style={{ "--nr": 1 } as React.CSSProperties}>
        <Gucker config={JAKOB} nr={1} />
      </span>
      {/* Der Tisch: Die Hände liegen auf seiner Kante, darum steht er im Dokument davor */}
      <span className="aufkleber absolute inset-x-[-0.6em] -bottom-[1em] -z-10 h-[3.1em] rounded-[0.7em] bg-[#f3b877] dark:bg-[#8a5a2b]" />
      <svg viewBox="0 0 64 38" className="absolute bottom-[0.45em] left-1/2 h-[2.6em] w-[4.4em] -translate-x-1/2 overflow-visible">
        <path d="M3 9v24c9-2.6 21-2.6 29 2 8-4.6 20-4.6 29-2V9" fill="var(--chs-tuerkis)" stroke="#22303f" strokeWidth="2.2" strokeLinejoin="round" />
        <path d="M32 9C25 3.6 14 3.2 5.5 5.500v23C14 26.5 25 27 32 32z" fill="#fff" stroke="#22303f" strokeWidth="2" strokeLinejoin="round" />
        <path d="M32 9c7-5.4 18-5.8 26.5-3.500v23C50 26.5 39 27 32 32z" fill="#fff" stroke="#22303f" strokeWidth="2" strokeLinejoin="round" />
        <path d="M11 12.500c5-.8 10-.4 15 1.500M11 18c5-.8 10-.4 15 1.500M38 14c5-1.9 10-2.3 15-1.500M38 19.500c3-1.2 6-1.7 9-1.7" fill="none" stroke="#9aa9b8" strokeWidth="2" strokeLinecap="round" />
        <path data-blatt="" d="M32 9c7-5.4 18-5.8 26.5-3.500v23C50 26.5 39 27 32 32z" fill="#eef4f8" stroke="#22303f" strokeWidth="2" strokeLinejoin="round" />
      </svg>
      <span data-idee="" className="aufkleber absolute top-[0.5em] left-1/2 -ml-[1.05em] flex size-[2.1em] items-center justify-center rounded-[0.65em] bg-card text-auf-butter dark:bg-vertieft">
        <Lightbulb className="size-[1.25em]" />
      </span>
    </>
  )
}
// ===== KI ENDE: Szenen der Startseite =====
