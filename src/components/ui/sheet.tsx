"use client"

import * as React from "react"
import { cn } from "@/lib/utils"
import { Dialog as SheetPrimitive } from "radix-ui"

import { Button } from "@/components/ui/button"
import { XIcon } from "lucide-react"

import { useFensterWelle } from "@/components/bewegung/use-fenster-welle"
import { useFokusZurueck } from "@/components/ui/fokus-zurueck"

function Sheet({ ...props }: React.ComponentProps<typeof SheetPrimitive.Root>) {
  return <SheetPrimitive.Root data-slot="sheet" {...props} />
}

function SheetTrigger({
  ...props
}: React.ComponentProps<typeof SheetPrimitive.Trigger>) {
  return <SheetPrimitive.Trigger data-slot="sheet-trigger" {...props} />
}

function SheetClose({
  ...props
}: React.ComponentProps<typeof SheetPrimitive.Close>) {
  return <SheetPrimitive.Close data-slot="sheet-close" {...props} />
}

function SheetPortal({
  ...props
}: React.ComponentProps<typeof SheetPrimitive.Portal>) {
  return <SheetPrimitive.Portal data-slot="sheet-portal" {...props} />
}

function SheetOverlay({
  className,
  ...props
}: React.ComponentProps<typeof SheetPrimitive.Overlay>) {
  return (
    <SheetPrimitive.Overlay
      data-slot="sheet-overlay"
      className={cn(
        "fixed inset-0 z-50 bg-black/30 duration-200 data-open:animate-in data-open:duration-300 data-open:fade-in-0 data-closed:animate-out data-closed:fade-out-0",
        className
      )}
      {...props}
    />
  )
}

/**
 * Wegwischen wie bei einer echten App: Ein Blatt von unten zieht man nach unten weg, eines von links nach links,
 * eines von rechts nach rechts. Das Blatt folgt dem Finger; weit genug (ein Drittel) oder schnell losgelassen geht
 * es zu, sonst federt es zurück. Liegt der Finger in einer Liste, die selbst noch scrollen kann, oder auf etwas zum
 * Zeichnen oder Ziehen (touch-action), scrollt bzw. zeichnet es dort wie gewohnt.
 */
