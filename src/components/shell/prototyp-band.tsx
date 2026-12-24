"use client"

import Link from "next/link"
import { useTheme } from "next-themes"
import { FlaskConical, Moon, Palette, Sun, UserRoundX, UsersRound } from "lucide-react"
import { useEffect, useRef, useState } from "react"

import { Rueckfrage } from "@/components/bausteine"
import { kreisWechsel } from "@/components/bewegung/kreis-wechsel"
import { SymbolWechsel } from "@/components/bewegung/symbol-wechsel"
import { useAnsicht } from "@/components/shell/use-ansicht"
import { beispieldatenSetzen, einstellungenSpeichern } from "@/lib/aktionen"
import { einstellungenStandard } from "@/lib/beispiel"
import { passendeVorlage, vorlageAnwenden, vorlagen } from "@/lib/design-vorlagen"
import { ECHT } from "@/lib/fassung"
import { useBereit } from "@/lib/prototype-store"

const knopf =
  "relative inline-flex h-8 items-center gap-1.5 rounded-[8px] bg-card/80 px-2 font-bold sm:px-2.5 text-foreground ring-1 ring-linie outline-none transition-[background-color,scale] before:absolute before:-inset-y-1.5 before:inset-x-0 before:content-[''] hover:bg-card active:scale-[0.97] focus-visible:ring-3 focus-visible:ring-ring/50"

/**
 * Schmales Band unter der Kopfzeile: Auf jeder Seite steht, dass dies ein Prototyp mit erfundenen
 * Personen ist und als wen man die App gerade sieht (Testperson, kein echtes Konto).
 * Zum Ausprobieren (z. B. für die Schülervertretung) stehen rechts drei Knöpfe. Auf jedem steht, was er macht:
 *  „Design“ springt mit jedem Klick zum nächsten Design (Standard, CHS-Zweige, Klassik …), „Hell/Dunkel“ wechselt den Modus,
 *  „Mit/Ohne Beispiele(n)“ blendet die erfundenen Schülerinnen, Tutoren und Termine ein oder aus (die öffentliche Vorschau
 *  startet ohne, wie am ersten Tag). Beim Umschalten gehen eigene Änderungen verloren, nur der eigene Name bleibt.
 * Alles gilt nur auf diesem Gerät. Dieselben Designs stellt die Verwaltung unter Einstellungen → Erscheinungsbild ein.
 * Der Knopf zeigt den Namen des Designs; eine Meldung gibt es bewusst nicht (sie läge beim Durchschalten über dem Knopf).
 * Andere Meldungen (z. B. „Gespeichert“) rücken unter das Band: Es meldet seine
 * Unterkante als --meldung-oben am <html>, die Meldungen (Toaster in app/layout.tsx) richten sich danach.
 * Dasselbe gilt für Leisten, die unter der Kopfzeile kleben (Sprungmarken auf „Profil & Privatsphäre“): Sie tragen
 * `data-meldung-darunter`. Das gilt auch in der echten App, in der es das Band nicht gibt.
 */
