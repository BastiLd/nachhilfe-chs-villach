"use client"

// ===== KI START: Neuigkeiten auf der Startseite und Meldung beim Öffnen (ganze Datei) =====
// Zwei kleine Teile, damit eine Neuigkeit auch wirklich ankommt:
//
//  1. <NeuigkeitenStart />: auf der Startseite die neuesten Neuigkeiten (ungelesene und alles aus den letzten
//     14 Tagen, höchstens zwei). „Wichtig“ steht mit Farbband da. Gibt es nichts Aktuelles, steht dort nichts.
//  2. <NeuigkeitenMelder />: Gibt es eine ungelesene Neuigkeit, steht unter der Kopfzeile eine schmale Leiste mit
//     „Ansehen“ und „Ausblenden“. Nicht während der kurzen Führung und nicht auf Seiten, die sie schon selbst zeigen.

import { useState } from "react"
import Link from "next/link"
import { ArrowRight, Megaphone, Newspaper, X } from "lucide-react"

import { wirdBegruesst } from "@/components/shell/erst-besuch"
import { useAnsicht } from "@/components/shell/use-ansicht"
import { Button } from "@/components/ui/button"
import { kenntnisAktuell, kontoGesperrt, neuigkeitenFuer, neuigkeitenUngelesen } from "@/lib/abfragen"
import { relativeZeit, tageZwischen } from "@/lib/dates"
import { useBereit, useTourGesehen } from "@/lib/prototype-store"
import { cn } from "@/lib/utils"

const FRISCH_TAGE = 14

export function NeuigkeitenStart({ className }: { className?: string }) {
  const { ich, daten: d } = useAnsicht()
  const bereit = useBereit()
  if (!bereit) return null
  const ungelesen = new Set(neuigkeitenUngelesen(d, ich))
  const liste = neuigkeitenFuer(d, ich)
    .filter((n) => ungelesen.has(n.id) || tageZwischen(n.am.slice(0, 10), d.heute) <= FRISCH_TAGE)
    .slice(0, 2)
  if (!liste.length) return null

  return (
    <section aria-labelledby="start-neuigkeiten" className={cn("grid grid-cols-1 gap-3", className)}>
      <div className="flex items-end justify-between gap-3">
        <h2 id="start-neuigkeiten" className="font-heading text-h2">
          Neuigkeiten
        </h2>
        <Link href="/neuigkeiten" className="-mr-2 inline-flex min-h-10 items-center gap-1 rounded-[8px] px-2 text-small font-bold text-marke underline-offset-4 outline-none hover:underline focus-visible:ring-3 focus-visible:ring-ring/50 dark:text-marke-tief">
          Alle ansehen
          <ArrowRight className="size-4" aria-hidden="true" />
        </Link>
      </div>
      <ul className={cn("grid grid-cols-1 gap-klein", liste.length > 1 && "lg:grid-cols-2")}>
        {liste.map((n) => {
          const neu = ungelesen.has(n.id)
          return (
            <li key={n.id}>
              <Link
                href={`/neuigkeiten#${n.id}`}
                data-neigung=""
                className={cn(
                  "group relative flex h-full gap-3.5 overflow-hidden rounded-card bg-card p-4 shadow-weich ring-1 ring-linie/70 outline-none transition-[translate,box-shadow] hover:-translate-y-0.5 focus-visible:ring-3 focus-visible:ring-ring/50 md:p-5",
                  n.wichtig && "ring-2 ring-cta/70"
                )}
              >
                {n.wichtig ? <span aria-hidden="true" className="absolute inset-y-0 left-0 w-1.5 bg-cta" /> : null}
                <span className={cn("flex size-11 shrink-0 items-center justify-center rounded-[12px]", n.wichtig ? "bg-cta text-(--ds-auf-akzent)" : "bg-himmel text-[#1f5d99] dark:bg-vertieft dark:text-foreground")}>
                  {n.wichtig ? <Megaphone className="size-5" aria-hidden="true" /> : <Newspaper className="size-5" aria-hidden="true" />}
                </span>
                <span className="grid min-w-0 flex-1 grid-cols-1 gap-1">
                  <span className="flex flex-wrap items-center gap-2">
                    {neu ? <span className="inline-flex h-5 items-center rounded-[6px] bg-marke px-1.5 text-[0.7rem] font-bold text-primary-foreground">Neu</span> : null}
                    {n.wichtig ? <span className="text-xs font-bold text-cta-tief dark:text-(--ds-akzent)">Wichtig</span> : null}
                    <span className="text-xs text-muted-foreground">{relativeZeit(n.am, d.heute)}</span>
                  </span>
                  <span className="font-heading text-h3 text-pretty [overflow-wrap:anywhere]">{n.titel}</span>
                  <span className="line-clamp-2 text-small text-muted-foreground">{n.text}</span>
                </span>
                {n.bilder[0] ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={n.bilder[0].daten} alt="" loading="lazy" className="hidden h-20 w-auto max-w-36 shrink-0 self-center rounded-[10px] bg-vertieft object-contain sm:block" />
                ) : null}
              </Link>
            </li>
          )
        })}
      </ul>
    </section>
  )
}

