"use client"

import type { LucideIcon } from "lucide-react"
import { AnimatePresence, motion } from "motion/react"

import { cn } from "@/lib/utils"

/**
 * Symbol im Senden-Knopf: Bei jedem Senden (`nr` zählt eins weiter) fliegt der Papierflieger nach rechts oben davon, und
 * ein neuer kommt von links unten nach.
 */
export function Abflug({ icon: Icon, nr, className }: { icon: LucideIcon; nr: number; className?: string }) {
  return (
    <span aria-hidden="true" className={cn("inline-grid size-4 shrink-0 place-items-center [&>*]:col-start-1 [&>*]:row-start-1", className)}>
      <AnimatePresence initial={false}>
        <motion.span
          key={nr}
          initial={{ opacity: 0, x: -16, y: 16, scale: 0.5 }}
          animate={{ opacity: 1, x: 0, y: 0, scale: 1, transition: { type: "spring", stiffness: 420, damping: 19, mass: 0.7, delay: 0.16, opacity: { duration: 0.12, delay: 0.16 } } }}
          exit={{ opacity: 0, x: 44, y: -44, scale: 0.7, rotate: 10, transition: { duration: 0.42, ease: [0.5, 0, 0.75, 0.6], opacity: { duration: 0.18, delay: 0.24 } } }}
          className="flex size-full items-center justify-center"
        >
          <Icon className="size-full" />
        </motion.span>
      </AnimatePresence>
    </span>
  )
}
