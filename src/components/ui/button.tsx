import * as React from "react"
import { cva, type VariantProps } from "class-variance-authority"
import { cn } from "@/lib/utils"
import { Slot } from "radix-ui"

// Knöpfe laut Design-System: Radius 12 px, Schrift „Button“ 15/20 Bold.
// Gefüllte Knöpfe sind leicht dreidimensional (Schatten „3D-Knopf“) und sinken beim Drücken ein.
// `feder-knopf` (globals.css): schnell hinunter, mit Feder wieder herauf. Neigen und Wackeln kommen für alle Knöpfe der App
// aus components/bewegung/knopf-physik.ts.
const buttonVariants = cva(
  "group/button inline-flex shrink-0 items-center justify-center rounded-lg border border-transparent bg-clip-padding font-bold whitespace-nowrap feder-knopf outline-none select-none focus-visible:ring-3 focus-visible:ring-ring/40 disabled:pointer-events-none disabled:opacity-50 aria-invalid:border-destructive aria-invalid:ring-3 aria-invalid:ring-destructive/20 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
  {
    variants: {
      variant: {
        default:
          "bg-primary text-primary-foreground shadow-knopf hover:bg-[color-mix(in_oklch,var(--primary),white_8%)] active:not-aria-[haspopup]:translate-y-[3px] active:not-aria-[haspopup]:shadow-knopf-gedrueckt",
        cta: "bg-cta text-auf-cta shadow-knopf hover:bg-[color-mix(in_oklch,var(--ds-akzent),white_8%)] active:not-aria-[haspopup]:translate-y-[3px] active:not-aria-[haspopup]:shadow-knopf-gedrueckt",
        outline:
          "border-border bg-card text-foreground shadow-[0_2px_0_var(--ds-linie)] hover:bg-muted active:not-aria-[haspopup]:translate-y-[2px] active:not-aria-[haspopup]:shadow-none aria-expanded:bg-muted",
        // Knöpfe ohne 3D-Kante zeigen das Drücken über die Farbe (etwas kräftiger als beim Zeigen) und geben ein wenig nach
        secondary:
          "bg-secondary text-secondary-foreground hover:bg-[color-mix(in_oklch,var(--secondary),var(--primary)_10%)] active:bg-[color-mix(in_oklch,var(--secondary),var(--primary)_18%)] motion-safe:active:scale-[0.97] aria-expanded:bg-secondary",
        ghost: "text-foreground hover:bg-muted active:bg-[color-mix(in_oklch,var(--muted),var(--foreground)_8%)] motion-safe:active:scale-[0.96] aria-expanded:bg-muted",
        destructive:
          "bg-destructive/10 text-schlecht-text hover:bg-destructive/20 active:bg-destructive/30 focus-visible:ring-destructive/20 dark:bg-destructive/20 dark:hover:bg-destructive/30 dark:active:bg-destructive/40 dark:focus-visible:ring-destructive/50",
        success: "bg-gut-flaeche text-white shadow-knopf hover:brightness-110 active:translate-y-[3px] active:shadow-knopf-gedrueckt",
        gefahr: "bg-gefahr text-white shadow-knopf hover:brightness-110 active:translate-y-[3px] active:shadow-knopf-gedrueckt",
        link: "text-primary underline-offset-4 hover:underline active:opacity-75",
      },
      size: {
        default: "h-10 gap-2 px-4 text-knopf",
        xs: "h-7 gap-1 rounded-md px-2 text-xs [&_svg:not([class*='size-'])]:size-3",
        sm: "h-8 gap-1.5 rounded-[10px] px-3 text-small font-bold [&_svg:not([class*='size-'])]:size-3.5",
        lg: "h-12 gap-2 px-5 text-knopf",
        xl: "h-14 gap-2.5 rounded-tile px-6 text-base",
        icon: "size-10",
        "icon-xs": "size-6 rounded-md [&_svg:not([class*='size-'])]:size-3",
        "icon-sm": "size-8 rounded-[10px]",
        "icon-lg": "size-11",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
)

function Button({
  className,
  variant = "default",
  size = "default",
  asChild = false,
  ...props
}: React.ComponentProps<"button"> &
  VariantProps<typeof buttonVariants> & {
    asChild?: boolean
  }) {
  const Comp = asChild ? Slot.Root : "button"

  return (
    <Comp
      data-slot="button"
      data-variant={variant}
      data-size={size}
      className={cn(buttonVariants({ variant, size, className }))}
      {...props}
    />
  )
}

export { Button, buttonVariants }