/**
 * Schmale Leiste unter der Kopfzeile, solange es eine ungelesene Neuigkeit gibt. Sie steht im Fluss der Seite und
 * verdeckt deshalb nie etwas (eine schwebende Meldung lag vorher über Überschriften, Knöpfen und offenen Fenstern).
 */
export function NeuigkeitenMelder() {
  const { ich, bereich, pathname, daten: d, tab } = useAnsicht()
  const bereit = useBereit()
  const tourGesehen = useTourGesehen()
  // In diesem Tab weggeklickt: Die Leiste bleibt weg, die Neuigkeit bleibt ungelesen (Zähler im Menü und Glocke)
  const [weg, setWeg] = useState<string[]>([])
  // Erst wenn nichts anderes davor liegt: Begrüßung, Datenschutz-Dialog, Sperre, die kurze Führung
  const frei = bereit && !wirdBegruesst(d.begruesst, pathname) && kenntnisAktuell(d, ich) && !kontoGesperrt(d, ich) && !(bereich === "student" && pathname === "/" && !tourGesehen)
  // Diese Seiten zeigen die Neuigkeiten schon selbst (<NeuigkeitenStart /> oder die ganze Liste)
  const stehtSchonDa = pathname === "/neuigkeiten" || pathname === "/lehrer" || (pathname === "/" && !tab("/buchungen"))
  const ids = frei && !stehtSchonDa ? neuigkeitenUngelesen(d, ich).filter((id) => !weg.includes(`${ich}:${id}`)) : []
  const offen = neuigkeitenFuer(d, ich).filter((n) => ids.includes(n.id))
  const erste = offen[0]
  if (!erste) return null
  const weitere = offen.length - 1

  return (
    <aside aria-label="Ungelesene Neuigkeit" className={cn("nicht-drucken border-b border-linie/80 bg-card px-4 md:px-rand", erste.wichtig && "shadow-[inset_4px_0_0_var(--ds-akzent)]")}>
      <div className="mx-auto flex max-w-[1400px] items-center gap-2.5 py-2 sm:gap-3">
        <span className={cn("flex size-9 shrink-0 items-center justify-center rounded-[10px]", erste.wichtig ? "bg-cta text-(--ds-auf-akzent)" : "bg-himmel text-[#1f5d99] dark:bg-vertieft dark:text-foreground")}>
          {erste.wichtig ? <Megaphone className="size-4" aria-hidden="true" /> : <Newspaper className="size-4" aria-hidden="true" />}
        </span>
        <p className="min-w-0 flex-1 text-small text-pretty">
          <b className="text-foreground">
            {erste.wichtig ? "Wichtig" : "Neuigkeit"}: {erste.titel}
          </b>
          {weitere > 0 ? (
            <span className="text-muted-foreground">
              {" "}
              und {weitere} weitere {weitere === 1 ? "Neuigkeit" : "Neuigkeiten"}
            </span>
          ) : null}
        </p>
        <Button asChild size="sm" variant="secondary">
          <Link href={`/neuigkeiten#${erste.id}`}>Ansehen</Link>
        </Button>
        <Button size="icon-sm" variant="ghost" aria-label="Neuigkeit ausblenden" onClick={() => setWeg((alt) => [...alt, ...offen.map((n) => `${ich}:${n.id}`)])}>
          <X />
        </Button>
      </div>
    </aside>
  )
}
// ===== KI ENDE: Neuigkeiten auf der Startseite und Meldung beim Öffnen (ganze Datei) =====
