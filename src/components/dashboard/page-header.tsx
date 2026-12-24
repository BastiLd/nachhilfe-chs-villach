type Props = {
  title: React.ReactNode
  description?: React.ReactNode
  actions?: React.ReactNode
  /** Kleiner Text über dem Titel, z. B. der Bereich */
  eyebrow?: React.ReactNode
}

/**
 * Farbband in den vier Farben der CHS (Türkis :wirtschaft, Rot :medien, Orange :kunst, Dunkelblau aus dem Logo).
 * Reiner Schmuck, der die App als Teil der Schule kenntlich macht.
 */
export function ChsBand({ className = "" }: { className?: string }) {
  return (
    // Die vier Farben schnellen beim Auftritt nacheinander von links heraus (--nr: Platz in der Reihe, globals.css)
    <span aria-hidden="true" className={`flex h-1.5 w-16 overflow-hidden rounded-full ${className}`}>
      {["bg-(--chs-tuerkis)", "bg-(--chs-rot)", "bg-(--chs-orange)", "bg-(--chs-blau) dark:bg-[#6f86a8]"].map((farbe, i) => (
        <span key={farbe} className={`schnellt-heraus flex-1 ${farbe}`} style={{ "--nr": i } as React.CSSProperties} />
      ))}
    </span>
  )
}

/** Seitenkopf: Farbband der Schule, H1 (Open Sans, kräftig), Beschreibung und Aktionen */
export function PageHeader({ title, description, actions, eyebrow }: Props) {
  return (
    // Titel und Aktionen stehen nebeneinander, solange der Titel mindestens 18rem hat; sonst rutschen die
    // Aktionen darunter (z. B. am Tablet neben dem offenen Menü), statt den Titel zu quetschen
    <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-4">
      <div className="grid min-w-[min(18rem,100%)] flex-1 grid-cols-1 gap-1.5">
        <ChsBand className="mb-1" />
        {eyebrow ? <p className="text-label text-marke uppercase dark:text-marke-tief">{eyebrow}</p> : null}
        <h1 className="font-heading text-[1.75rem] leading-[2.125rem] font-extrabold tracking-[-0.015em] md:text-[2.75rem] md:leading-[3rem] md:tracking-[-0.025em]">
          {title}
        </h1>
        {description ? <div className="text-body text-muted-foreground">{description}</div> : null}
      </div>
      {/* Darf schmaler werden: Passen zwei Knöpfe am Handy nicht nebeneinander, stehen sie untereinander */}
      {actions ? <div className="flex max-w-full min-w-0 flex-wrap gap-2">{actions}</div> : null}
    </div>
  )
}
