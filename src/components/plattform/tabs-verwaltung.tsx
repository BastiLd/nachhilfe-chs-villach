"use client"

// Plattform → Menüs & Tabs: Welche Menüpunkte sieht welche Rolle an welcher Schule?
//
// Links die Schule, oben der Bereich (Schüler, SV, Lehrpersonen, Schuladmins, du selbst). Darunter jeder mögliche
// Menüpunkt mit Schalter, gruppiert wie im Menü. Gespeichert wird nur, was vom Standard abweicht: „Auf Standard
// zurück“ macht alles wieder so, wie es am Anfang war. Rechts eine Vorschau des Menüs, genau wie es die Rolle sieht.
//
// Übersichtlich bleiben: Feste Punkte (Startseite, Hilfe, diese Seite) haben ein Schloss statt eines Schalters.

import { useState } from "react"
import Link from "next/link"
import { AnimatePresence, motion } from "motion/react"
import { Copy, Eye, Lock, RotateCcw } from "lucide-react"
import { toast } from "sonner"

import { Hinweis, Schalter, SchalterZeile, Segmente } from "@/components/bausteine"
import { Panel } from "@/components/ds"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Button } from "@/components/ui/button"
import { foerderkurseSetzen, tabsUebernehmen, tabSetzen, tabsZuruecksetzen } from "@/lib/aktionen"
import { kursTabs } from "@/lib/funktionen"
import { SCHULE_ID, type TabBereich } from "@/lib/modell"
import { alleTabs, ansichten, menueFuer, tabAn, tabBereichName, tabSchule, type Ansicht } from "@/lib/nav"
import { useDaten } from "@/lib/prototype-store"
import { cn } from "@/lib/utils"

const bereiche: TabBereich[] = ["schueler", "sv", "lehrperson", "schuladmin", "plattform"]

/** Für die Vorschau: als welche Rolle das Menü gezeichnet wird */
const vorschauAls: Record<TabBereich, Ansicht> = { schueler: "schueler", sv: "sv", lehrperson: "lehrperson", schuladmin: "schuladmin", plattform: "plattform" }

