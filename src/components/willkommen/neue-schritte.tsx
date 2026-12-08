"use client"

// ===== KI START: Schritte 2 bis 4 der Begrüßung (ganze Datei) =====
// 2. So geht's: drei Karten, die nacheinander hereinfallen: Tutor finden, in Teams schreiben, gemeinsam lernen.
//    Die mittlere zeigt eine kleine Teams-Unterhaltung, deren Nachrichten nacheinander „getippt“ werden.
// 3. Selbst helfen: ein Blatt Papier, auf dem sich ein Fach ankreuzt und die Unterschrift von selbst schreibt,
//    danach drückt die Schülervertretung ihren Stempel „Freigegeben“ darauf. Erklärt Tutor werden in einem Bild.
// 4. Als App: Die Seite auf den Startbildschirm legen, mit der Anleitung für genau dieses Gerät. Freiwillig:
//    „Weiter“ überspringt es einfach.
// „Weniger Bewegung“: Alles steht sofort da, nichts fällt, schreibt oder stempelt.

import { motion } from "motion/react"
import { BookOpen, GraduationCap, MessagesSquare, Search, Smartphone } from "lucide-react"

import { InstallAnleitung } from "@/components/installieren/anleitung"
import { PersonAvatar } from "@/components/person-avatar"
import { spalten, Titel } from "@/components/willkommen/teile"
import { cn } from "@/lib/utils"

const FEDER = { type: "spring", stiffness: 260, damping: 22 } as const

// ---------------------------------------------------------------------------
// 2. So geht's
// ---------------------------------------------------------------------------

const gespraech = [
  { ich: true, text: "Hi Jakob! Hast du Zeit für Mathe? 🙂" },
  { ich: false, text: "Klar! Dienstag nach der 6. in der Bibliothek?" },
  { ich: true, text: "Perfekt, danke!" },
]

