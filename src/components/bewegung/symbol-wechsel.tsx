"use client"

import type { LucideIcon } from "lucide-react"
import { AnimatePresence, motion } from "motion/react"

import { cn } from "@/lib/utils"

/**
 * Symbol eines Knopfs, der etwas umschaltet: Das alte dreht sich weg, das neue springt mit Schwung herein.
 * Es zeigt immer das, was der nächste Druck macht (Tabelle, solange das Diagramm zu sehen ist, und umgekehrt),
 * nie den jetzigen Stand. Dasselbe gilt für den Text daneben und den Hinweis (data-tipp).
 */
export function SymbolWechsel({ icon: Icon, className }: { icon: LucideIcon; className?: string }) {
  return (
    <span aria-hidden="true" className={cn("inline-grid size-4 shrink-0 place-items-center [&>*]:col-start-1 [&>*]:row-start-1", className)}>
      <AnimatePresence initial={false}>
        <motion.span
          key={Icon.displayName}
          initial={{ opacity: 0, scale: 0.2, rotate: -110 }}
          animate={{ opacity: 1, scale: 1, rotate: 0 }}
          exit={{ opacity: 0, scale: 0.2, rotate: 110, transition: { duration: 0.16 } }}
          transition={{ type: "spring", stiffness: 420, damping: 15, mass: 0.7, opacity: { duration: 0.12 } }}
          className="flex size-full items-center justify-center"
        >
          <Icon className="size-full" />
        </motion.span>
      </AnimatePresence>
    </span>
  )
}
