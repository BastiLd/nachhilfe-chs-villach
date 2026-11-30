"use client"

import Link from "next/link"

import { useAnsicht } from "@/components/shell/use-ansicht"
import { footerLinks } from "@/lib/nav"
import { cn } from "@/lib/utils"

/** Fußzeile unter jeder Seite. Am Handy im Schüler-Bereich bleibt unten Platz für die Leiste. */
export function AppFooter() {
  const { bereich } = useAnsicht()
  return (
    <footer
      className={cn(
        "mx-auto flex w-full max-w-[1400px] flex-col gap-2 px-4 pt-4 pb-8 text-small text-muted-foreground sm:flex-row sm:items-center sm:justify-between md:px-rand",
        bereich === "student" && "max-md:pb-[calc(8rem+env(safe-area-inset-bottom))]"
      )}
    >
      <p>
        Entwickelt von <span className="font-bold text-foreground">Bastian Klaus</span> · SV der CHS Villach
      </p>
      <nav aria-label="Rechtliches" className="-mx-2 flex">
        {footerLinks.map((link) => (
          <Link key={link.href} href={link.href} className="inline-flex min-h-10 items-center rounded-[8px] px-2 underline-offset-2 hover:text-foreground hover:underline">
            {link.title}
          </Link>
        ))}
      </nav>
    </footer>
  )
}
