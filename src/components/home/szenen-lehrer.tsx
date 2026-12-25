"use client"

// ===== KI START: Szenen für Lehrpersonen (ganze Datei) =====
// Dieselben Bühnen wie „So geht's“ auf der Startseite der Schülerinnen und Schüler (szenen.tsx), mit den drei Schritten,
// die eine Lehrperson kennen soll: Schüler helfen Schülern, sie unterschreibt ein Blatt, die Schülervertretung gibt frei.
// Lehrpersonen werden mit „Sie“ angesprochen.

import { Check, ShieldCheck } from "lucide-react"

import { Lernen, SzenenReihe, type Szene } from "@/components/home/szenen"
import { Gucker, SchildFigur } from "@/components/schild-figur"
import { avatarFor, type AvatarConfig } from "@/lib/avatar"

const ANNA = avatarFor("anna-sabitzer")
const MARLENE = avatarFor("marlene-hauser")

const schritte: Szene[] = [
  { titel: "Schüler helfen Schülern", text: "Schülerinnen und Schüler ab der 3. Klasse geben Jüngeren Nachhilfe in Fächern, die sie selbst gut können.", ton: "butter", Bild: () => <Lernen ich={ANNA} /> },
  {
    titel: "Sie bestätigen mit Ihrer Unterschrift",
    text: "Wer Nachhilfe geben möchte, nennt Sie auf einem Blatt. Sie kreuzen das Fach an und unterschreiben, gleich hier in der App oder auf dem ausgedruckten Blatt.",
    ton: "himmel",
    Bild: Unterschreiben,
  },
  {
    titel: "Die Schülervertretung gibt frei",
    text: "Das unterschriebene Blatt wird hochgeladen, die Schülervertretung prüft es. Termine machen sich die Schülerinnen und Schüler selbst über Teams aus.",
    ton: "minze",
    Bild: Freigeben,
  },
]

export function SoGehtsLehrer({ ich }: { ich: string }) {
  return <SzenenReihe titel="So funktioniert die Nachhilfe an der CHS" ich={ich} szenen={schritte} />
}

/** Die Lehrperson schaut über das Blatt. Unter der Maus schreibt der Stift ihre Unterschrift noch einmal. */
function Unterschreiben({ ich }: { ich: AvatarConfig }) {
  return (
    <>
      <span data-nickt="" className="absolute bottom-[4.35em] left-1/2 -translate-x-1/2">
        <span className="block text-[0.84em]">
          <Gucker config={ich} gesicht="lachend" />
        </span>
      </span>
      <span className="aufkleber absolute -bottom-[0.9em] left-1/2 h-[5.25em] w-[7.8em] -translate-x-1/2 rounded-[0.55em] bg-card dark:bg-vertieft">
        <span className="absolute top-[0.65em] left-[0.8em] h-[0.42em] w-[3em] rounded-full bg-tinte/75 dark:bg-foreground/70" />
        <span className="absolute top-[1.38em] left-[0.8em] flex size-[0.95em] items-center justify-center rounded-[0.24em] bg-gut text-white">
          <Check className="size-[0.7em]" strokeWidth={4} />
        </span>
        <span className="absolute top-[1.66em] left-[2.1em] h-[0.38em] w-[2.3em] rounded-full bg-tinte/30 dark:bg-foreground/35" />
        <span className="absolute right-[0.8em] bottom-[1.35em] left-[0.8em] h-[0.12em] rounded-full bg-tinte/35 dark:bg-foreground/40" />
        <svg viewBox="0 0 60 20" className="absolute bottom-[1.25em] left-[1em] h-[1.45em] w-[4.65em] overflow-visible">
          <path data-unterschrift="" pathLength={1} d="M2 14C6 5 9 1 10.500 3s-6 12-3 13 7-9 10-9-2 8 1 8 5-6 8-6-1 7 3 6 4-8 7-7 0 7 4 6 6-5 15-6" fill="none" stroke="var(--ds-primaer)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </span>
      <svg data-stift="" viewBox="0 0 48 48" className="absolute right-[1.25em] bottom-[0.55em] size-[3.7em] overflow-visible drop-shadow-[0.1em_0.14em_0_rgb(34_48_63/0.22)]">
        <path d="M4 44l3.500-11.500 8 8z" fill="#fde3bd" stroke="#22303f" strokeWidth="2.6" strokeLinejoin="round" />
        <path d="M7.500 32.500 31 9l8 8-23.500 23.500z" fill="var(--chs-orange)" stroke="#22303f" strokeWidth="2.6" strokeLinejoin="round" />
        <path d="M31 9l4.200-4.200a3 3 0 0 1 4.200 0l3.800 3.800a3 3 0 0 1 0 4.200L39 17z" fill="var(--chs-rot)" stroke="#22303f" strokeWidth="2.6" strokeLinejoin="round" />
      </svg>
    </>
  )
}

/** Die Schülervertretung hält das Schild hoch. Unter der Maus springt das Häkchen auf. */
function Freigeben() {
  return (
    <>
      <span className="absolute -bottom-[0.1em] left-1/2 -translate-x-1/2">
        <SchildFigur config={MARLENE} icon={ShieldCheck} farbe="butter" gesicht="lachend" className="text-[0.95em]" />
      </span>
      <span data-idee="" className="aufkleber absolute right-[0.7em] bottom-[2.5em] flex size-[2.1em] items-center justify-center rounded-[0.65em] bg-gut text-white">
        <Check className="size-[1.3em]" strokeWidth={3.2} />
      </span>
    </>
  )
}
// ===== KI ENDE: Szenen für Lehrpersonen =====