export function TabsVerwaltung() {
  const d = useDaten()
  const [schule, setSchule] = useState(SCHULE_ID)
  const [bereich, setBereich] = useState<TabBereich>("schueler")
  const [alsTutor, setAlsTutor] = useState(false)
  const p = d.plattform
  const tabs = alleTabs[bereich]
  const geaendert = Object.keys(p.tabs[tabSchule(bereich, schule)]?.[bereich] ?? {}).length
  const gruppen = [...new Set(tabs.map((t) => t.gruppe ?? ""))]
  const vorschau = menueFuer(p, schule, bereich, { tutor: alsTutor, teamChat: p.teamChat.an, freigabe: bereich !== "schuladmin" || p.freigabeDurch.schuladmin })
  const schulName = d.schulen.find((s) => s.id === schule)?.name ?? schule
  const kurseOffen = kursTabs.filter(([b, href]) => tabAn(p, schule, b, href)).length

  return (
    <div className="grid grid-cols-1 gap-gross">
      <Hinweis art="info" titel="So funktioniert es">
        <p>
          Ein ausgeschalteter Tab verschwindet aus dem Menü <b>und</b> die Funktion ist für diese Rolle aus. Beispiel: Ist bei den Schülern „Meine Buchungen“ aus, gibt es auf den
          Tutor-Karten statt „Termin buchen“ den Knopf „In Teams schreiben“. Was du änderst, gilt sofort.
        </p>
      </Hinweis>

      {/* Ganze Funktionen mit einem Schalter: blendet alle Menüpunkte ein, die dazugehören */}
      <Panel title="Ganze Funktionen" description={`Ein Schalter für alle Rollen auf einmal. Gilt für: ${schulName}`}>
        <SchalterZeile
          titel="Förderkurse"
          text={
            kurseOffen === 0
              ? "Aus (Standard): Förderkurse kommen nirgends vor, weder im Menü noch in Hilfe, Glocke oder Einstellungen. Ein: Lehrpersonen legen Kurse an, Schülerinnen und Schüler melden sich an, die Verwaltung sieht alle Kurse."
              : kurseOffen === kursTabs.length
                ? "Ein: Lehrpersonen legen Kurse an, Schülerinnen und Schüler melden sich an, die Verwaltung sieht alle Kurse."
                : `Teilweise ein (${kurseOffen} von ${kursTabs.length} Menüpunkten). Umschalten stellt alle gleich.`
          }
          an={kurseOffen > 0}
          onChange={(an) => {
            foerderkurseSetzen(schule, an)
            toast.success(an ? "Förderkurse eingeblendet" : "Förderkurse ausgeblendet", { description: schulName })
          }}
        />
      </Panel>

      {/* Umbrechen statt überlappen: Am Tablet neben der Seitenleiste passen Auswahl und Knopf nicht nebeneinander */}
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="grid w-full grid-cols-1 gap-1.5 sm:w-72">
          <label htmlFor="tabs-schule" className="text-label text-muted-foreground uppercase">
            Schule
          </label>
          <Select value={schule} onValueChange={setSchule} disabled={bereich === "plattform"}>
            <SelectTrigger id="tabs-schule" className="h-11! w-full">
              <SelectValue>{bereich === "plattform" ? "gilt für alle Schulen" : schulName}</SelectValue>
            </SelectTrigger>
            <SelectContent>
              {d.schulen.map((s) => (
                <SelectItem key={s.id} value={s.id}>
                  {s.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="flex flex-wrap gap-2">
          {schule !== SCHULE_ID && bereich !== "plattform" ? (
            <Button
              variant="outline"
              onClick={() => {
                tabsUebernehmen(SCHULE_ID, schule)
                toast.success(`Menüs von der CHS Villach übernommen`, { description: `Gilt jetzt auch für ${schulName}.` })
              }}
            >
              <Copy />
              Wie CHS Villach
            </Button>
          ) : null}
          <Button
            variant="outline"
            disabled={!geaendert}
            onClick={() => {
              tabsZuruecksetzen(schule, bereich)
              toast.success("Auf Standard zurückgesetzt", { description: `${tabBereichName[bereich]}${bereich === "plattform" ? "" : ` · ${schulName}`}` })
            }}
          >
            <RotateCcw />
            Auf Standard zurück
          </Button>
        </div>
      </div>

      <Segmente
        label="Bereich wählen"
        aktiv={bereich}
        onChange={(b) => {
          setBereich(b)
          setAlsTutor(false)
        }}
        werte={bereiche.map((b) => ({ key: b, label: tabBereichName[b], zahl: Object.keys(p.tabs[tabSchule(b, schule)]?.[b] ?? {}).length || undefined }))}
      />

      <div className="grid grid-cols-1 gap-gross xl:grid-cols-[minmax(0,1fr)_20rem]">
        <Panel title={`Tabs für ${tabBereichName[bereich]}`} description={geaendert ? `${geaendert} ${geaendert === 1 ? "Abweichung" : "Abweichungen"} vom Standard` : "Alles wie im Standard"}>
          <div className="grid grid-cols-1 gap-5">
            {gruppen.map((g) => (
              <section key={g || "oben"} className="grid grid-cols-1 gap-1">
                {g ? <h3 className="text-label text-muted-foreground uppercase">{g}</h3> : null}
                <ul className="grid grid-cols-1 divide-y divide-linie/70 rounded-tile ring-1 ring-linie/70">
                  {tabs
                    .filter((t) => (t.gruppe ?? "") === g)
                    .map((t) => {
                      const an = tabAn(p, schule, bereich, t.href)
                      const abweichend = !t.fest && an !== t.standard
                      return (
                        <li key={t.href} className={cn("flex items-center gap-3 px-3.5 py-3", abweichend && "bg-butter/30")}>
                          <span className={cn("flex size-9 shrink-0 items-center justify-center rounded-[10px]", an ? "bg-marke-hell text-marke-tief" : "bg-vertieft text-muted-foreground")}>
                            <t.icon className="size-[18px]" aria-hidden="true" />
                          </span>
                          <div className="grid min-w-0 flex-1 grid-cols-1 gap-0.5">
                            <p className="flex flex-wrap items-center gap-x-2 font-bold">
                              {t.title}
                              {t.titelTutor ? <span className="text-xs font-normal text-muted-foreground">(für Tutoren: „{t.titelTutor}“)</span> : null}
                              {abweichend ? <span className="rounded-[6px] bg-butter px-1.5 text-[0.7rem] text-[#7a5a00] dark:text-foreground">geändert</span> : null}
                            </p>
                            <p className="text-small text-muted-foreground">{t.info}</p>
                          </div>
                          {t.fest ? (
                            <span className="flex items-center gap-1 text-xs font-bold text-muted-foreground" data-tipp="Bleibt immer sichtbar">
                              <Lock className="size-4" aria-hidden="true" />
                              <span className="max-sm:sr-only">immer</span>
                            </span>
                          ) : (
                            <Schalter an={an} label={`${t.title} für ${tabBereichName[bereich]}`} onChange={(neu) => tabSetzen(schule, bereich, t.href, neu)} />
                          )}
                        </li>
                      )
                    })}
                </ul>
              </section>
            ))}
          </div>
        </Panel>

        <aside className="grid grid-cols-1 content-start gap-3 xl:sticky xl:top-[calc(var(--spacing-kopf)+1rem)]">
          <div className="flex items-center justify-between gap-2">
            <h2 className="flex items-center gap-2 font-heading text-h3">
              <Eye className="size-5 text-muted-foreground" aria-hidden="true" />
              Vorschau
            </h2>
            {bereich === "schueler" ? (
              <label className="flex items-center gap-2 text-small font-bold">
                als Tutor
                <Schalter an={alsTutor} onChange={setAlsTutor} label="Vorschau als Tutorin oder Tutor" />
              </label>
            ) : null}
          </div>
          <nav aria-label="Vorschau des Menüs" className="rounded-card bg-sidebar p-3 text-white shadow-weich">
            <AnimatePresence initial={false} mode="popLayout">
              {vorschau.map((g, i) => (
                <motion.div key={(g.label ?? "") + i} layout initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="py-1.5">
                  {g.label ? <p className="px-2 pb-1 text-[0.68rem] font-bold tracking-[0.1em] text-white/55 uppercase">{g.label}</p> : null}
                  <ul className="grid grid-cols-1 gap-0.5">
                    {g.items.map((item) => (
                      <motion.li key={item.href} layout className="flex h-9 items-center gap-2.5 rounded-[8px] px-2 text-small font-semibold text-white/80">
                        <item.icon className="size-4" aria-hidden="true" />
                        {item.title}
                      </motion.li>
                    ))}
                  </ul>
                </motion.div>
              ))}
            </AnimatePresence>
          </nav>
          <p className="text-small text-muted-foreground">
            So sieht {bereich === "plattform" ? "dein eigenes" : `das Menü für ${tabBereichName[bereich]}`} aus.{" "}
            {bereich !== "plattform" ? (
              <>
                Ausprobieren: oben rechts „Ansicht als …“ →{" "}
                <Link href={ansichten[vorschauAls[bereich]].home} className="font-bold underline underline-offset-2">
                  {ansichten[vorschauAls[bereich]].label}
                </Link>
                .
              </>
            ) : null}
          </p>
          {p.teamChat.an ? null : <p className="text-xs text-muted-foreground">„Team-Chat“ erscheint erst, wenn du ihn unter Nachrichten einschaltest.</p>}
        </aside>
      </div>
    </div>
  )
}
