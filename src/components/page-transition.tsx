/**
 * Jede Seite gleitet beim Öffnen weich herein. Reine CSS-Animation: Sie braucht kein JavaScript,
 * bleibt nie halb durchsichtig stehen und entfällt bei „weniger Bewegung“.
 * Sie bewegt nur die Deckkraft und versetzt nichts dauerhaft, damit fest stehende Teile
 * (Dialoge, Leisten) innerhalb der Seite richtig sitzen.
 */
export function PageTransition({ children }: { children: React.ReactNode }) {
  return <div className="motion-safe:animate-[seite-herein_0.28s_ease-out]">{children}</div>
}
