"use client"

import { useTheme } from "next-themes"
import { Toaster as Sonner, type ToasterProps } from "sonner"
import { CircleCheckIcon, InfoIcon, TriangleAlertIcon, OctagonXIcon, Loader2Icon } from "lucide-react"

const Toaster = ({ ...props }: ToasterProps) => {
  const { theme = "system" } = useTheme()

  return (
    <Sonner
      theme={theme as ToasterProps["theme"]}
      className="toaster group"
      icons={{
        success: (
          <CircleCheckIcon className="size-4 text-gut-text" />
        ),
        info: (
          <InfoIcon className="size-4 text-marke" />
        ),
        warning: (
          <TriangleAlertIcon className="size-4 text-achtung-text" />
        ),
        error: (
          <OctagonXIcon className="size-4 text-schlecht-text" />
        ),
        loading: (
          <Loader2Icon className="size-4 animate-spin" />
        ),
      }}
      style={
        {
          "--normal-bg": "var(--popover)",
          "--normal-text": "var(--popover-foreground)",
          "--normal-border": "var(--border)",
          "--border-radius": "var(--radius)",
          // Sonner bringt eine eigene Schrift mit; Meldungen sollen aussehen wie der Rest der App
          fontFamily: "inherit",
        } as React.CSSProperties
      }
      toastOptions={{
        classNames: {
          toast: "cn-toast",
          title: "font-bold!",
          // Der Knopf in einer Meldung reagiert wie alle anderen auf Zeigen und Drücken
          actionButton: "transition-[opacity,scale] duration-150 hover:opacity-85 motion-safe:active:scale-95",
        },
      }}
      {...props}
    />
  )
}

export { Toaster }
