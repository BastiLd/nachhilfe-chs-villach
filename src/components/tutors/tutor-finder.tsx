"use client"

// Tutoren-Übersicht: wer Nachhilfe gibt, in welchem Fach und wann. Suche nach Name, Fach, Klasse; als Karten
// (zum Umdrehen) oder als Liste. Kontakt läuft über Teams; Buchen in der App nur, wenn der Plattform-Admin es
// für die Schule eingeschaltet hat (dann kommen „Bald frei zuerst“ und der Buchungsdialog dazu).
// Dieselbe Übersicht sehen auch SV (/sv/tutoren) und Lehrpersonen (/lehrer/tutoren).
// Das Fach steht in der Adresse (?fach=…), damit ein Klick auf einen Fach-Anhänger der Startseite
// immer das richtige Fach zeigt. ?buchen=<id> öffnet gleich den Buchungsdialog (z. B. „Nochmal buchen“).

import { memo, useMemo, useState } from "react"
import Link from "next/link"
import { useSearchParams } from "next/navigation"
import { AnimatePresence, motion } from "motion/react"
import { CalendarClock, CalendarPlus, ClipboardCheck, Clock, GraduationCap, Languages, LayoutGrid, LibraryBig, List, MapPin, MessageCircle, RotateCcw, Search, SearchX, UserRoundCog } from "lucide-react"

import { Hinweis, Leer } from "@/components/bausteine"
import { GleitMarke, GleitZiel } from "@/components/bewegung/gleit-marke"
import { FachTags } from "@/components/ds"
import { FachZeichen } from "@/components/fach-zeichen"
import { PersonAvatar } from "@/components/person-avatar"
import { TeamsKnopf } from "@/components/teams-knopf"
import { elternOkOffen } from "@/components/shell/datenschutz-wache"
import { useAnsicht } from "@/components/shell/use-ansicht"
import { BookingDialog } from "@/components/tutors/booking-dialog"
import { darfNachricht, freieTage, freieZeitenText, orteVon, ortText, slotText, stundenGegeben, zeigtOnline, zeigtStunden, type Slot } from "@/components/tutors/tutor-daten"
import { TutorFlipCard } from "@/components/tutors/tutor-flip-card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { useIsMobile } from "@/hooks/use-mobile"
import { usePfad } from "@/hooks/use-pfad"
import { klasseFuer, nameFuer, tutorenListe, type TutorEintrag } from "@/lib/abfragen"
import { fachFarbKlasse, fachFarbe } from "@/lib/data-design"
import type { Daten } from "@/lib/modell"
import { useBereit } from "@/lib/prototype-store"
import { cn } from "@/lib/utils"
import { passtZu } from "@/lib/suche"

// Bewusst keine Sortierung nach gegebenen Stunden: Die zeigt eine Person nur, wenn sie das freigibt
const sortOptions = {
  frei: "Bald frei zuerst",
  neueste: "Neu dabei zuerst",
  name: "Name A–Z",
  klasse: "Klasse",
} as const

type SortKey = keyof typeof sortOptions

const ALLE = "alle"

/** Farbe der Markierung hinter dem gewählten Fach */
const fachLook = (fach: string) => (fach === ALLE ? "bg-marke-hell" : fachFarbKlasse[fachFarbe(fach)])

/** Alles, was Karte und Listenzeile über eine Tutorin oder einen Tutor zeigen */
type Zeile = { tutor: TutorEintrag; id: string; name: string; klasse?: string; naechster?: Slot; binIch: boolean }

function zeilenVon(d: Daten, ich: string, istTutor: boolean, buchen: boolean): Zeile[] {
  return (
    tutorenListe(d)
      // Die eigene Karte („Das bist du“) gibt es nur, solange man den Tutor-Bereich hat
      .filter((tutor) => istTutor || tutor.person.id !== ich)
      .map((tutor) => {
        const id = tutor.person.id
        const binIch = id === ich
        return { tutor, id, name: nameFuer(d, id, ich), klasse: klasseFuer(d, id, ich), naechster: binIch || !buchen ? undefined : freieTage(d, id, ich)[0]?.slots[0], binIch }
      })
  )
}