export function PrototypBand() {
  const { persona, daten: d, bereich } = useAnsicht()
  const bereit = useBereit()
  const { resolvedTheme, setTheme } = useTheme()
  // Ansage für Vorlese-Programme nach einem Wechsel (eine Meldung oben würde den Knopf beim schnellen Durchschalten verdecken)
  const [ansage, setAnsage] = useState("")
  const [beispielFrage, setBeispielFrage] = useState(false)
  const band = useRef<HTMLElement>(null)

  // Meldungen sollen die Schalter nicht verdecken: Solange das Band unter der Kopfzeile zu sehen ist, beginnen sie
  // knapp darunter. Ebenso unter jeder Leiste, die gerade unter der Kopfzeile klebt (data-meldung-darunter).
  // Ist beides weg, gilt wieder der normale Abstand.
  useEffect(() => {
    const el = band.current
    const html = document.documentElement
    let bild = 0
    const messen = () => {
      bild = 0
      const kopf = document.querySelector("header")?.getBoundingClientRect().bottom ?? 0
      let unten = el?.getBoundingClientRect().bottom ?? 0
      for (const leiste of document.querySelectorAll("[data-meldung-darunter]")) {
        const r = leiste.getBoundingClientRect()
        // Nur was wirklich oben klebt: Weiter unten auf der Seite steht die Leiste den Meldungen nicht im Weg
        if (r.height && r.top < kopf + 24 && r.bottom > kopf) unten = Math.max(unten, r.bottom)
      }
      if (unten > kopf) html.style.setProperty("--meldung-oben", `${Math.round(unten) + 12}px`)
      else html.style.removeProperty("--meldung-oben")
    }
    const planen = () => {
      if (!bild) bild = requestAnimationFrame(messen)
    }
    messen()
    const groesse = new ResizeObserver(planen)
    if (el) groesse.observe(el)
    window.addEventListener("resize", planen)
    document.addEventListener("scroll", planen, { passive: true, capture: true })
    return () => {
      if (bild) cancelAnimationFrame(bild)
      groesse.disconnect()
      window.removeEventListener("resize", planen)
      document.removeEventListener("scroll", planen, { capture: true })
      html.style.removeProperty("--meldung-oben")
    }
  }, [])

  // Die echte App hat keine Testpersonen und ist kein Prototyp mehr
  if (ECHT) return null

  const basis = einstellungenStandard.aussehen
  const jetzt = passendeVorlage(d.einstellungen.aussehen, basis)
  const aktuell = vorlagen.find((v) => v.id === jetzt?.id)
  const nr = aktuell ? vorlagen.indexOf(aktuell) : -1
  const naechste = vorlagen[(nr + 1) % vorlagen.length]
  const dunkel = bereit && resolvedTheme === "dark"

  // Das neue Aussehen breitet sich als Kreis aus dem gedrückten Knopf aus
  function designWechseln(e: React.MouseEvent<HTMLButtonElement>) {
    kreisWechsel(e.currentTarget, () => einstellungenSpeichern({ aussehen: vorlageAnwenden(naechste, false, basis) }))
    setAnsage(`Design: ${naechste.name}. ${naechste.text}.`)
  }

  return (
    // Eigener Bereich für Vorlese-Programme (sonst stünde der Hinweis außerhalb aller Bereiche der Seite)
    <aside ref={band} aria-label="Hinweis zum Prototyp" className="nicht-drucken border-b border-linie/80 bg-butter/50 px-4 py-1.5 text-xs text-foreground md:px-rand dark:bg-butter/40">
      <div className="mx-auto flex max-w-[1400px] flex-wrap items-center justify-between gap-x-4 gap-y-1.5">
        {/* Ein fließender Satz (kein Raster): So bleibt das Band ein bis zwei Zeilen hoch, und „Mehr dazu“ steht nie allein */}
        <p className="min-w-0 flex-[1_1_22rem] text-pretty">
          <FlaskConical className="mr-1.5 inline size-3.5 align-[-0.15em]" aria-hidden="true" />
          <span className="font-bold">Design-Prototyp</span>{" "}
          {/* Am Handy kurz (sonst wäre das Band fünf Zeilen hoch), ab sm der ganze Satz */}
          <span className="text-foreground/80 sm:hidden">
            Testperson <b>{persona.name}</b>.
          </span>{" "}
          <span className="hidden text-foreground/80 sm:inline">
            Alle Personen sind erfunden, nichts verlässt dein Gerät. Du siehst die App als Testperson <b>{persona.name}</b> ({persona.rolleLabel}).
          </span>{" "}
          {/* Im Plattform-Bereich gilt immer das Standard-Aussehen (shell/erscheinungsbild.tsx): Das steht dann dabei */}
          {bereit && bereich === "plattform" ? <span className="text-foreground/80">Das Design gilt für die Seiten der Schule. </span> : null}
          <Link
            href="/datenschutz"
            className="relative rounded-[4px] font-bold whitespace-nowrap underline underline-offset-2 outline-none transition-colors before:absolute before:-inset-x-2 before:-inset-y-3 before:content-[''] hover:text-marke-tief hover:decoration-2 focus-visible:ring-2 focus-visible:ring-ring"
          >
            Mehr dazu
          </Link>
        </p>
        {bereit ? (
          <div className="flex min-w-0 flex-wrap items-center gap-1 sm:gap-1.5" role="group" aria-label="Aussehen ausprobieren">
            <button type="button" onClick={designWechseln} className={knopf} data-tipp={`Nächstes Design: ${naechste.name}`} aria-label={`Design: ${aktuell?.name ?? "eigenes"}. Klicken für das nächste Design: ${naechste.name}`}>
              <Palette className="size-3.5 shrink-0 text-marke" aria-hidden="true" />
              Design: {aktuell?.name ?? "eigenes"}
              <span className="hidden font-normal text-foreground/90 tabular-nums sm:inline" aria-hidden="true">
                {nr + 1}/{vorlagen.length}
              </span>
            </button>
            <button
              type="button"
              onClick={() => setBeispielFrage(true)}
              className={knopf}
              data-tipp={d.plattform.beispieldaten ? "Erfundene Personen ausblenden" : "Erfundene Personen einblenden"}
            >
              {/* Wie bei „Dunkel“ und „Hell“ daneben: Da steht, was man nach dem Drücken bekommt */}
              <SymbolWechsel icon={d.plattform.beispieldaten ? UserRoundX : UsersRound} className="size-3.5 text-marke" />
              {d.plattform.beispieldaten ? "Ohne Beispiele" : "Mit Beispielen"}
            </button>
            <button type="button" onClick={(e) => kreisWechsel(e.currentTarget, () => setTheme(dunkel ? "light" : "dark"))} className={knopf} aria-label={dunkel ? "Zum hellen Modus wechseln" : "Zum dunklen Modus wechseln"}>
              <SymbolWechsel icon={dunkel ? Sun : Moon} className="size-3.5" />
              {/* Am Handy nur Sonne oder Mond (der Name steht im aria-label), sonst passen die drei Schalter nicht in eine Zeile */}
              <span className="hidden sm:inline">{dunkel ? "Hell" : "Dunkel"}</span>
            </button>
          </div>
        ) : null}
        <p className="sr-only" aria-live="polite">
          {ansage}
        </p>
        <Rueckfrage
          open={beispielFrage}
          onOpenChange={setBeispielFrage}
          titel={d.plattform.beispieldaten ? "Beispiele ausblenden?" : "Beispiele einblenden?"}
          text={
            (d.plattform.beispieldaten
              ? "Dann gibt es nur noch die Testpersonen, so sieht die App am ersten Tag aus."
              : "Dann zeigt die App erfundene Schülerinnen, Tutoren, Termine und Anmeldungen zum Ausprobieren.") +
            " Was du auf diesem Gerät schon ausprobiert hast, wird dabei zurückgesetzt. Dein Name bleibt."
          }
          bestaetigen={d.plattform.beispieldaten ? "Ausblenden" : "Einblenden"}
          onBestaetigen={() => {
            beispieldatenSetzen(!d.plattform.beispieldaten)
            setAnsage(d.plattform.beispieldaten ? "Beispiele ausgeblendet" : "Beispiele eingeblendet")
          }}
        />
      </div>
    </aside>
  )
}
