"use client"

// Die echte App vor der Anmeldung (siehe lib/fassung.ts).
//
// Ohne Anmeldung offen sind nur die Seiten aus OFFENE_SEITEN (Datenschutz, Cookies, Impressum, verwendete Programme,
// Regeln). Sie erscheinen in einer schlichten Hülle ohne Menü. Jede andere Adresse zeigt die Anmeldeseite.
// Sobald es den Server gibt, lässt dieses Tor Angemeldete in die normale App-Hülle durch (Schritt B der Checkliste).

import type { ReactNode } from "react"
import Link from "next/link"
import { motion } from "motion/react"
import { LogIn, ShieldCheck } from "lucide-react"

import { AppLogo } from "@/components/app-logo"
import { ChsBand } from "@/components/dashboard/page-header"
import { Gucker, zuschauer } from "@/components/schild-figur"
import { Spruch } from "@/components/spruch"
import { Button } from "@/components/ui/button"
import { usePfad } from "@/hooks/use-pfad"
import { appConfig } from "@/lib/config"
import { OFFENE_SEITEN } from "@/lib/fassung"
import { footerLinks } from "@/lib/nav"
import { cn } from "@/lib/utils"

const rechtliches = [...footerLinks, { title: "Verwendete Programme", href: "/lizenzen" }]

function Rechtliches({ className }: { className?: string }) {
  return (
    <nav aria-label="Rechtliches" className={className}>
      {rechtliches.map((link) => (
        <Link key={link.href} href={link.href} className="inline-flex min-h-10 items-center rounded-[8px] px-2 underline-offset-2 hover:text-foreground hover:underline">
          {link.title}
        </Link>
      ))}
    </nav>
  )
}

export function EchtTor({ children }: { children: ReactNode }) {
  const pathname = usePfad()
  const offen = OFFENE_SEITEN.some((s) => pathname === s || pathname.startsWith(`${s}/`))
  return offen ? <OffeneHuelle>{children}</OffeneHuelle> : <Anmeldung />
}

/** Schlichte Hülle für die Seiten, die jede und jeder lesen darf: Logo, Inhalt, Fußzeile */
function OffeneHuelle({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-dvh flex-col">
      <a href="#inhalt" className="sr-only z-50 rounded-[10px] bg-marke px-4 py-2 font-bold text-primary-foreground focus:not-sr-only focus:fixed focus:top-3 focus:left-3">
        Zum Inhalt springen
      </a>
      <header className="border-b border-linie/80 bg-card">
        <div className="mx-auto flex h-16 w-full max-w-[1400px] items-center justify-between gap-4 px-4 md:px-rand">
          <Link href="/" className="-ml-2 flex items-center gap-2.5 rounded-[10px] px-2 py-1 font-heading text-h3 outline-none transition-colors hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50">
            <AppLogo className="size-9" />
            <span className="grid grid-cols-1 leading-tight">
              <span>{appConfig.appName}</span>
              <span className="text-xs font-normal text-muted-foreground">{appConfig.schoolName}</span>
            </span>
          </Link>
          <Button asChild variant="outline">
            <Link href="/">
              <LogIn />
              Zur Anmeldung
            </Link>
          </Button>
        </div>
      </header>
      <main id="inhalt" tabIndex={-1} className="mx-auto w-full max-w-[1400px] flex-1 px-4 py-6 outline-none md:px-rand md:py-gross">
        {children}
      </main>
      <footer className="mx-auto flex w-full max-w-[1400px] flex-col gap-2 px-4 pt-4 pb-8 text-small text-muted-foreground sm:flex-row sm:items-center sm:justify-between md:px-rand">
        <p>
          {appConfig.providedBy} · {appConfig.schoolName}
        </p>
        <Rechtliches className="-mx-2 flex flex-wrap" />
      </footer>
    </div>
  )
}

/** Anmeldeseite der echten App: Über die Karte schauen dieselben fünf Figuren wie auf der Startseite. Den Knopf verbindet Schritt B mit dem Schulkonto (Microsoft). */
export function Anmeldung() {
  // Gilt auch bei „weniger Bewegung“: Dann blendet Motion nur ein, ohne Verschieben (MotionProvider). Den Zielwert darf
  // man nie weglassen, denn vom Server kommt die Seite schon durchsichtig, und sie bliebe es dann für immer.
  const herein = (verzoegerung: number) => ({ initial: { opacity: 0, y: 14 }, animate: { opacity: 1, y: 0 }, transition: { duration: 0.45, delay: verzoegerung, ease: [0.22, 1, 0.36, 1] as const } })
  return (
    <main className="relative isolate flex min-h-dvh flex-col items-center justify-center gap-6 overflow-hidden px-5 pt-20 pb-8">
      <span aria-hidden="true" className="kariert absolute inset-0 -z-10" />
      <motion.div {...herein(0)} className="relative grid w-full max-w-md grid-cols-1 gap-6 rounded-band bg-card p-7 text-center shadow-weich ring-1 ring-linie/70 md:p-9">
        {/* Vor der Karte: Die Finger liegen über ihrer Kante */}
        <div aria-hidden="true" className="absolute inset-x-3 bottom-full z-10 flex justify-between text-[0.72rem] sm:inset-x-7 sm:text-[0.86rem]">
          {zuschauer.map((z, i) => (
            <Gucker key={z.id} config={z.config} nr={i} tief={z.tief} className={cn(i > 3 && "max-[359px]:hidden")} />
          ))}
        </div>
        <div className="grid grid-cols-1 justify-items-center gap-3">
          <motion.div initial={{ scale: 0.7, rotate: -8 }} animate={{ scale: 1, rotate: 0 }} transition={{ type: "spring", stiffness: 260, damping: 16, delay: 0.1 }}>
            <AppLogo className="size-20 drop-shadow-[0_6px_10px_rgb(34_48_63/0.18)]" />
          </motion.div>
          <ChsBand />
          <h1 className="font-heading text-h1">
            {appConfig.appName} <span className="block text-h3 font-semibold text-muted-foreground">{appConfig.schoolName}</span>
          </h1>
          <Spruch className="h-9 text-foreground" />
        </div>
        <motion.div {...herein(0.15)} className="grid grid-cols-1 gap-3">
          <p className="text-muted-foreground">Finde jemanden aus deiner Schule, der dir in einem Fach hilft. Oder hilf selbst.</p>
          <Button size="lg" disabled aria-describedby="anmeldung-hinweis" className="w-full max-[359px]:px-2 max-[359px]:text-small max-[359px]:[&_svg]:hidden">
            <LogIn />
            Mit dem Schulkonto anmelden
          </Button>
          <p id="anmeldung-hinweis" className="rounded-tile bg-butter/70 p-3 text-small">
            <b>Die Anmeldung wird gerade eingerichtet.</b> Sobald sie fertig ist, meldest du dich hier mit deinem Schulkonto an (dasselbe wie für Teams).
          </p>
          <p className="text-xs text-balance text-muted-foreground">
            <ShieldCheck className="mr-1.5 inline size-4 align-[-0.25em]" aria-hidden="true" />
            Keine Cookies zum Verfolgen, keine Werbung, keine fremden Dienste.
          </p>
        </motion.div>
      </motion.div>
      <motion.div {...herein(0.3)} className="grid grid-cols-1 justify-items-center gap-1 text-small text-muted-foreground">
        <p>{appConfig.providedBy}</p>
        <Rechtliches className="flex flex-wrap justify-center" />
      </motion.div>
    </main>
  )
}
