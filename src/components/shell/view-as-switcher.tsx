"use client"

import { AnimatePresence, motion } from "motion/react"
import { Backpack, ChevronDown, Eye, GraduationCap, Megaphone, Presentation, Settings, ShieldUser, type LucideIcon } from "lucide-react"

import { PersonAvatar } from "@/components/person-avatar"
import { useAnsichtWahl } from "@/components/shell/use-ansicht-wahl"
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
import { TESTPERSONEN } from "@/lib/modell"
import { ansichten, type Ansicht } from "@/lib/nav"
import { cn } from "@/lib/utils"

const kurz: Record<Ansicht, string> = { schueler: "Schüler", tutor: "Tutor", sv: "SV", lehrperson: "Lehrer", schuladmin: "Admin", plattform: "Plattform" }

const rolle: Record<Ansicht, { icon: LucideIcon; personId: string }> = {
  schueler: { icon: Backpack, personId: TESTPERSONEN.schueler },
  tutor: { icon: GraduationCap, personId: TESTPERSONEN.schueler },
  sv: { icon: Megaphone, personId: TESTPERSONEN.sv },
  lehrperson: { icon: Presentation, personId: TESTPERSONEN.lehrperson },
  schuladmin: { icon: ShieldUser, personId: TESTPERSONEN.schuladmin },
  plattform: { icon: Settings, personId: TESTPERSONEN.plattform },
}

/** Das Gesicht der Testperson, unten rechts das Zeichen der Rolle (die Test-Schülerin gibt es mit und ohne Tutor-Bereich) */
function RollenBild({ ansicht }: { ansicht: Ansicht }) {
  const { icon: Icon, personId } = rolle[ansicht]
  return (
    <span aria-hidden="true" className="relative shrink-0">
      <PersonAvatar id={personId} />
      <span className="absolute -right-1.5 -bottom-1.5 flex size-5.5 items-center justify-center rounded-[7px] bg-marke text-white ring-2 ring-popover">
        <Icon className="size-3.5" />
      </span>
    </span>
  )
}

/**
 * „Ansicht als …“: Wechselt zwischen den Rollen. Im Prototyp steht hinter jeder Rolle eine erfundene
 * Testperson. In der echten App gibt es diesen Umschalter nur für den Plattform-Admin, und auch dort
 * nur mit Testpersonen: Niemand sieht die App mit den Daten einer echten Person.
 */
export function ViewAsSwitcher() {
  // Welche Rollen zur Wahl stehen, steht in use-ansicht-wahl.ts (dieselbe Liste zeigt das Rechtsklick-Menü)
  const { ansicht, zurWahl, wechseln, beschreibung } = useAnsichtWahl()
  const istTest = ansicht !== "plattform"
  // Der Name für Vorlese-Programme enthält auch das kurze Wort, das am Handy auf dem Knopf steht („Lehrer“),
  // damit Sprachsteuerung („Klick auf Lehrer“) den Knopf findet
  const lang = ansichten[ansicht].label
  const woerter = lang.toLowerCase().split(/[^a-zäöüß]+/)
  const knopfName = woerter.includes(kurz[ansicht].toLowerCase()) ? lang : `${lang}, kurz ${kurz[ansicht]}`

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
      <DropdownMenuContent align="end" className="w-80 p-2">
        <DropdownMenuLabel className="grid grid-cols-1 gap-0.5">
          <span className="font-heading text-h3 font-bold text-foreground">Ansicht als …</span>
          <span className="text-xs font-normal text-muted-foreground">Du siehst die App so, wie diese Rolle sie sieht, immer mit einer erfundenen Testperson.</span>
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuRadioGroup className="grid grid-cols-1 gap-1" value={ansicht} onValueChange={(wert) => wechseln(wert as Ansicht)}>
          {zurWahl.map((key) => (
            <DropdownMenuRadioItem key={key} value={key} className="gap-3 rounded-[12px] py-2 data-[state=checked]:bg-marke-hell/60">
              <RollenBild ansicht={key} />
              <span className="grid min-w-0 grid-cols-1 gap-0.5 leading-tight">
                <span className="font-semibold">{ansichten[key].label}</span>
                <span className="text-xs text-muted-foreground">{beschreibung(key)}</span>
              </span>
            </DropdownMenuRadioItem>
          ))}
        </DropdownMenuRadioGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