function useWegwischen(side: "top" | "right" | "bottom" | "left", schliessen: React.RefObject<HTMLButtonElement | null>) {
  // Als Zustand statt useRef: Der Inhalt erscheint erst beim Öffnen, dann muss der Effekt neu laufen
  const [el, setEl] = React.useState<HTMLDivElement | null>(null)
  React.useEffect(() => {
    if (!el || side === "top") return
    const senkrecht = side === "bottom"
    const richtung = side === "left" ? -1 : 1
    let start: { x: number; y: number } | null = null
    let aktiv = false
    let weg = 0
    let letzte = { t: 0, weg: 0 }
    let tempo = 0

    /** Gehört die Bewegung etwas im Blatt (Liste, die noch scrollen kann, Zeichenfläche)? */
    const gehoertInnen = (ziel: EventTarget | null) => {
      let k = ziel instanceof Element ? ziel : null
      while (k) {
        const stil = getComputedStyle(k)
        const ta = stil.touchAction
        if (ta !== "auto" && ta !== "manipulation" && !ta.includes(senkrecht ? "pan-y" : "pan-x")) return true
        if (senkrecht) {
          if (k.scrollTop > 0 && /auto|scroll/.test(stil.overflowY)) return true
        } else if (k.scrollWidth > k.clientWidth && /auto|scroll/.test(stil.overflowX)) return true
        if (k === el) break
        k = k.parentElement
      }
      return false
    }

    // Der dunkle Hintergrund wird mit jedem Stück heller, das man das Blatt hinauszieht
    const hintergrund = el.previousElementSibling instanceof HTMLElement && el.previousElementSibling.dataset.slot === "sheet-overlay" ? el.previousElementSibling : null

    const setze = (px: number) => {
      el.style.transform = senkrecht ? `translateY(${px}px)` : `translateX(${px * richtung}px)`
      if (hintergrund) hintergrund.style.opacity = String(Math.max(0, 1 - px / (senkrecht ? el.offsetHeight : el.offsetWidth)))
    }

    const beginn = (e: TouchEvent) => {
      start = null
      aktiv = false
      if (e.touches.length !== 1 || gehoertInnen(e.target)) return
      start = { x: e.touches[0].clientX, y: e.touches[0].clientY }
    }

    const bewegen = (e: TouchEvent) => {
      if (!start || e.touches.length !== 1) return
      const dx = e.touches[0].clientX - start.x
      const dy = e.touches[0].clientY - start.y
      const haupt = (senkrecht ? dy : dx) * richtung
      const quer = senkrecht ? dx : dy
      if (!aktiv) {
        if (Math.abs(dx) < 8 && Math.abs(dy) < 8) return
        // In die andere Richtung oder eher quer: normal scrollen lassen
        if (haupt <= 0 || Math.abs(quer) > haupt) {
          start = null
          return
        }
        aktiv = true
        el.style.transition = "none"
        if (hintergrund) hintergrund.style.transition = "none"
        letzte = { t: e.timeStamp, weg: 0 }
      }
      if (e.cancelable) e.preventDefault()
      weg = Math.max(0, haupt)
      const dt = e.timeStamp - letzte.t
      if (dt > 0) tempo = (weg - letzte.weg) / dt
      letzte = { t: e.timeStamp, weg }
      setze(weg)
    }

    const ende = () => {
      if (!aktiv) {
        start = null
        return
      }
      start = null
      aktiv = false
      const groesse = senkrecht ? el.offsetHeight : el.offsetWidth
      const zu = weg > groesse / 3 || (tempo > 0.5 && weg > 24)
      const ruhig = window.matchMedia("(prefers-reduced-motion: reduce)").matches
      const dauer = ruhig ? 0 : zu ? 180 : 520
      // Zurück schnellt es mit einer Feder, wie an einem Gummiband
      el.style.transition = `transform ${dauer}ms ${zu ? "cubic-bezier(0.2, 0, 0, 1)" : "var(--feder)"}`
      if (hintergrund) hintergrund.style.transition = `opacity ${dauer}ms ease-out`
      if (zu) {
        setze(groesse + 24)
        window.setTimeout(() => {
          // Schon draußen: keine eigene Schließ-Animation mehr, sonst spränge das Blatt kurz zurück
          el.style.animation = "none"
          if (hintergrund) hintergrund.style.animation = "none"
          schliessen.current?.click()
        }, dauer)
      } else {
        el.style.transform = ""
        if (hintergrund) hintergrund.style.opacity = ""
        window.setTimeout(() => {
          if (!aktiv) el.style.transition = ""
        }, dauer)
      }
      weg = 0
      tempo = 0
    }

    el.addEventListener("touchstart", beginn, { passive: true })
    el.addEventListener("touchmove", bewegen, { passive: false })
    el.addEventListener("touchend", ende)
    el.addEventListener("touchcancel", ende)
    return () => {
      el.removeEventListener("touchstart", beginn)
      el.removeEventListener("touchmove", bewegen)
      el.removeEventListener("touchend", ende)
      el.removeEventListener("touchcancel", ende)
    }
  }, [el, side, schliessen])
  return setEl
}

