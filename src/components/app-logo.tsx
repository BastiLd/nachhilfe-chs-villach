import { cn } from "@/lib/utils"

/**
 * Platzhalter-Logo: zwei Sprechblasen, die sich überlappen (Fragen und Erklären).
 * Name und Logo der App sind noch offen; dieses Zeichen lässt sich einfach ersetzen.
 */
export function AppLogo({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 32 32"
      aria-hidden="true"
      className={cn("size-8 shrink-0 text-primary", className)}
    >
      <rect width="32" height="32" rx="9" fill="currentColor" />
      <path
        d="M18.5 12.5h3.75a2.75 2.75 0 0 1 2.75 2.75v3.5a2.75 2.75 0 0 1-2.75 2.75H22v2.1c0 .45-.53.7-.88.42L18.4 21.5h-2.15a2.75 2.75 0 0 1-2.75-2.75"
        fill="none"
        stroke="white"
        strokeOpacity="0.65"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M10.25 7.5h7.5A3.25 3.25 0 0 1 21 10.75v3.5a3.25 3.25 0 0 1-3.25 3.25H13l-3.12 2.5c-.4.32-.88.04-.88-.42V17.4a3.25 3.25 0 0 1-2-3v-3.65A3.25 3.25 0 0 1 10.25 7.5Z"
        fill="white"
      />
      <circle cx="11" cy="12.6" r="1.05" fill="currentColor" />
      <circle cx="14" cy="12.6" r="1.05" fill="currentColor" />
      <circle cx="17" cy="12.6" r="1.05" fill="currentColor" />
    </svg>
  )
}
