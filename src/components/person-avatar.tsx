"use client"

import { AvatarFigure, type AvatarCrop } from "@/components/avatar/avatar-figure"
import { FotoBild, useAnzeigeFoto } from "@/components/avatar/foto-bild"
import { hintergrundFarbe } from "@/lib/avatar"
import { useAvatar } from "@/lib/prototype-store"
import { cn } from "@/lib/utils"

const sizes = {
  xs: "size-6 rounded-[8px]",
  sm: "size-8 rounded-[10px]",
  default: "size-10 rounded-[12px]",
  lg: "size-14 rounded-[16px]",
  xl: "size-20 rounded-[20px]",
  "2xl": "size-28 rounded-[28px]",
} as const

type Props = {
  /** Kennung der Person, z. B. "lena-moser" */
  id: string
  size?: keyof typeof sizes
  /** Ausschnitt der Figur; ohne Angabe bei kleinen Bildern nur der Kopf, sonst Kopf und Schultern (ein Foto zeigt immer alles) */
  crop?: AvatarCrop
  /** Blinzeln und Atmen (nur die Figur) */
  lebendig?: boolean
  /** Grüner Punkt für „gerade online“ (nur zeigen, wenn die Person das erlaubt) */
  online?: boolean
  className?: string
}

/**
 * Bild einer Person auf ihrer Pastell-Kachel: das Profilfoto, wenn es eins gibt (und die Schule Fotos erlaubt),
 * sonst die gezeichnete Figur. Reine Dekoration: Der Name steht immer daneben.
 * Aufbau bleibt gleich (äußere Hülle > Kachel), weil manche Seiten die Kachel mit `[&>span:first-child]` anpassen.
 */
export function PersonAvatar({ id, size = "default", crop, lebendig, online, className }: Props) {
  const config = useAvatar(id)
  const { foto, fehler } = useAnzeigeFoto(id)
  const ausschnitt = crop ?? (size === "xs" || size === "sm" || size === "default" ? "kopf" : "buste")
  return (
    <span data-figur="" className={cn("relative inline-flex shrink-0", className)}>
      <span
        // content-visibility: Eine Figur hat rund 200 Teile. Außerhalb des Bildschirms rechnet der Browser sie nicht mit.
        className={cn("relative inline-flex overflow-hidden shadow-[inset_0_-2px_0_rgb(34_48_63/0.06)] [content-visibility:auto]", sizes[size])}
        style={{ background: `radial-gradient(circle at 30% 20%, rgb(255 255 255 / 0.55), transparent 62%), ${hintergrundFarbe[config.hintergrund]}` }}
      >
        {foto ? (
          <>
            <FotoBild src={foto} onFehler={fehler} />
            {/* Feine Kante innen und unten der 3D-Rand wie bei der Figur: hält helle Fotos auf weißen Karten zusammen */}
            <span
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 rounded-[inherit] shadow-[inset_0_0_0_1px_rgb(34_48_63/0.08),inset_0_-2px_0_rgb(34_48_63/0.12)] dark:shadow-[inset_0_0_0_1px_rgb(255_255_255/0.1),inset_0_-2px_0_rgb(0_0_0/0.3)]"
            />
          </>
        ) : (
          <AvatarFigure config={config} crop={ausschnitt} lebendig={lebendig} className="size-full" />
        )}
      </span>
      {online ? (
        <span className="absolute -right-0.5 -bottom-0.5 size-3 rounded-full bg-gut ring-2 ring-card">
          <span className="sr-only">online</span>
        </span>
      ) : null}
    </span>
  )
}
