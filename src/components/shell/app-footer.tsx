"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"

import { GeheimerName } from "@/components/shell/geheimer-zugang"
import { footerLinks } from "@/lib/nav"
import { appConfig } from "@/lib/config"
import { ECHT } from "@/lib/fassung"
import { OEFFENTLICH } from "@/lib/schloss"
import { cn } from "@/lib/utils"

/**
 * Fußzeile unter jeder Seite. Am Handy bleibt unten Platz für die Leiste, am Computer rechts Platz für den
 * Hilfe-Bot-Knopf (sonst läge er am Seitenende über „Impressum“).
 */
export function AppFooter() {
  const pathname = usePathname()
  // Öffentliche Vorschau: Auf der Startseite ist der Name der geheime Weg zum Plattform-Admin (dreimal tippen)
  const geheim = OEFFENTLICH && !ECHT && pathname === "/"
  const name = appConfig.entwickler
  return (
    <footer
      className={cn(
        "mx-auto flex w-full max-w-[1400px] flex-col gap-2 px-4 pt-4 pb-8 text-small text-muted-foreground sm:flex-row sm:items-center sm:justify-between md:px-rand md:pr-28",
        "max-md:pb-[calc(8rem+env(safe-area-inset-bottom))]"
      )}
    >
      <p>
        Entwickelt von {geheim ? <GeheimerName>{name}</GeheimerName> : <span className="font-bold text-foreground">{name}</span>} · SV der CHS Villach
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