export function TutorFinder() {
  const pathname = usePfad()
  // Eigene Namen für die gleitenden Markierungen: Die Seite kann (versteckt) ein zweites Mal im Speicher liegen
  const params = useSearchParams()
  const mobil = useIsMobile()
  const bereit = useBereit()
  const { ich, daten: d, istTutor, tab, ansicht: rolle } = useAnsicht()
  const buchenAn = tab("/buchungen")

  const [query, setQuery] = useState("")
  const [klasse, setKlasse] = useState<string>(ALLE)
  const [gewaehlteSortierung, setSort] = useState<SortKey | null>(null)
  // Ohne Buchen in der App gibt es keine „nächste freie Stunde“: Dann ist der Name die Standard-Reihenfolge
  const standardSort: SortKey = buchenAn ? "frei" : "name"
  const sort: SortKey = gewaehlteSortierung && (buchenAn || gewaehlteSortierung !== "frei") ? gewaehlteSortierung : standardSort
  // Ohne eigene Wahl: am Handy die Liste, sonst die Karten (erst nach dem Laden bekannt, daher kein fester Startwert)
  const [gewaehlteAnsicht, setGewaehlteAnsicht] = useState<"raster" | "liste" | null>(null)
  const ansicht = gewaehlteAnsicht ?? (mobil ? "liste" : "raster")
  // Vom Server kommen immer die Karten (er kennt die Bildschirmbreite nicht). Am Handy bleiben sie unsichtbar,
  // bis der Browser übernommen hat und die Liste zeigt: So blitzen nicht kurz die Karten auf.
  const nochVersteckt = !bereit && gewaehlteAnsicht === null
  // Dialog, der aus der Liste geöffnet wurde (aus der Adresse kommt `buchenParam`)
  const [buchenListe, setBuchenListe] = useState<string | null>(null)

  const faecher = d.einstellungen.faecher
  const fachParam = params.get("fach")
  const fach = fachParam && faecher.includes(fachParam) ? fachParam : ALLE
  const buchenParam = buchenAn && pathname === "/tutoren" ? params.get("buchen") : null
  const buchen = buchenListe ?? buchenParam

  // Nur neu rechnen, wenn sich am Bestand etwas ändert: So bleiben die Karten beim Filtern unberührt (sie sind aufwendig)
  const alle = useMemo(() => zeilenVon(d, ich, istTutor, buchenAn), [d, ich, istTutor, buchenAn])
  const klassen = [...new Set(alle.map((z) => z.klasse).filter((k): k is string => !!k))].sort((a, b) => a.localeCompare(b, "de"))
  const gewaehlteKlasse = klasse === ALLE || klassen.includes(klasse) ? klasse : ALLE

  // Umlaute in jeder Schreibweise: „Müller“ findet man mit „müller“, „mueller“ und „muller“
  const results = alle
    .filter((z) => passtZu(z.name, query) && (fach === ALLE || z.tutor.profil.faecher.includes(fach)) && (gewaehlteKlasse === ALLE || z.klasse === gewaehlteKlasse))
    .sort((a, b) => {
      switch (sort) {
        case "name":
          return a.name.localeCompare(b.name, "de")
        case "klasse":
          return (a.klasse ?? "zz").localeCompare(b.klasse ?? "zz", "de") || a.name.localeCompare(b.name, "de")
        case "neueste":
          return b.tutor.profil.tutorSeit.localeCompare(a.tutor.profil.tutorSeit)
        default:
          // Wer früher Zeit hat, steht weiter oben; ohne freie Stunde (und die eigene Karte) ans Ende
          return (a.naechster?.key ?? "9").localeCompare(b.naechster?.key ?? "9") || a.name.localeCompare(b.name, "de")
      }
    })

  const hasFilters = query !== "" || fach !== ALLE || gewaehlteKlasse !== ALLE || sort !== standardSort
  const gesperrt = elternOkOffen(d, ich)

  /**
   * Adresse ändern (Fach-Filter, Buchungsdialog). Über die History-Schnittstelle des Browsers, die Next.js
   * mit `useSearchParams` verbindet: Das wirkt sofort. `router.replace` würde erst beim Server nachfragen,
   * und der Filter oder der Dialog hinge so lange sichtbar nach.
   */
  function setzeParam(name: "fach" | "buchen", wert: string | null) {
    const neu = new URLSearchParams(window.location.search)
    if (wert) neu.set(name, wert)
    else neu.delete(name)
    const text = neu.toString()
    // Der Pfad kommt vom Browser: So stimmt er auch unter einer Unteradresse (GitHub Pages) und für /sv/tutoren
    const pfad = window.location.pathname
    window.history.replaceState(null, "", text ? `${pfad}?${text}` : pfad)
  }

  function reset() {
    setQuery("")
    setKlasse(ALLE)
    setSort(null)
    if (fach !== ALLE) setzeParam("fach", null)
  }

  function dialogZu() {
    setBuchenListe(null)
    // Kam der Dialog aus der Adresse (?buchen=…), verschwindet der Zusatz: Sonst ginge er beim Neuladen wieder auf
    if (buchenParam) setzeParam("buchen", null)
  }

  const elternHinweis = gesperrt ? (
    <Hinweis art="achtung" titel="Du kannst dich schon umsehen">
      <p>{buchenAn ? "Buchen und Schreiben geht" : "Tutor werden geht"}, sobald deine Eltern im Sekretariat zugestimmt haben.</p>
    </Hinweis>
  ) : null

  // So beginnt jede Schule: Es ist noch niemand freigegeben. Suche, Filter und „0 gefunden“ hätten hier nichts zu tun.
  if (alle.length === 0)
    return (
      <div className="grid grid-cols-1 gap-klein">
        {elternHinweis}
        <NochNiemand />
      </div>
    )

  // Nur ein Fach gewählt, sonst nichts eingegrenzt: Dann liegt es am Fach und nicht an der Suche
  const nurFach = fach !== ALLE && query === "" && gewaehlteKlasse === ALLE

  return (
    <div className="grid grid-cols-1 gap-klein">
      {elternHinweis}

      <search className="grid grid-cols-1 gap-4 rounded-card bg-card p-4 shadow-weich ring-1 ring-linie/70 md:p-5">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
            <Input type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Nach Namen suchen" aria-label="Tutorinnen und Tutoren nach Namen suchen" className="h-11 pl-10" />
          </div>
          <div className="grid grid-cols-2 gap-3 lg:flex">
            <Select value={gewaehlteKlasse} onValueChange={setKlasse}>
              <SelectTrigger aria-label="Klasse" className="h-11! w-full lg:w-40">
                {/* Text selbst setzen: So ist das Feld auch gleich nach dem Laden beschriftet */}
                <SelectValue>{gewaehlteKlasse === ALLE ? "Alle Klassen" : `Klasse ${gewaehlteKlasse}`}</SelectValue>
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={ALLE}>Alle Klassen</SelectItem>
                {klassen.map((k) => (
                  <SelectItem key={k} value={k}>
                    {k}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Select value={sort} onValueChange={(v) => setSort(v as SortKey)}>
              <SelectTrigger aria-label="Sortierung" className="h-11! w-full lg:w-52">
                <SelectValue>{sortOptions[sort]}</SelectValue>
              </SelectTrigger>
              <SelectContent>
                {Object.entries(sortOptions)
                  .filter(([key]) => buchenAn || key !== "frei")
                  .map(([key, label]) => (
                  <SelectItem key={key} value={key}>
                    {label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>

        {/* Fach-Filter: Umschalt-Knöpfe. Am Computer brechen sie um, am Handy wischt man seitlich (ohne Bildlaufleiste). */}
        <div
          role="group"
          aria-label="Nach Fach filtern"
          className="relative -mx-4 flex gap-2 overflow-x-auto px-4 py-1 [scrollbar-width:none] max-md:[mask-image:linear-gradient(to_right,black_calc(100%-2.5rem),transparent)] md:mx-0 md:flex-wrap md:overflow-visible md:px-0 [&::-webkit-scrollbar]:hidden"
        >
          <GleitMarke className={cn("rounded-[10px] ring-2 ring-tinte/80 transition-colors duration-300 dark:ring-foreground/60", fachLook(fach))} />
          {[ALLE, ...faecher].map((f) => {
            const active = fach === f
            return (
              <button
                key={f}
                type="button"
                aria-pressed={active}
                onClick={() => setzeParam("fach", f === ALLE ? null : f)}
                className={cn(
                  "relative flex h-10 shrink-0 items-center gap-2 rounded-[10px] pr-3.5 pl-1.5 text-small font-bold transition-colors outline-none focus-visible:ring-3 focus-visible:ring-ring/50 max-md:last:mr-6",
                  active ? "text-tinte dark:text-foreground" : "bg-vertieft/70 text-muted-foreground hover:bg-vertieft hover:text-foreground"
                )}
              >
                {active ? <GleitZiel className={cn("rounded-[10px] ring-2 ring-tinte/80 dark:ring-foreground/60", fachLook(f))} /> : null}
                {f === ALLE ? (
                  <span aria-hidden="true" className={cn("relative flex size-7 items-center justify-center rounded-[8px] transition-colors", active ? "bg-card text-marke dark:text-marke-tief" : "bg-marke-hell text-marke-tief")}>
                    <LibraryBig className="size-4" strokeWidth={2.25} />
                  </span>
                ) : (
                  <FachZeichen fach={f} className={cn("relative transition-colors", active && "bg-card")} />
                )}
                <span className="relative">{f === ALLE ? "Alle Fächer" : f}</span>
              </button>
            )
          })}
        </div>
      </search>

      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="font-sans text-small font-medium tracking-normal text-muted-foreground" aria-live="polite">
          <span className="font-bold text-foreground">{results.length}</span> {results.length === 1 ? "Person gefunden" : "Tutorinnen und Tutoren gefunden"}
          {fach !== ALLE ? (
            <>
              {" "}
              für <span className="font-bold text-foreground">{fach}</span>
            </>
          ) : null}
        </h2>
        <div className="flex items-center gap-1">
          {hasFilters ? (
            <Button variant="ghost" onClick={reset}>
              <RotateCcw />
              Filter zurücksetzen
            </Button>
          ) : null}
          <div className="relative flex rounded-[12px] bg-vertieft p-1" role="group" aria-label="Darstellung">
            <GleitMarke className="rounded-[9px] bg-card shadow-klein" />
            {(
              [
                ["raster", LayoutGrid, "Als Karten zeigen"],
                ["liste", List, "Als Liste zeigen"],
              ] as const
            ).map(([key, Icon, label]) => (
              <button
                key={key}
                type="button"
                aria-pressed={ansicht === key}
                aria-label={label}
                data-tipp={ansicht === key ? "" : label}
                onClick={() => setGewaehlteAnsicht(key)}
                className={cn(
                  "relative flex size-10 items-center justify-center rounded-[9px] outline-none focus-visible:ring-3 focus-visible:ring-ring/50",
                  ansicht === key ? "text-foreground" : "text-muted-foreground hover:text-foreground"
                )}
              >
                {ansicht === key ? <GleitZiel className="rounded-[9px] bg-card shadow-klein" /> : null}
                <Icon className="relative size-[18px]" aria-hidden="true" />
              </button>
            ))}
          </div>
        </div>
      </div>

      {results.length ? (
        ansicht === "raster" ? (
          <ul className={cn("relative grid grid-cols-1 gap-klein sm:grid-cols-[repeat(auto-fill,minmax(264px,1fr))]", nochVersteckt && "max-md:invisible")}>
            <AnimatePresence initial={false} mode="popLayout">
              {results.map((z) => (
                <motion.li
                  key={z.id}
                  layout
                  initial={{ opacity: 0, scale: 0.96 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.96 }}
                  transition={{ type: "spring", stiffness: 320, damping: 30 }}
                >
                  <TutorFlipCard tutor={z.tutor} onBuchen={setBuchenListe} />
                </motion.li>
              ))}
            </AnimatePresence>
          </ul>
        ) : (
          <ul className="relative grid grid-cols-1 gap-3">
            <AnimatePresence initial={false} mode="popLayout">
              {results.map((z) => (
                <motion.li
                  key={z.id}
                  layout
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.98 }}
                  transition={{ type: "spring", stiffness: 320, damping: 30 }}
                >
                  <ListenZeile z={z} gesperrt={gesperrt} onBuchen={setBuchenListe} buchen={buchenAn} />
                </motion.li>
              ))}
            </AnimatePresence>
          </ul>
        )
      ) : (
        <Leer
          icon={SearchX}
          titel={nurFach ? `Für ${fach} ist noch niemand da` : "Niemand gefunden"}
          text={
            nurFach
              ? "In anderen Fächern gibt es schon Tutorinnen und Tutoren."
              : rolle === "lehrperson"
                ? "Versuchen Sie ein anderes Fach oder eine andere Klasse, oder setzen Sie die Filter zurück."
                : "Probier ein anderes Fach oder eine andere Klasse, oder setz die Filter zurück."
          }
        >
          <Button variant="outline" onClick={reset}>
            {nurFach ? <LibraryBig /> : <RotateCcw />}
            {nurFach ? "Alle Fächer zeigen" : "Filter zurücksetzen"}
          </Button>
        </Leer>
      )}

      {buchen && buchenAn ? <BookingDialog tutorId={buchen} fach={fach === ALLE ? undefined : fach} open onOpenChange={(open) => !open && dialogZu()} /> : null}
    </div>
  )
}

/** Solange an der Schule noch niemand Nachhilfe gibt: wie es losgeht, je nachdem, wer gerade schaut */
function NochNiemand() {
  const { bereich, tab } = useAnsicht()
  if (bereich === "sv")
    return (
      <Leer icon={GraduationCap} titel="Noch gibt niemand Nachhilfe" text="Sobald die erste Anmeldung freigegeben ist, steht die Person hier.">
        <Button asChild variant="outline">
          <Link href="/sv">
            <ClipboardCheck />
            Zu den Freigaben
          </Link>
        </Button>
      </Leer>
    )
  if (bereich === "lehrperson")
    return <Leer icon={GraduationCap} titel="Noch gibt niemand Nachhilfe" text="Sobald die ersten Schülerinnen und Schüler freigegeben sind, stehen sie hier mit ihren Fächern und Zeiten." />
  return (
    <Leer icon={GraduationCap} titel="Noch gibt niemand Nachhilfe" text="Sobald die ersten Tutorinnen und Tutoren freigegeben sind, stehen sie hier. Bist du gut in einem Fach? Dann mach den Anfang!">
      {tab("/tutor-werden") ? (
        <Button asChild>
          <Link href="/tutor-werden">
            <GraduationCap />
            Tutor werden
          </Link>
        </Button>
      ) : null}
    </Leer>
  )
}

/** Eine Tutorin oder ein Tutor als Zeile: dieselben Angaben wie auf der Karte, nur nebeneinander */
const ListenZeile = memo(function ListenZeile({ z, gesperrt, onBuchen, buchen }: { z: Zeile; gesperrt: boolean; onBuchen: (tutorId: string) => void; buchen: boolean }) {
  const { ich, daten: d, tab } = useAnsicht()
  const profil = z.tutor.profil
  const orte = orteVon(d, profil)
  const schreiben = tab("/nachrichten") && !z.binIch && darfNachricht(d, ich, z.id)
  return (
    <article className="grid grid-cols-1 gap-4 rounded-card bg-card p-4 shadow-weich ring-1 ring-linie/70 md:p-5 lg:grid-cols-[1fr_auto] lg:items-center lg:gap-6">
      <div className="flex min-w-0 gap-4">
        <PersonAvatar id={z.id} size="lg" online={zeigtOnline(d, z.id)} />
        <div className="grid min-w-0 flex-1 grid-cols-1 gap-2.5">
          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
            <h3 className="font-heading text-h3">{z.name}</h3>
            {z.klasse ? <span className="text-small text-muted-foreground">Klasse {z.klasse}</span> : null}
            {z.binIch ? <span className="inline-flex h-6 items-center rounded-[8px] bg-marke-hell px-2 text-xs font-bold text-marke-tief">Das bist du</span> : null}
          </div>
          <FachTags faecher={profil.faecher} />
          <p className="max-w-prose text-small leading-relaxed">{profil.beschreibung}</p>
          <ul className="flex flex-wrap gap-x-4 gap-y-1.5 text-small text-muted-foreground">
            {z.binIch || !buchen ? null : (
              <li className="flex items-center gap-1.5">
                <CalendarClock className="size-4 shrink-0" aria-hidden="true" />
                {z.naechster ? (
                  <span>
                    Frei ab <span className="font-bold text-foreground">{slotText(z.naechster, d.heute)}</span>
                  </span>
                ) : (
                  "In den nächsten zwei Wochen ausgebucht"
                )}
              </li>
            )}
            <li className="flex items-center gap-1.5">
              <Clock className="size-4 shrink-0" aria-hidden="true" />
              <span>
                <span className="sr-only">Freie Zeiten: </span>
                {freieZeitenText(profil).join(" · ")}
              </span>
            </li>
            {orte.length ? (
              <li className="flex items-center gap-1.5">
                <MapPin className="size-4 shrink-0" aria-hidden="true" />
                <span>
                  <span className="sr-only">Ort: </span>
                  {orte.map((o) => ortText[o]).join(" oder ")}
                </span>
              </li>
            ) : null}
            <li className="flex items-center gap-1.5">
              <Languages className="size-4 shrink-0" aria-hidden="true" />
              <span>
                <span className="sr-only">Sprachen: </span>
                {profil.sprachen.join(", ")}
              </span>
            </li>
            {zeigtStunden(d, z.id) ? <li>{stundenGegeben(z.tutor.minuten)}</li> : null}
          </ul>
        </div>
      </div>
      {/* Knöpfe erst ab lg rechts daneben: Neben dem Menü wäre die Beschreibung vorher nur noch eine schmale Spalte */}
      <div className="flex flex-wrap gap-2 lg:flex-col lg:items-stretch">
        {z.binIch ? (
          <Button asChild variant="outline" className="flex-1 lg:flex-none">
            <Link href="/profil">
              <UserRoundCog />
              Mein Profil ansehen
            </Link>
          </Button>
        ) : !buchen ? (
          <TeamsKnopf email={z.tutor.person.email} name={z.name} text={`Hallo ${z.tutor.person.vorname}, ich habe dich auf der Nachhilfe-Seite gefunden. Hast du Zeit für Nachhilfe?`} className="flex-1 lg:flex-none" />
        ) : (
          <>
            <Button className="flex-1 lg:flex-none" disabled={gesperrt} onClick={() => onBuchen(z.id)}>
              <CalendarPlus />
              Termin buchen
              <span className="sr-only"> bei {z.name}</span>
            </Button>
            {schreiben ? (
              <Button asChild variant="outline" className="max-[359px]:flex-1">
                <Link href={`/nachrichten?mit=${z.id}`}>
                  <MessageCircle />
                  Nachricht
                  <span className="sr-only"> an {z.name}</span>
                </Link>
              </Button>
            ) : null}
          </>
        )}
      </div>
    </article>
  )
})
