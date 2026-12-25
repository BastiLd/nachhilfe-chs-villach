import { BookOpen, BriefcaseBusiness, Calculator, FlaskConical, Globe, Landmark, MonitorCog, Mountain, PenLine, Scale, Sigma, Sun, TrendingUp, type LucideIcon } from "lucide-react"

import { pastell } from "@/components/ds"
import { fachFarbe } from "@/lib/data-design"
import { cn } from "@/lib/utils"

/** Ein Zeichen zu jedem Fach der CHS. Fächer, die eine Schule selbst ergänzt, bekommen ein Buch (`fachBild[fach] ?? BookOpen`). */
export const fachBild: Record<string, LucideIcon | undefined> = {
  Mathematik: Sigma,
  Deutsch: PenLine,
  Englisch: Globe,
  Italienisch: Landmark,
  Spanisch: Sun,
  Slowenisch: Mountain,
  Rechnungswesen: Calculator,
  Betriebswirtschaft: BriefcaseBusiness,
  Wirtschaftsinformatik: MonitorCog,
  Volkswirtschaft: TrendingUp,
  Recht: Scale,
  Naturwissenschaften: FlaskConical,
}

/** Kleine Kachel mit dem Zeichen des Fachs in seiner Farbe, vor dem Namen auf Auswahl-Knöpfen. Reiner Schmuck: Der Name steht daneben. */
export function FachZeichen({ fach, className }: { fach: string; className?: string }) {
  const Icon = fachBild[fach] ?? BookOpen
  return (
    <span aria-hidden="true" className={cn("springt-auf flex size-7 shrink-0 items-center justify-center rounded-[8px]", pastell[fachFarbe(fach)], className)}>
      <Icon className="size-4" strokeWidth={2.25} />
    </span>
  )
}
