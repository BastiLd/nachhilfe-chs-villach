// ===== KI START: Symbol einer Benachrichtigung (ganze Datei) =====
// Jede Art von Benachrichtigung hat ihr Symbol und ihre Farbe, überall gleich: bei der Glocke und unter „Letzte
// Aktivität“. Grün ist etwas Gutes, Rot eine Absage, Gelb eine Frage an dich, Blau eine Nachricht.

import { Bell, BookOpen, CircleCheck, CircleQuestionMark, CircleX, GraduationCap, Inbox, MessageCircle, Newspaper, Reply, ShieldCheck, type LucideIcon } from "lucide-react"

import { SymbolKachel, type KachelTon } from "@/components/ds"
import type { BenachrichtigungArt } from "@/lib/modell"

const stil: Record<BenachrichtigungArt, { icon: LucideIcon; ton: KachelTon }> = {
  anfrage: { icon: Inbox, ton: "lila" },
  bestaetigt: { icon: CircleCheck, ton: "minze" },
  abgelehnt: { icon: CircleX, ton: "rosa" },
  storniert: { icon: CircleX, ton: "rosa" },
  gegenvorschlag: { icon: Reply, ton: "butter" },
  abgeschlossen: { icon: GraduationCap, ton: "butter" },
  nachricht: { icon: MessageCircle, ton: "himmel" },
  kurs: { icon: BookOpen, ton: "pfirsich" },
  neuigkeit: { icon: Newspaper, ton: "himmel" },
  bewerbung: { icon: GraduationCap, ton: "lila" },
  klaerung: { icon: CircleQuestionMark, ton: "butter" },
  daten: { icon: ShieldCheck, ton: "minze" },
  team: { icon: MessageCircle, ton: "himmel" },
  system: { icon: Bell, ton: "himmel" },
}

export function BenachrichtigungSymbol({ art, className }: { art: BenachrichtigungArt; className?: string }) {
  const { icon, ton } = stil[art]
  return <SymbolKachel icon={icon} ton={ton} mass="klein" className={className} />
}
// ===== KI ENDE: Symbol einer Benachrichtigung =====
