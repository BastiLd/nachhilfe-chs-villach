"use client"

import { useTheme } from "next-themes"
import { Toaster as Sonner, type ToasterProps } from "sonner"
import { CircleCheck, Info, Loader2Icon, OctagonX, TriangleAlert } from "lucide-react"

import { SymbolKachel } from "@/components/ds"

// ===== KI START: Aussehen der Meldungen =====
// Meldungen sehen aus wie eine kleine Karte der App: vorne das Symbol auf seiner Kachel (grün: geschafft, blau: gut zu
// wissen, gelb: aufpassen, rot: ging nicht), daneben Titel und Text. Meldungen ohne Art haben statt der Kachel einen
// Strich in der Schulfarbe (globals.css, „Meldungen“). Ein Knopf steht am Handy in voller Breite darunter, damit der
// Text Platz hat und man ihn gut trifft.
// Das Ausrufezeichen setzt sich gegen die mitgebrachten Stile von Sonner durch.
const klassen = {
  toast: "gap-3! rounded-tile! border-0! p-3.5! text-small! shadow-schwebend! ring-1 ring-linie/80 max-sm:flex-wrap",
  icon: "m-0! size-9! [&_svg]:m-0!",
  title: "leading-snug! font-bold!",
  description: "text-[0.8125rem] leading-snug! text-muted-foreground!",
  actionButton:
    "h-9! rounded-[11px]! bg-marke-hell! px-3.5! text-[0.8125rem]! font-bold! text-marke-tief! transition-[background-color,scale]! duration-150 hover:bg-marke/20! motion-safe:active:scale-95 max-sm:m-0! max-sm:basis-full max-sm:justify-center",
}

const Toaster = ({ ...props }: ToasterProps) => {
  const { theme = "system" } = useTheme()

  return (
    <Sonner
      theme={theme as ToasterProps["theme"]}
      className="toaster group"
      icons={{
        success: <SymbolKachel icon={CircleCheck} ton="minze" mass="klein" />,
        info: <SymbolKachel icon={Info} ton="himmel" mass="klein" />,
        warning: <SymbolKachel icon={TriangleAlert} ton="butter" mass="klein" />,
        error: <SymbolKachel icon={OctagonX} ton="rosa" mass="klein" />,
        loading: (
          <span className="flex size-9 items-center justify-center rounded-[11px] bg-vertieft text-muted-foreground">
            <Loader2Icon className="size-[18px] animate-spin" />
          </span>
        ),
      }}
      style={
        {
          "--width": "27rem",
          "--normal-bg": "var(--popover)",
          "--normal-text": "var(--popover-foreground)",
          "--normal-border": "var(--border)",
          "--border-radius": "var(--radius)",
          // Sonner bringt eine eigene Schrift mit; Meldungen sollen aussehen wie der Rest der App
          fontFamily: "inherit",
        } as React.CSSProperties
      }
      toastOptions={{ classNames: klassen }}
      {...props}
    />
  )
}
// ===== KI ENDE: Aussehen der Meldungen =====

export { Toaster }
