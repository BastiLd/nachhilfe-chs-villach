type Props = {
  title: React.ReactNode
  description?: React.ReactNode
  actions?: React.ReactNode
  /** Kleiner Text über dem Titel, z. B. der Bereich */
  eyebrow?: React.ReactNode
}

/** Seitenkopf: H1 (Bricolage Grotesque 36/42 ExtraBold), Beschreibung und Aktionen */
export function PageHeader({ title, description, actions, eyebrow }: Props) {
  return (
    // Titel und Aktionen stehen nebeneinander, solange der Titel mindestens 18rem hat; sonst rutschen die
    // Aktionen darunter (z. B. am Tablet neben dem offenen Menü), statt den Titel zu quetschen
    <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-4">
      <div className="grid min-w-[min(18rem,100%)] flex-1 grid-cols-1 gap-1.5">
        {eyebrow ? <p className="text-label text-marke uppercase">{eyebrow}</p> : null}
        <h1 className="font-heading text-[1.75rem] leading-[2.125rem] font-extrabold tracking-[-0.015em] md:text-[2.75rem] md:leading-[3rem] md:tracking-[-0.025em]">
          {title}
        </h1>
        {description ? <div className="text-body text-muted-foreground">{description}</div> : null}
      </div>
      {actions ? <div className="flex shrink-0 flex-wrap gap-2">{actions}</div> : null}
    </div>
  )
}
