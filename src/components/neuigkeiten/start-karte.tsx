"use client"

// ===== KI START: Neuigkeiten auf der Startseite und Meldung beim Öffnen (ganze Datei) =====
// Zwei kleine Teile, damit eine Neuigkeit auch wirklich ankommt:
//
//  1. <NeuigkeitenStart />: auf der Startseite die neuesten Neuigkeiten (ungelesene und alles aus den letzten
//     14 Tagen, höchstens zwei). „Wichtig“ steht mit Farbband da. Gibt es nichts Aktuelles, steht dort nichts.
//  2. <NeuigkeitenMelder />: Beim Öffnen der App erscheint oben rechts einmal eine kleine Meldung, wenn es eine
//     ungelesene Neuigkeit gibt (wie die Benachrichtigung eines Teams-Beitrags). Nicht während der kurzen Führung
//     und nicht auf der Seite „Neuigkeiten“ selbst.

import { useEffect } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { ArrowRight, Megaphone, Newspaper } from "lucide-react"
import { toast } from "sonner"

import { wirdBegruesst } from "@/components/shell/erst-besuch"
import { useAnsicht } from "@/components/shell/use-ansicht"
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
        <Link href="/neuigkeiten" className="inline-flex min-h-10 items-center gap-1 text-small font-bold text-marke underline-offset-4 outline-none hover:underline focus-visible:ring-3 focus-visible:ring-ring/50 dark:text-marke-tief">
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
                className={cn(
                  "group relative flex h-full gap-3.5 overflow-hidden rounded-card bg-card p-4 shadow-weich ring-1 ring-linie/70 outline-none transition-[transform,box-shadow] hover:-translate-y-0.5 focus-visible:ring-3 focus-visible:ring-ring/50 md:p-5",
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
                  <img src={n.bilder[0].daten} alt="" loading="lazy" className="hidden size-20 shrink-0 rounded-[10px] bg-vertieft object-cover sm:block" />
                ) : null}
              </Link>
            </li>
          )
        })}
      </ul>
    </section>
  )
}

/** Neuigkeiten, für die in diesem Tab schon eine Meldung kam (nicht bei jedem Seitenwechsel wieder) */
const gemeldet = new Set<string>()

export function NeuigkeitenMelder() {
  const router = useRouter()
  const { ich, bereich, pathname, daten: d } = useAnsicht()
  const bereit = useBereit()
  const tourGesehen = useTourGesehen()
  // Erst wenn nichts anderes davor liegt: Begrüßung, Datenschutz-Dialog, Sperre, die kurze Führung
  const frei = bereit && !wirdBegruesst(d.begruesst, pathname) && kenntnisAktuell(d, ich) && !kontoGesperrt(d, ich) && !(bereich === "student" && pathname === "/" && !tourGesehen) && pathname !== "/neuigkeiten"
  const offen = frei ? neuigkeitenUngelesen(d, ich).filter((id) => !gemeldet.has(`${ich}:${id}`)) : []
  const schluessel = offen.join(",")

  useEffect(() => {
    if (!schluessel) return
    const ids = schluessel.split(",")
    const alle = neuigkeitenFuer(d, ich).filter((n) => ids.includes(n.id))
    const erste = alle[0]
    if (!erste) return
    // Kurz warten, bis die Seite steht. Gemerkt wird erst, wenn die Meldung wirklich erscheint: Wird vorher neu
    // gezeichnet, läuft die Wartezeit einfach noch einmal an.
    const t = window.setTimeout(() => {
      ids.forEach((id) => gemeldet.add(`${ich}:${id}`))
      toast(`${erste.wichtig ? "Wichtig" : "Neuigkeit"}: ${erste.titel}`, {
        description: alle.length > 1 ? `und ${alle.length - 1} weitere ${alle.length === 2 ? "Neuigkeit" : "Neuigkeiten"}` : erste.text.slice(0, 90) + (erste.text.length > 90 ? " …" : ""),
        position: "top-right",
        duration: 9000,
        action: { label: "Ansehen", onClick: () => router.push(`/neuigkeiten#${erste.id}`) },
      })
    }, 900)
    return () => window.clearTimeout(t)
    // Nur wenn sich ändert, WELCHE Neuigkeiten offen sind (nicht bei jeder anderen Änderung am Bestand)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [schluessel, ich])

  return null
}
// ===== KI ENDE: Neuigkeiten auf der Startseite und Meldung beim Öffnen (ganze Datei) =====
