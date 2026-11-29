"use client"

import { AvatarFigure, type AvatarCrop } from "@/components/avatar/avatar-figure"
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
  /** Ausschnitt; ohne Angabe bei kleinen Bildern nur der Kopf, sonst Kopf und Schultern */
  crop?: AvatarCrop
  /** Blinzeln und Atmen */
  lebendig?: boolean
  /** Grüner Punkt für „gerade online“ (nur zeigen, wenn die Person das erlaubt) */
  online?: boolean
  className?: string
}

/** Avatar einer Person auf ihrer Pastell-Kachel. Reine Dekoration: Der Name steht immer daneben. */
export function PersonAvatar({ id, size = "default", crop, lebendig, online, className }: Props) {
  const config = useAvatar(id)
  const ausschnitt = crop ?? (size === "xs" || size === "sm" || size === "default" ? "kopf" : "buste")
  return (
    <span className={cn("relative inline-flex shrink-0", className)}>
      <span
        className={cn("inline-flex overflow-hidden shadow-[inset_0_-2px_0_rgb(27_31_59/0.06)]", sizes[size])}
        style={{ background: `radial-gradient(circle at 30% 20%, rgb(255 255 255 / 0.55), transparent 62%), ${hintergrundFarbe[config.hintergrund]}` }}
      >
        <AvatarFigure config={config} crop={ausschnitt} lebendig={lebendig} className="size-full" />
      </span>
      {online ? (
        <span className="absolute -right-0.5 -bottom-0.5 size-3 rounded-full bg-gut ring-2 ring-card">
          <span className="sr-only">online</span>
        </span>
      ) : null}
    </span>
  )
}