function SheetContent({
  className,
  children,
  side = "right",
  showCloseButton = true,
  onOpenAutoFocus,
  onCloseAutoFocus,
  ...props
}: React.ComponentProps<typeof SheetPrimitive.Content> & {
  side?: "top" | "right" | "bottom" | "left"
  showCloseButton?: boolean
}) {
  const fokus = useFokusZurueck(onOpenAutoFocus, onCloseAutoFocus)
  const schliessen = React.useRef<HTMLButtonElement>(null)
  const wisch = useWegwischen(side, schliessen)
  const fenster = useFensterWelle()
  const ref = React.useCallback(
    (el: HTMLDivElement | null) => {
      wisch(el)
      fenster(el)
    },
    [wisch, fenster]
  )
  return (
    <SheetPortal>
      <SheetOverlay />
      <SheetPrimitive.Content
        ref={ref}
        data-slot="sheet-content"
        data-side={side}
        className={cn(
          // Fährt ganz vom Rand herein und schwingt kurz über. Damit dabei am Rand keine Lücke aufgeht, reicht ein Schatten in
          // der Farbe des Blatts über den Bildschirm hinaus.
          "fixed z-50 flex flex-col gap-4 bg-popover bg-clip-padding text-sm text-popover-foreground duration-200 ease-in data-open:duration-600 data-open:ease-feder-weich data-[side=bottom]:shadow-[0_3rem_0_var(--popover)] data-[side=left]:shadow-[-3rem_0_0_var(--popover)] data-[side=right]:shadow-[3rem_0_0_var(--popover)] data-[side=top]:shadow-[0_-3rem_0_var(--popover)] data-[side=bottom]:inset-x-0 data-[side=bottom]:bottom-0 data-[side=bottom]:h-auto data-[side=bottom]:border-t data-[side=left]:inset-y-0 data-[side=left]:left-0 data-[side=left]:h-full data-[side=left]:w-3/4 data-[side=left]:border-r data-[side=right]:inset-y-0 data-[side=right]:right-0 data-[side=right]:h-full data-[side=right]:w-3/4 data-[side=right]:border-l data-[side=top]:inset-x-0 data-[side=top]:top-0 data-[side=top]:h-auto data-[side=top]:border-b data-[side=left]:sm:max-w-sm data-[side=right]:sm:max-w-sm data-open:animate-in motion-reduce:data-open:fade-in-0 motion-safe:data-[side=bottom]:data-open:slide-in-from-bottom motion-safe:data-[side=left]:data-open:slide-in-from-left motion-safe:data-[side=right]:data-open:slide-in-from-right motion-safe:data-[side=top]:data-open:slide-in-from-top data-closed:animate-out motion-reduce:data-closed:fade-out-0 motion-safe:data-[side=bottom]:data-closed:slide-out-to-bottom motion-safe:data-[side=left]:data-closed:slide-out-to-left motion-safe:data-[side=right]:data-closed:slide-out-to-right motion-safe:data-[side=top]:data-closed:slide-out-to-top",
          className
        )}
        {...props}
        {...fokus}
      >
        {children}
        {/* Unsichtbar: Wegwischen schließt darüber, wie ein Tipp auf „Schließen“ */}
        <SheetPrimitive.Close ref={schliessen} hidden tabIndex={-1} aria-hidden="true" />
        {showCloseButton && (
          <SheetPrimitive.Close data-slot="sheet-close" asChild>
            <Button
              variant="ghost"
              className="absolute top-3 right-3"
              size="icon"
            >
              <XIcon
              />
              <span className="sr-only">Schließen</span>
            </Button>
          </SheetPrimitive.Close>
        )}
      </SheetPrimitive.Content>
    </SheetPortal>
  )
}

function SheetHeader({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="sheet-header"
      className={cn("flex flex-col gap-0.5 p-4", className)}
      {...props}
    />
  )
}

function SheetFooter({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="sheet-footer"
      className={cn("mt-auto flex flex-col gap-2 p-4", className)}
      {...props}
    />
  )
}

function SheetTitle({
  className,
  ...props
}: React.ComponentProps<typeof SheetPrimitive.Title>) {
  return (
    <SheetPrimitive.Title
      data-slot="sheet-title"
      className={cn(
        "font-heading text-h2 text-foreground",
        className
      )}
      {...props}
    />
  )
}

function SheetDescription({
  className,
  ...props
}: React.ComponentProps<typeof SheetPrimitive.Description>) {
  return (
    <SheetPrimitive.Description
      data-slot="sheet-description"
      className={cn("text-sm text-muted-foreground", className)}
      {...props}
    />
  )
}

export {
  Sheet,
  SheetTrigger,
  SheetClose,
  SheetContent,
  SheetHeader,
  SheetFooter,
  SheetTitle,
  SheetDescription,
}