export function SoGehts({ schritt, reduce, fokus }: { schritt: number; reduce: boolean; fokus: boolean }) {
  const karte = (i: number, drehung: number) => ({
    initial: reduce ? false : { opacity: 0, y: -40, rotate: drehung * 3 },
    animate: { opacity: 1, y: 0, rotate: drehung },
    transition: { ...FEDER, delay: reduce ? 0 : 0.15 + i * 0.22 },
  })

  return (
    <div className={cn(spalten, "gap-6 pt-4 lg:gap-14 lg:pt-0")}>
      <div className="lg:max-w-sm">
        <Titel schritt={schritt} fokus={fokus}>
          Drei Schritte zur <span className="text-[#1d5a8a]">Nachhilfe</span>.
        </Titel>
        <p className="mt-3 max-w-xl text-body text-pretty text-tinte/80">Kein Formular, keine Wartezeit: Du suchst dir jemanden aus und schreibst die Person einfach in Teams an. Kostet nichts.</p>
      </div>

      <ol className="relative grid w-full flex-1 grid-cols-1 content-center gap-3 lg:max-w-md">
        <motion.li {...karte(0, -1.5)} className="flex items-center gap-3 rounded-[20px] bg-white p-4 shadow-[0_14px_30px_rgb(29_90_138/0.14)] ring-1 ring-tinte/5">
          <span className="flex size-11 shrink-0 items-center justify-center rounded-[14px] bg-himmel text-[#1d5a8a]">
            <Search className="size-5" aria-hidden="true" />
          </span>
          <div className="min-w-0 flex-1">
            <p className="font-heading text-h3">1. Tutor finden</p>
            <p className="text-small text-tinte/70">Wer hilft in deinem Fach, und wann?</p>
          </div>
          <span className="flex shrink-0 items-center gap-2 rounded-[14px] bg-vertieft py-1.5 pr-3 pl-1.5">
            <PersonAvatar id="jakob-wieser" size="sm" />
            <span className="text-xs leading-tight font-bold">
              Jakob
              <span className="block font-medium text-tinte/60">Mathe</span>
            </span>
          </span>
        </motion.li>

        <motion.li {...karte(1, 1)} className="grid grid-cols-1 gap-3 rounded-[20px] bg-white p-4 shadow-[0_14px_30px_rgb(29_90_138/0.14)] ring-1 ring-tinte/5">
          <div className="flex items-center gap-3">
            <span className="flex size-11 shrink-0 items-center justify-center rounded-[14px] bg-lila text-marke-tief">
              <MessagesSquare className="size-5" aria-hidden="true" />
            </span>
            <div>
              <p className="font-heading text-h3">2. In Teams schreiben</p>
              <p className="text-small text-tinte/70">Ein Knopf öffnet den richtigen Chat.</p>
            </div>
          </div>
          <div className="grid min-h-[6.75rem] grid-cols-1 content-start gap-1.5 rounded-[14px] bg-vertieft/70 p-2.5" aria-hidden="true">
            {/* Die Nachrichten erscheinen nacheinander (bei weniger Bewegung stehen sofort alle da). Der Verzug steckt in der
                Animation selbst, nicht in einem Zeitgeber: So stimmt es auch beim direkten Aufruf des Schritts. */}
            {gespraech.map((n, i) => (
              <motion.p
                key={n.text}
                initial={reduce ? false : { opacity: 0, y: 6, scale: 0.96 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                transition={{ type: "spring", stiffness: 420, damping: 26, delay: reduce ? 0 : 1.1 + i * 0.9 }}
                className={cn("w-fit max-w-[85%] rounded-[12px] px-2.5 py-1.5 text-xs font-semibold", n.ich ? "justify-self-end rounded-br-[4px] bg-marke text-white" : "rounded-bl-[4px] bg-white")}
              >
                {n.text}
              </motion.p>
            ))}
          </div>
          <p className="sr-only">Beispiel: Du schreibst „Hi Jakob! Hast du Zeit für Mathe?“, Jakob schlägt Dienstag in der Bibliothek vor.</p>
        </motion.li>

        <motion.li {...karte(2, -1)} className="flex items-center gap-3 rounded-[20px] bg-white p-4 shadow-[0_14px_30px_rgb(29_90_138/0.14)] ring-1 ring-tinte/5">
          <span className="flex size-11 shrink-0 items-center justify-center rounded-[14px] bg-butter text-[#7a5a00]">
            <BookOpen className="size-5" aria-hidden="true" />
          </span>
          <div className="min-w-0 flex-1">
            <p className="font-heading text-h3">3. Gemeinsam lernen</p>
            <p className="text-small text-tinte/70">In der Schule oder online, wie es euch passt.</p>
          </div>
          <span className="flex shrink-0 -space-x-2">
            <PersonAvatar id="lena-moser" size="sm" className="ring-2 ring-white" />
            <PersonAvatar id="jakob-wieser" size="sm" className="ring-2 ring-white" />
          </span>
        </motion.li>
      </ol>
    </div>
  )
}

// ---------------------------------------------------------------------------
// 3. Selbst helfen (Tutor werden)
// ---------------------------------------------------------------------------

export function SelbstHelfen({ schritt, reduce, fokus, abStufe, name }: { schritt: number; reduce: boolean; fokus: boolean; abStufe: number; name: string }) {
  const zeichnen = (verzug: number, dauer = 0.5) => (reduce ? {} : { initial: { pathLength: 0 }, animate: { pathLength: 1 }, transition: { duration: dauer, delay: verzug, ease: "easeOut" as const } })
  return (
    <div className={cn(spalten, "gap-6 pt-4 lg:gap-14 lg:pt-0")}>
      <div className="lg:max-w-sm">
        <Titel schritt={schritt} fokus={fokus}>
          Gut in einem Fach? <span className="text-[#935600]">Hilf mit!</span>
        </Titel>
        <p className="mt-3 max-w-xl text-body text-pretty text-tinte/80">
          Ab der <b>{abStufe}. Klasse</b> kannst du selbst Tutorin oder Tutor werden. Deine Lehrperson bestätigt mit einer Unterschrift, dass du das Fach kannst. Dann gibt dich die
          Schülervertretung frei.
        </p>
        <ol className="mt-4 grid grid-cols-1 gap-1.5 text-small font-semibold text-tinte/85">
          {["Fächer wählen (wird automatisch gespeichert)", "Lehrperson unterschreibt, in der App oder auf Papier", "Senden, die SV gibt dich frei"].map((t, i) => (
            <li key={t} className="flex items-center gap-2.5">
              <span className="flex size-6 shrink-0 items-center justify-center rounded-[8px] bg-white font-heading text-xs font-extrabold text-[#935600]">{i + 1}</span>
              {t}
            </li>
          ))}
        </ol>
      </div>

      <div className="relative grid w-full flex-1 place-items-center py-2 lg:max-w-md" aria-hidden="true">
        <motion.div
          initial={reduce ? false : { opacity: 0, y: 30, rotate: -8 }}
          animate={{ opacity: 1, y: 0, rotate: -3 }}
          transition={{ ...FEDER, delay: reduce ? 0 : 0.15 }}
          className="relative w-[min(17rem,70vw)] rounded-[10px] bg-white p-5 shadow-[0_22px_44px_rgb(147_86_0/0.2)] ring-1 ring-tinte/8"
        >
          {/* Farbband der Schule */}
          <span className="absolute inset-x-0 top-0 flex h-1.5 overflow-hidden rounded-t-[10px]">
            <span className="flex-1 bg-[#008c9d]" />
            <span className="flex-1 bg-[#e74131]" />
            <span className="flex-1 bg-[#f59d15]" />
            <span className="flex-1 bg-[#32435d]" />
          </span>
          <p className="text-[0.65rem] font-bold tracking-wide text-tinte/55 uppercase">Nachhilfe CHS Villach</p>
          <p className="mt-1 font-heading text-[1.05rem] leading-tight font-extrabold">Bestätigung der Lehrperson</p>
          <p className="mt-2 text-xs text-tinte/70">{name}</p>

          <div className="mt-3 grid grid-cols-1 gap-2">
            {["Mathematik", "Rechnungswesen"].map((fach, i) => (
              <div key={fach} className="flex items-center gap-2.5 text-small font-semibold">
                <svg viewBox="0 0 20 20" className="size-5 shrink-0">
                  <rect x="1.5" y="1.5" width="17" height="17" rx="3" fill="none" stroke="#22303f" strokeWidth="1.8" />
                  <motion.path d="M5 10.5l3.4 3.6L15 6.5" fill="none" stroke="#008c9d" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" {...zeichnen(0.9 + i * 0.35, 0.3)} />
                </svg>
                {fach}
              </div>
            ))}
          </div>

          <div className="mt-5">
            <svg viewBox="0 0 220 44" className="w-full">
              <motion.path
                d="M8 32c12-22 22-26 25-10s9 16 20-4 18-16 21 2 11 13 24-6 24-9 32 8 22 5 44-6 30-6 38 2"
                fill="none"
                stroke="#1d3f8f"
                strokeWidth="2.4"
                strokeLinecap="round"
                {...zeichnen(1.7, 1.1)}
              />
              <line x1="4" y1="40" x2="216" y2="40" stroke="#22303f" strokeWidth="1.2" />
            </svg>
            <p className="text-[0.65rem] text-tinte/55">Unterschrift der Lehrperson</p>
          </div>

          {/* Stempel der Schülervertretung */}
          <motion.span
            initial={reduce ? false : { opacity: 0, scale: 2.2, rotate: -24 }}
            animate={{ opacity: 1, scale: 1, rotate: -12 }}
            transition={{ type: "spring", stiffness: 500, damping: 18, delay: reduce ? 0 : 3 }}
            className="absolute right-3 bottom-14 rounded-[8px] border-[3px] border-[#17804d] px-2.5 py-1 font-heading text-small font-extrabold tracking-wide text-[#17804d] uppercase"
          >
            Freigegeben · SV
          </motion.span>
        </motion.div>

        <motion.span
          initial={reduce ? false : { opacity: 0, scale: 0.6 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ ...FEDER, delay: reduce ? 0 : 0.5 }}
          className="absolute top-0 right-2 flex size-14 items-center justify-center rounded-[18px] bg-[#f59d15] text-tinte shadow-[0_5px_0_rgb(147_86_0/0.45)] lg:right-6"
        >
          <GraduationCap className="size-7" />
        </motion.span>
      </div>
    </div>
  )
}

// ---------------------------------------------------------------------------
// 4. Als App installieren (freiwillig)
// ---------------------------------------------------------------------------

export function AlsApp({ schritt, fokus }: { schritt: number; fokus: boolean }) {
  return (
    <div className={cn(spalten, "gap-6 pt-4 lg:gap-14 lg:pt-0")}>
      <div className="lg:max-w-sm">
        <Titel schritt={schritt} fokus={fokus}>
          Wie eine <span className="text-[#3b3aa6]">echte App</span>.
        </Titel>
        <p className="mt-3 max-w-xl text-body text-pretty text-tinte/80">
          Du kannst die Seite auf deinen Startbildschirm legen, ganz ohne App Store. Dann öffnest du sie mit einem Tipp. <b>Musst du aber nicht:</b> Mit „Weiter“ geht es einfach weiter.
        </p>
        <p className="mt-3 flex items-center gap-2 text-small font-semibold text-tinte/70">
          <Smartphone className="size-4 shrink-0" aria-hidden="true" />
          Später findest du die Anleitung im Menü oben rechts.
        </p>
      </div>
      <div className="w-full rounded-[24px] bg-white/85 p-4 shadow-[0_18px_40px_rgb(59_58_166/0.12)] ring-1 ring-tinte/5 sm:p-5 lg:max-w-lg">
        <InstallAnleitung kompakt />
      </div>
    </div>
  )
}
// ===== KI ENDE: Schritte 2 bis 4 der Begrüßung (ganze Datei) =====
