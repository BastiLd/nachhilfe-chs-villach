"use client"

// Vorschau des Erscheinungsbilds: eine kleine App (Seitenleiste, Kopf, Karte, Knöpfe), gezeichnet mit genau den
// Variablen, die die App nach „Übernehmen“ bekäme. Die Vorschau setzt ALLE Variablen selbst (auch die unveränderten),
// damit sie nicht das gerade gespeicherte Aussehen der App erbt.
// Wichtig: Innen nur Klassen, die direkt auf --ds-…-Variablen zeigen (bg-papier, bg-karte, text-tinte …). Klassen wie
// bg-card oder text-foreground sind schon an der Wurzel der Seite aufgelöst und würden die Vorschau nicht sehen.

import { memo, useEffect, useId } from "react"
import { useAnimate } from "motion/react"

import { MiniGirlande } from "@/components/erscheinungsbild/girlande"
import { useWenigerBewegung } from "@/hooks/use-weniger-bewegung"
import { aufraeumen, effektiveWerte, vorlageAnwenden, vorschauVariablen, type Aussehen, type AussehenBasis, type DekoArt, type Vorlage, type Werte } from "@/lib/design-vorlagen"
import { cn } from "@/lib/utils"

type Modus = "hell" | "dunkel"

/** Variablen als CSS-Text für eine Auswahl (für das kleine Stylesheet der Vorschau) */
const alsCss = (v: Record<string, string>) =>
  Object.entries(v)
    .map(([k, w]) => `${k}:${w}`)
    .join(";")

/**
 * Die Mini-App. `modus` = null folgt dem Modus der App (über die Klasse „dark“, ohne Aufblitzen),
 * sonst wird hell oder dunkel erzwungen. `wechsel` zählt angewendete Vorlagen: Dann dreht sich die Vorschau kurz in 3D.
 */
export function Vorschau({ aussehen, basis, modus, wechsel, className }: { aussehen: Aussehen; basis: AussehenBasis; modus: Modus | null; wechsel: number; className?: string }) {
  const id = useId()
  const a = aufraeumen(aussehen, basis)
  const hell = vorschauVariablen(a, basis, "hell")
  const dunkel = vorschauVariablen(a, basis, "dunkel")
  const deko = a.experte?.deko && a.experte.deko !== "keine" ? a.experte.deko : null
  const wahl = `[data-vorschau="${id}"]`
  const stil = `${wahl}{${alsCss(hell)}}:root.dark ${wahl}:not([data-modus="hell"]),${wahl}[data-modus="dunkel"]{${alsCss(dunkel)}}`

  // ===== KI START: Vorschau dreht sich beim Vorlagen-Wechsel =====
  // Eine kurze 3D-Drehung um die senkrechte Achse mit Feder, wie eine Karte, die umgedreht wird und einrastet
  const [scope, animate] = useAnimate<HTMLDivElement>()
  const ruhig = useWenigerBewegung()
  useEffect(() => {
    if (!wechsel || ruhig || !scope.current) return
    animate(scope.current, { rotateY: [-22, 0], scale: [0.96, 1] }, { type: "spring", stiffness: 240, damping: 15 })
  }, [wechsel, ruhig, animate, scope])
  // ===== KI ENDE: Vorschau dreht sich beim Vorlagen-Wechsel =====

  return (
    <div className={cn("[perspective:900px]", className)}>
      <style>{stil}</style>
      <div
        ref={scope}
        data-vorschau={id}
        data-modus={modus ?? undefined}
        role="img"
        aria-label={`Vorschau${modus === "dunkel" ? " im dunklen Modus" : modus === "hell" ? " im hellen Modus" : ""}: Seitenleiste, Überschrift, eine Karte mit Knopf in der Hauptfarbe und „Session buchen“ in der Akzentfarbe, Ecken mit ${a.radius} Pixel Rundung`}
        className="grid h-60 grid-cols-[4.75rem_minmax(0,1fr)] overflow-hidden rounded-[18px] bg-papier font-sans shadow-weich ring-1 ring-black/10 [transform-style:preserve-3d] dark:ring-white/10"
      >
        {/* Seitenleiste */}
        <div className="flex flex-col gap-1.5 bg-sidebar px-2 py-2.5" aria-hidden="true">
          <span className="mb-1 flex items-center gap-1.5">
            <span className="size-5 rounded-[6px] bg-marke shadow-[inset_0_-2px_0_rgb(0_0_0/0.2)]" />
            <span className="h-1.5 w-7 rounded-full bg-white/70" />
          </span>
          {[0, 1, 2, 3].map((k) => (
            <span key={k} className={cn("flex h-5 items-center gap-1.5 rounded-r-[5px] px-1.5", k === 1 && "bg-white/10 shadow-[inset_3px_0_0_var(--v-seitenleiste-akzent)]")}>
              <span className={cn("size-2 rounded-[3px]", k === 1 ? "bg-white" : "bg-white/55")} />
              <span className={cn("h-1 rounded-full", k === 1 ? "w-8 bg-white" : "w-6 bg-white/55")} />
            </span>
          ))}
        </div>

        {/* Inhalt */}
        <div className="relative flex min-w-0 flex-col gap-2 px-3 pt-4 pb-3" aria-hidden="true">
          {/* Ohne erzwungenen Modus folgt die Girlande der App: je eine Fassung für hell und dunkel */}
          {deko && modus ? <MiniGirlande art={deko} dunkel={modus === "dunkel"} /> : null}
          {deko && !modus ? (
            <>
              <MiniGirlande art={deko} dunkel={false} className="dark:hidden" />
              <MiniGirlande art={deko} dunkel className="hidden dark:block" />
            </>
          ) : null}
          <span className="text-[0.55rem] font-bold tracking-[0.08em] text-marke uppercase">Verwaltung</span>
          <span className="-mt-1 truncate font-heading text-[1.05rem] leading-tight font-extrabold text-tinte">Hallo, Lena!</span>
          <span className="-mt-1.5 truncate text-[0.62rem] font-medium text-gedaempft">Deine nächste Session</span>
          <span className="grid gap-1.5 rounded-(--ds-r-card) bg-karte p-2.5 shadow-weich ring-1 ring-linie">
            <span className="flex items-center justify-between gap-1">
              <span className="truncate text-[0.66rem] font-bold text-tinte">Mathematik</span>
              <span className="rounded-[5px] bg-vertieft px-1.5 py-0.5 text-[0.5rem] font-bold text-gedaempft">Mi · 14:00</span>
            </span>
            <span className="h-px bg-linie" />
            <span className="flex flex-wrap gap-1.5">
              <span className="flex h-6 items-center rounded-(--ds-r-ctl) bg-marke px-2 text-[0.58rem] font-bold text-(--v-auf-haupt) shadow-knopf">Termin anfragen</span>
              <span className="flex h-6 items-center rounded-(--ds-r-ctl) bg-cta px-2 text-[0.58rem] font-bold text-auf-cta shadow-knopf">Session buchen</span>
            </span>
          </span>
          <span className="flex items-center gap-1.5">
            <span className="h-4 rounded-(--ds-r-ctl) bg-marke-hell px-1.5 text-[0.5rem] leading-4 font-bold text-marke-tief">neu</span>
            <span className="h-1 w-16 rounded-full bg-linie" />
          </span>
        </div>
      </div>
    </div>
  )
}

