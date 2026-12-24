"use client"

import { useRouter } from "next/navigation"
import { AnimatePresence, motion } from "motion/react"
import { ChevronDown, Eye } from "lucide-react"

import { useAnsicht } from "@/components/shell/use-ansicht"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { personVon } from "@/lib/abfragen"
import { TESTPERSONEN } from "@/lib/modell"
import { ansichten, type Ansicht } from "@/lib/nav"
import { merkeBereich, useAngemeldet, useNurSchueler } from "@/lib/prototype-store"
import { OEFFENTLICH } from "@/lib/schloss"
import { cn } from "@/lib/utils"

const kurz: Record<Ansicht, string> = { schueler: "Schüler", tutor: "Tutor", sv: "SV", lehrperson: "Lehrer", schuladmin: "Admin", plattform: "Plattform" }

/**
 * „Ansicht als …“: Wechselt zwischen den Rollen. Im Prototyp steht hinter jeder Rolle eine erfundene
 * Testperson. In der echten App gibt es diesen Umschalter nur für den Plattform-Admin, und auch dort
 * nur mit Testpersonen: Niemand sieht die App mit den Daten einer echten Person.
 */
export function ViewAsSwitcher() {
  const router = useRouter()
  const { ansicht, istTutor, daten } = useAnsicht()
  const angemeldet = useAngemeldet()
  // „Schüler & Tutor“ nur, wenn die Test-Schülerin Tutorin ist (ohne Beispieldaten erst nach einer Freigabe)
  const testTutorin = !!personVon(daten, TESTPERSONEN.schueler)?.rollen.includes("tutor")
  const zurWahl = (Object.keys(ansichten) as Ansicht[]).filter((a) => {
    if (a === "tutor") return testTutorin || ansicht === "tutor"
    // Hat die Schule keine Schuladmins (Plattform → Regeln), fällt diese Ansicht weg. Öffentlich nur angemeldet.
    if (a === "schuladmin") return ansicht === "schuladmin" || (angemeldet && daten.plattform.verwaltung.schuladmin)
    // Öffentlich steht der Plattform-Admin nie zur Wahl: Hinein geht es nur über den geheimen Weg auf der Startseite
    if (a === "plattform") return ansicht === "plattform" || !OEFFENTLICH
    return true
  })
  const [, setNurSchueler] = useNurSchueler()
  const istTest = ansicht !== "plattform"
  // Der Name für Vorlese-Programme enthält auch das kurze Wort, das am Handy auf dem Knopf steht („Lehrer“),
  // damit Sprachsteuerung („Klick auf Lehrer“) den Knopf findet
  const lang = ansichten[ansicht].label
  const woerter = lang.toLowerCase().split(/[^a-zäöüß]+/)
  const knopfName = woerter.includes(kurz[ansicht].toLowerCase()) ? lang : `${lang}, kurz ${kurz[ansicht]}`

  function wechseln(value: string) {
    const ziel = value as Ansicht
    if (ziel === "schueler") setNurSchueler(true)
    if (ziel === "tutor") setNurSchueler(false)
    // SV und Plattform-Admin bleiben auf Schüler-Seiten sie selbst. Wer hier „Schüler“ wählt, will die Test-Schülerin.
    if (ziel === "schueler" || ziel === "tutor") merkeBereich("student")
    router.push(ansichten[ziel].home)
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant="outline"
          size="sm"
          className={cn("h-10 gap-1.5 rounded-[8px] pr-2 pl-2 md:h-9 md:gap-2 md:pr-2.5", istTest && "border-lila bg-lila/50 hover:bg-lila dark:border-lila")}
          aria-label={`Ansicht als ${knopfName}. Ansicht wechseln`}
        >
          <span className="flex size-6 items-center justify-center rounded-[7px] bg-marke text-white">
            <Eye className="size-3.5" />
          </span>
          <span className="hidden text-small text-muted-foreground 2xl:inline">Ansicht als</span>
          <span className="relative inline-flex h-5 overflow-hidden">
            <AnimatePresence mode="popLayout" initial={false}>
              <motion.span
                key={ansicht}
                initial={{ y: 18, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                exit={{ y: -18, opacity: 0 }}
                transition={{ type: "spring", stiffness: 420, damping: 30 }}
                className="text-small font-bold"
              >
                {/* Der lange Name erst auf großen Bildschirmen: Am Tablet neben der Seitenleiste würde sonst der Name im Kopf gekürzt */}
                <span className="lg:hidden">{kurz[ansicht]}</span>
                <span className="max-lg:hidden">{ansichten[ansicht].label}</span>
              </motion.span>
            </AnimatePresence>
          </span>
          {/* Am schmalen Handy ohne Pfeil: Sonst bleibt neben dem Knopf zu wenig Platz für den Namen („Basti…“) */}
          <ChevronDown className="size-4 text-muted-foreground max-sm:hidden" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-72 rounded-tile p-2">
        <DropdownMenuLabel className="grid grid-cols-1 gap-0.5">
          <span className="font-heading text-h3 font-bold text-foreground">Ansicht als …</span>
          <span className="text-xs font-normal text-muted-foreground">Du siehst die App so, wie diese Rolle sie sieht, immer mit einer erfundenen Testperson.</span>
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuRadioGroup value={ansicht} onValueChange={wechseln}>
          {zurWahl.map((key) => (
            <DropdownMenuRadioItem key={key} value={key} className="items-start rounded-lg py-2">
              <span className="grid grid-cols-1 leading-tight">
                <span className="font-semibold">{ansichten[key].label}</span>
                <span className="text-xs text-muted-foreground">
                  {key === "tutor" && !istTutor && ansicht !== "tutor" ? "Testperson wieder mit Tutor-Bereich" : ansichten[key].beschreibung}
                </span>
              </span>
            </DropdownMenuRadioItem>
          ))}
        </DropdownMenuRadioGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
