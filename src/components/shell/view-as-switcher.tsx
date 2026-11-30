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
import { ansichten, type Ansicht } from "@/lib/nav"
import { useNurSchueler } from "@/lib/prototype-store"
import { cn } from "@/lib/utils"

const kurz: Record<Ansicht, string> = { schueler: "Schüler", tutor: "Tutor", sv: "SV", lehrperson: "Lehrer", schuladmin: "Admin", plattform: "Plattform" }

/**
 * „Ansicht als …“: Wechselt zwischen den Rollen. Im Prototyp steht hinter jeder Rolle eine erfundene
 * Testperson. In der echten App gibt es diesen Umschalter nur für den Plattform-Admin, und auch dort
 * nur mit Testpersonen: Niemand sieht die App mit den Daten einer echten Person.
 */
export function ViewAsSwitcher() {
  const router = useRouter()
  const { ansicht, istTutor } = useAnsicht()
  const [, setNurSchueler] = useNurSchueler()
  const istTest = ansicht !== "plattform"

  function wechseln(value: string) {
    const ziel = value as Ansicht
    if (ziel === "schueler") setNurSchueler(true)
    if (ziel === "tutor") setNurSchueler(false)
    router.push(ansichten[ziel].home)
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant="outline"
          size="sm"
          className={cn("h-10 gap-1.5 rounded-[8px] pr-2 pl-2 md:h-9 md:gap-2 md:pr-2.5", istTest && "border-lila bg-lila/50 hover:bg-lila dark:border-lila")}
          aria-label={`Ansicht als ${ansichten[ansicht].label}. Ansicht wechseln`}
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
                <span className="sm:hidden">{kurz[ansicht]}</span>
                <span className="max-sm:hidden">{ansichten[ansicht].label}</span>
              </motion.span>
            </AnimatePresence>
          </span>
          <ChevronDown className="size-4 text-muted-foreground" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-72 rounded-tile p-2">
        <DropdownMenuLabel className="grid grid-cols-1 gap-0.5">
          <span className="font-heading text-h3">Ansicht als …</span>
          <span className="text-xs font-normal text-muted-foreground">Du siehst die App so, wie diese Rolle sie sieht, immer mit einer erfundenen Testperson.</span>
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuRadioGroup value={ansicht} onValueChange={wechseln}>
          {(Object.keys(ansichten) as Ansicht[]).map((key) => (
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
