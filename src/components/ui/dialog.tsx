"use client"

import * as React from "react"
import { cn } from "@/lib/utils"
import { Dialog as DialogPrimitive } from "radix-ui"

import { Button } from "@/components/ui/button"
import { XIcon } from "lucide-react"

import { useFensterWelle } from "@/components/bewegung/use-fenster-welle"
import { useFokusZurueck } from "@/components/ui/fokus-zurueck"

function Dialog({
  ...props
}: React.ComponentProps<typeof DialogPrimitive.Root>) {
  return <DialogPrimitive.Root data-slot="dialog" {...props} />
}

function DialogTrigger({
  ...props
}: React.ComponentProps<typeof DialogPrimitive.Trigger>) {
  return <DialogPrimitive.Trigger data-slot="dialog-trigger" {...props} />
}

function DialogPortal({
  ...props
}: React.ComponentProps<typeof DialogPrimitive.Portal>) {
  return <DialogPrimitive.Portal data-slot="dialog-portal" {...props} />
}

function DialogClose({
  ...props
}: React.ComponentProps<typeof DialogPrimitive.Close>) {
  return <DialogPrimitive.Close data-slot="dialog-close" {...props} />
}

function DialogOverlay({
  className,
  ...props
}: React.ComponentProps<typeof DialogPrimitive.Overlay>) {
  return (
    <DialogPrimitive.Overlay
      data-slot="dialog-overlay"
      className={cn(
        // Bewusst ohne Unschärfe (backdrop-blur): Auf einem Gerät blieb die Schicht einmal unscharf über der nächsten Seite liegen
        "fixed inset-0 isolate z-50 bg-black/30 duration-150 data-open:animate-in data-open:duration-300 data-open:fade-in-0 data-closed:animate-out data-closed:fade-out-0",
        className
      )}
      {...props}
    />
  )
}

function DialogContent({
  className,
  children,
  showCloseButton = true,
  onOpenAutoFocus,
  onCloseAutoFocus,
  ...props
}: React.ComponentProps<typeof DialogPrimitive.Content> & {
  showCloseButton?: boolean
}) {
  const fokus = useFokusZurueck(onOpenAutoFocus, onCloseAutoFocus)
  const fenster = useFensterWelle()
  return (
    <DialogPortal>
      <DialogOverlay />
      <DialogPrimitive.Content
        ref={fenster}
        data-slot="dialog-content"
        className={cn(
          // --fenster-rand: der Abstand zum Rand. Kopf und Fuß rechnen damit und reichen so genau bis an die Kante.
          "[--fenster-rand:1.25rem] sm:[--fenster-rand:1.5rem]",
          // Springt mit einer Feder auf; der Inhalt kommt kurz danach der Reihe nach (globals.css)
          "fixed top-1/2 left-1/2 z-50 grid w-full max-w-[calc(100%-2rem)] grid-cols-1 -translate-x-1/2 -translate-y-1/2 gap-5 rounded-card bg-popover p-(--fenster-rand) text-body text-popover-foreground shadow-schwebend ring-1 ring-linie duration-150 outline-none data-open:duration-550 data-open:ease-feder sm:max-w-sm data-open:animate-in data-open:fade-in-0 motion-safe:data-open:slide-in-from-bottom-6 motion-safe:data-open:zoom-in-90 data-closed:animate-out data-closed:fade-out-0 motion-safe:data-closed:slide-out-to-bottom-3 motion-safe:data-closed:zoom-out-95",
          className
        )}
        {...props}
        {...fokus}
      >
        {children}
        {showCloseButton && (
          <DialogPrimitive.Close data-slot="dialog-close" asChild>
            <Button
              variant="ghost"
              className="absolute top-2 right-2"
              size="icon"
            >
              <XIcon
              />
              <span className="sr-only">Schließen</span>
            </Button>
          </DialogPrimitive.Close>
        )}
      </DialogPrimitive.Content>
    </DialogPortal>
  )
}

function DialogHeader({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="dialog-header"
      className={cn("flex flex-col gap-2", className)}
      {...props}
    />
  )
}

function DialogFooter({
  className,
  showCloseButton = false,
  children,
  ...props
}: React.ComponentProps<"div"> & {
  showCloseButton?: boolean
}) {
  return (
    <div
      data-slot="dialog-footer"
      className={cn(
        "-mx-(--fenster-rand) -mb-(--fenster-rand) flex flex-col-reverse gap-2.5 rounded-b-card border-t border-linie/80 bg-[color-mix(in_oklab,var(--ds-vertieft)_55%,var(--ds-karte))] px-(--fenster-rand) py-4 sm:flex-row sm:flex-wrap sm:justify-end",
        // Sehr schmale Handys: Eine lange Aufschrift bricht um, statt aus dem Fenster zu ragen
        "max-[359px]:*:data-[slot=button]:h-auto max-[359px]:*:data-[slot=button]:min-h-10 max-[359px]:*:data-[slot=button]:py-2 max-[359px]:*:data-[slot=button]:whitespace-normal",
        className
      )}
      {...props}
    >
      {children}
      {showCloseButton && (
        <DialogPrimitive.Close asChild>
          <Button variant="outline">Schließen</Button>
        </DialogPrimitive.Close>
      )}
    </div>
  )
}

function DialogTitle({
  className,
  ...props
}: React.ComponentProps<typeof DialogPrimitive.Title>) {
  return (
    <DialogPrimitive.Title
      data-slot="dialog-title"
      className={cn(
        // Rechts frei für das X: Lange Titel brechen davor um, statt darunter zu laufen
        "pr-7 font-heading text-h2",
        className
      )}
      {...props}
    />
  )
}

function DialogDescription({
  className,
  ...props
}: React.ComponentProps<typeof DialogPrimitive.Description>) {
  return (
    <DialogPrimitive.Description
      data-slot="dialog-description"
      className={cn(
        "text-sm text-muted-foreground *:[a]:underline *:[a]:underline-offset-3 *:[a]:hover:text-foreground",
        className
      )}
      {...props}
    />
  )
}

export {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogOverlay,
  DialogPortal,
  DialogTitle,
  DialogTrigger,
}