/**
 * Kleines Vorschaubild einer Vorlage (für die Karten): links die helle, rechts schräg abgeschnitten die dunkle
 * Fassung. So unterscheiden sich die Vorlagen auf einen Blick, egal in welchem Modus die App gerade ist.
 */
export const VorlagenBild = memo(function VorlagenBild({ vorlage, basis, mitSchrift }: { vorlage: Vorlage; basis: AussehenBasis; mitSchrift: boolean }) {
  const a = vorlageAnwenden(vorlage, mitSchrift, basis)
  const { hell, dunkel } = effektiveWerte(aufraeumen(a, basis), basis)
  const deko = a.experte?.deko && a.experte.deko !== "keine" ? a.experte.deko : null
  return (
    <span aria-hidden="true" className="relative block h-[4.5rem] overflow-hidden rounded-[10px] ring-1 ring-black/10 dark:ring-white/10">
      <MiniApp w={hell} deko={deko} dunkel={false} />
      <span className="absolute inset-0 [clip-path:polygon(64%_0,100%_0,100%_100%,44%_100%)]">
        <MiniApp w={dunkel} deko={deko} dunkel />
      </span>
    </span>
  )
})

function MiniApp({ w, deko, dunkel }: { w: Werte; deko: Exclude<DekoArt, "keine"> | null; dunkel: boolean }) {
  return (
    <span className="absolute inset-0 grid grid-cols-[1.4rem_minmax(0,1fr)]" style={{ background: w.papier }}>
      <span className="flex flex-col gap-1 p-1 pt-2" style={{ background: w.seitenleiste }}>
        <span className="h-1 w-full rounded-full bg-white/50" />
        <span className="h-1 w-full rounded-full bg-white/90" style={{ boxShadow: `-4px 0 0 ${w.seitenleisteAkzent}` }} />
        <span className="h-1 w-full rounded-full bg-white/50" />
      </span>
      <span className="relative flex min-w-0 flex-col gap-1 p-1.5 pt-3">
        {deko ? <MiniGirlande art={deko} dunkel={dunkel} className="origin-top-left scale-75" /> : null}
        <span className="h-1.5 w-10 rounded-full" style={{ background: w.tinte }} />
        <span className="h-1 w-14 rounded-full opacity-80" style={{ background: w.gedaempft }} />
        <span className="mt-auto flex gap-1 rounded-[6px] p-1" style={{ background: w.karte, boxShadow: `inset 0 0 0 1px ${w.linie}` }}>
          <span className="h-2.5 flex-1 rounded-[4px]" style={{ background: w.primaer }} />
          <span className="h-2.5 flex-1 rounded-[4px]" style={{ background: w.akzent }} />
        </span>
      </span>
    </span>
  )
}
