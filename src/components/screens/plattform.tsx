"use client"

// Plattform-Bereich (Testperson: Plattform-Admin). Drei Screens: Schulen, Werbung & Lizenzen, Schuladmins.
// Alles kommt aus dem Bestand (`d.schulen`) und wird über Aktionen geändert.
// Datenschutz: Von anderen Schulen sieht die Plattform nur Zahlen, nie einzelne Schülerinnen oder Schüler.
// Schuladmins sind erwachsene Mitarbeitende der Schule; nur sie stehen hier mit Namen und Schul-Adresse.

import { useState } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { AnimatePresence, motion } from "motion/react"
import {
  ArrowRight,
  Ban,
  Building2,
  CalendarClock,
  Check,
  Gift,
  Infinity as Unendlich,
  Mail,
  Megaphone,
  Plus,
  ShieldCheck,
  SlidersHorizontal,
  Trash2,
  UserPlus,
  Users,
  type LucideIcon,
} from "lucide-react"
import { toast } from "sonner"

import { Feld, Hinweis, Leer, Rueckfrage } from "@/components/bausteine"
import { StatTile } from "@/components/dashboard/stat-tile"
import { MailAdresse, StatusBadge } from "@/components/ds"
import { PersonAvatar } from "@/components/person-avatar"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Textarea } from "@/components/ui/textarea"
import { lizenzSetzen, schuladminEinladen, schuladminEntfernen, schuleAnlegen, schulNotiz } from "@/lib/aktionen"
import { hintergrundName } from "@/lib/avatar"
import { personId as idAusName } from "@/lib/beispiel"
import { appConfig } from "@/lib/config"
import { fachFarbKlasse } from "@/lib/data-design"
import { datumZahlen, plusTage } from "@/lib/dates"
import { lizenzStand, lizenzWechselText, zahlStand } from "@/lib/finanzen"
import { SCHULE_ID, TESTPERSONEN, type FachFarbe, type LizenzStufe, type Schule } from "@/lib/modell"
import { lizenzStufen, useDaten } from "@/lib/prototype-store"
import { deutsch } from "@/lib/suche"
import { cn } from "@/lib/utils"

const stufenReihenfolge: LizenzStufe[] = ["werbung-wenig", "werbung-normal", "einmalig", "jaehrlich", "freigestellt"]

const stufenSymbol: Record<LizenzStufe, LucideIcon> = {
  "werbung-wenig": Megaphone,
  "werbung-normal": Megaphone,
  einmalig: Unendlich,
  jaehrlich: CalendarClock,
  freigestellt: Gift,
}

const KEINE_WERBUNG_U14 = "An Schulen mit Kindern unter 14 gibt es keine Werbung."

// Schrift auf Pastell: im dunklen Design sind die Pastelltöne dunkel, darum dort eine helle Schrift
const gruenAufMinze = "bg-minze text-gut-text"
// Hell: dunkleres Orange als der Akzent-Ton, sonst reicht der Kontrast für kleine Schrift nicht (3,4 : 1)
const orangeAufPfirsich = "bg-pfirsich text-[#9a3a12] dark:text-cta-tief"

/** 1871 → „1.871“ (ohne Intl, damit Server und Browser sicher dasselbe schreiben) */
const zahl = (n: number) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ".")

/** Kürzel für die Kachel: „CHS“, „BG“, „HTL“; sonst die Anfangsbuchstaben */
function kuerzel(name: string) {
  const teile = name.split(/[\s/]+/).filter(Boolean)
  const erstes = teile[0] ?? "?"
  if (erstes.length <= 4 && erstes === erstes.toUpperCase()) return erstes.slice(0, 3)
  return teile
    .map((w) => w[0]?.toUpperCase() ?? "")
    .join("")
    .slice(0, 3)
}

/**
 * Was bezahlt ist, aus den Rechnungen (dieselbe Quelle wie unter „Finanzen“): „bis 30.09.2027“, „dauerhaft“ oder
 * die offene Rechnung. Eine einmalige Lizenz heißt erst nach der Zahlung „dauerhaft“.
 */
function BezahltText({ schule }: { schule: Schule }) {
  const d = useDaten()
  const stand = lizenzStand(d, schule)
  const offen = stand.offen
  const rechnung = offen ? (
    <span className={zahlStand(offen, d.heute) === "ueberfaellig" ? "text-schlecht-text" : "text-achtung-text"}>
      Rechnung <span className="whitespace-nowrap">{offen.nummer}</span> {zahlStand(offen, d.heute) === "ueberfaellig" ? "überfällig" : "offen"}
    </span>
  ) : null
  if (schule.lizenz === "jaehrlich") {
    if (!stand.bezahltBis) return rechnung ?? <>noch keine Rechnung</>
    return (
      <>
        bis {datumZahlen(stand.bezahltBis)}
        {rechnung ? <>, {rechnung}</> : null}
      </>
    )
  }
  if (schule.lizenz === "einmalig") return stand.bezahltEinmalig ? <>dauerhaft</> : (rechnung ?? <>noch keine Rechnung</>)
  return <>entfällt</>
}

function SchulKachel({ schule, className }: { schule: Schule; className?: string }) {
  return (
    <span aria-hidden="true" className={cn("flex size-12 shrink-0 items-center justify-center rounded-tile font-heading text-h3 text-tinte", fachFarbKlasse[schule.farbe], className)}>
      {kuerzel(schule.name)}
    </span>
  )
}

function StufeBadge({ stufe }: { stufe: LizenzStufe }) {
  const Icon = stufenSymbol[stufe]
  return (
    <span className={cn("inline-flex h-7 w-fit items-center gap-1.5 rounded-[8px] px-2.5 text-xs font-bold whitespace-nowrap", lizenzStufen[stufe].mitWerbung ? orangeAufPfirsich : gruenAufMinze)}>
      <Icon className="size-3.5" aria-hidden="true" />
      {lizenzStufen[stufe].name}
    </span>
  )
}

function Unter14Badge() {
  return (
    <span className="inline-flex h-7 w-fit items-center gap-1.5 rounded-[8px] bg-himmel px-2.5 text-xs font-bold whitespace-nowrap text-[#1f5d99] dark:text-foreground">
      <ShieldCheck className="size-3.5" aria-hidden="true" />
      Kinder unter 14
    </span>
  )
}

/**
 * Auswahl der Lizenz. An Schulen mit Kindern unter 14 sind die Stufen mit Werbung gesperrt.
 * Werbefrei kostet: Der Hinweis sagt, welche Rechnung dabei entstanden ist oder storniert wurde, mit Weg zu den Finanzen.
 */
function LizenzWahl({ schule, id, className }: { schule: Schule; id?: string; className?: string }) {
  const router = useRouter()
  return (
    <Select
      value={schule.lizenz}
      onValueChange={(wert) => {
        const stufe = wert as LizenzStufe
        if (stufe === schule.lizenz) return
        const ergebnis = lizenzSetzen(schule.id, stufe)
        const s = lizenzStufen[stufe]
        const rechnungen = lizenzWechselText(ergebnis)
        toast.success(`${schule.name}: ${s.name}`, {
          description: rechnungen ?? `${s.mitWerbung ? s.werbung : "Keine Werbung"} · ${s.preis}`,
          ...(rechnungen ? { duration: 8000, action: { label: "Zu den Finanzen", onClick: () => router.push("/plattform/finanzen") } } : {}),
        })
      }}
    >
      {/* Am Handy ist die Spalte schmal: Name und Preis brechen dann in eine zweite Zeile um, statt abgeschnitten zu werden */}
      <SelectTrigger id={id} aria-label={id ? undefined : `Lizenz für ${schule.name}`} className={cn("w-full text-left whitespace-normal data-[size=default]:h-auto data-[size=default]:min-h-10 *:data-[slot=select-value]:line-clamp-2", className)}>
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        {stufenReihenfolge.map((k) => (
          <SelectItem key={k} value={k} disabled={schule.unter14 && lizenzStufen[k].mitWerbung} className="min-h-10">
            {lizenzStufen[k].name} · {lizenzStufen[k].preis}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  )
}

function WerbungText({ stufe }: { stufe: LizenzStufe }) {
  const s = lizenzStufen[stufe]
  return (
    <span className="inline-flex items-center gap-1.5">
      {s.mitWerbung ? <Megaphone className="size-4 shrink-0 text-cta-tief" aria-hidden="true" /> : <Ban className="size-4 shrink-0 text-gut" aria-hidden="true" />}
      {s.mitWerbung ? s.werbung : "Keine Werbung"}
    </span>
  )
}

// ---------------------------------------------------------------------------
// Schulen
// ---------------------------------------------------------------------------

export function SchulenScreen() {
  const d = useDaten()
  // Offen und Inhalt getrennt: Beim Schließen bleibt die Schule stehen, bis der Dialog ausgeblendet ist
  const [detailId, setDetailId] = useState<string | null>(null)
  const [detailOffen, setDetailOffen] = useState(false)
  const [neuOffen, setNeuOffen] = useState(false)
  const detail = d.schulen.find((s) => s.id === detailId)

  const nutzer = d.schulen.reduce((summe, s) => summe + s.zahlen.nutzer, 0)
  const sessions = d.schulen.reduce((summe, s) => summe + s.zahlen.sessionsMonat, 0)
  const werbefrei = d.schulen.filter((s) => !lizenzStufen[s.lizenz].mitWerbung).length
  const pilotName = d.schulen.find((s) => s.id === SCHULE_ID)?.name ?? appConfig.schoolName
  const seitKurzem = plusTage(d.heute, -30)
  const neue = d.schulen.filter((s) => s.seit >= seitKurzem).length

  return (
    <div className="grid grid-cols-1 gap-gross">
      <section aria-label="Kennzahlen" className="grid grid-cols-1 gap-klein sm:grid-cols-2 xl:grid-cols-4">
        <StatTile label="Schulen" value={d.schulen.length} icon={Building2} farbe="lila" hint={neue ? `${neue} neu in den letzten 30 Tagen` : "keine neue in den letzten 30 Tagen"} />
        <StatTile label="Nutzer gesamt" value={zahl(nutzer)} icon={Users} farbe="himmel" hint="über alle Schulen, nur als Zahl" />
        <StatTile label="Sessions im Monat" value={zahl(sessions)} icon={CalendarClock} farbe="minze" hint="in den letzten vier Schulwochen" />
        <StatTile label="Werbefrei" value={`${werbefrei} / ${d.schulen.length}`} icon={ShieldCheck} farbe="pfirsich" hint="bezahlt oder freigestellt" />
      </section>

      <Hinweis art="datenschutz" titel="Nur Zahlen, keine einzelnen Personen">
        <p>
          Von anderen Schulen siehst du hier nur Zahlen und die Schuladmins, nie einzelne Schülerinnen oder Schüler. „Zur Verwaltung“ gibt es im Prototyp nur bei der
          eigenen Pilotschule ({pilotName}): Dort schaust du als Testperson herein, nicht mit einem echten Konto.
        </p>
      </Hinweis>

      <ul className="grid grid-cols-1 gap-klein lg:grid-cols-2 2xl:grid-cols-3">
        <AnimatePresence initial={false}>
          {d.schulen.map((s) => (
            <motion.li
              key={s.id}
              layout
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.9 }}
              transition={{ type: "spring", stiffness: 320, damping: 26 }}
              className="grid grid-cols-1 content-start gap-4 rounded-card bg-card p-5 shadow-weich ring-1 ring-linie/70"
            >
              <div className="flex items-start gap-3">
                <SchulKachel schule={s} />
                <div className="grid min-w-0 flex-1 grid-cols-1 gap-0.5">
                  <h2 className="font-heading text-h3 [overflow-wrap:anywhere]">{s.name}</h2>
                  <p className="text-small text-muted-foreground">
                    {s.ort} · seit {datumZahlen(s.seit)}
                  </p>
                </div>
              </div>
              <div className="flex flex-wrap gap-2">
                <StufeBadge stufe={s.lizenz} />
                {s.unter14 ? <Unter14Badge /> : null}
              </div>
              <dl className="grid grid-cols-3 gap-2 rounded-tile bg-vertieft/70 p-3 text-center">
                <div>
                  <dt className="text-label text-muted-foreground uppercase">Nutzer</dt>
                  <dd className="font-heading text-h3 tabular-nums">{zahl(s.zahlen.nutzer)}</dd>
                </div>
                <div>
                  <dt className="text-label text-muted-foreground uppercase">Tutoren</dt>
                  <dd className="font-heading text-h3 tabular-nums">{zahl(s.zahlen.tutoren)}</dd>
                </div>
                <div>
                  <dt className="text-label text-muted-foreground uppercase">Sessions</dt>
                  <dd className="font-heading text-h3 tabular-nums">{zahl(s.zahlen.sessionsMonat)}</dd>
                </div>
              </dl>
              <div className="flex flex-wrap gap-2">
                <Button
                  variant="outline"
                  className="flex-1"
                  onClick={() => {
                    setDetailId(s.id)
                    setDetailOffen(true)
                  }}
                >
                  <SlidersHorizontal />
                  Details
                  <span className="sr-only">: {s.name}</span>
                </Button>
                {s.id === SCHULE_ID ? (
                  <Button asChild variant="secondary" className="flex-1">
                    <Link href="/admin">
                      Zur Verwaltung
                      <ArrowRight />
                    </Link>
                  </Button>
                ) : null}
              </div>
            </motion.li>
          ))}
        </AnimatePresence>
        <motion.li layout transition={{ type: "spring", stiffness: 320, damping: 26 }}>
          <button
            type="button"
            onClick={() => setNeuOffen(true)}
            className="flex size-full min-h-40 flex-col items-center justify-center gap-2 rounded-card border-2 border-dashed border-linie text-muted-foreground transition-colors outline-none hover:border-marke/50 hover:text-marke focus-visible:ring-3 focus-visible:ring-ring/50"
          >
            <Plus className="size-7" aria-hidden="true" />
            <span className="font-bold">Schule hinzufügen</span>
          </button>
        </motion.li>
      </ul>

      <Dialog open={detailOffen && !!detail} onOpenChange={setDetailOffen}>
        <DialogContent className="max-h-[calc(100dvh-2rem)] overflow-y-auto sm:max-w-lg">{detail ? <SchulDetails key={detail.id} schule={detail} onWeg={() => setDetailOffen(false)} /> : null}</DialogContent>
      </Dialog>

      <Dialog open={neuOffen} onOpenChange={setNeuOffen}>
        <DialogContent className="max-h-[calc(100dvh-2rem)] overflow-y-auto sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>Schule hinzufügen</DialogTitle>
            <DialogDescription>Die Schule erscheint sofort in der Liste. Schuladmins lädst du danach ein.</DialogDescription>
          </DialogHeader>
          <SchuleNeuFormular vorhandene={d.schulen} onFertig={() => setNeuOffen(false)} />
        </DialogContent>
      </Dialog>
    </div>
  )
}

/**
 * Inhalt des Dialogs „Details“: Lizenz, bezahlt bis, Notiz, Schuladmins.
 * `onWeg` schließt den Dialog, wenn ein Link darin auf eine andere Seite führt: Die Seite bleibt im
 * Hintergrund erhalten, sonst stünde der Dialog beim Zurückkommen noch offen.
 */
function SchulDetails({ schule, onWeg }: { schule: Schule; onWeg: () => void }) {
  const [notiz, setNotiz] = useState(schule.notiz)
  const geaendert = notiz.trim() !== schule.notiz

  function notizSpeichern() {
    if (!geaendert) return
    schulNotiz(schule.id, notiz.trim())
    setNotiz(notiz.trim())
    toast.success("Notiz gespeichert")
  }

  return (
    <>
      <DialogHeader>
        <div className="flex items-center gap-3 pr-8">
          <SchulKachel schule={schule} />
          <div className="grid min-w-0 grid-cols-1 gap-0.5">
            <DialogTitle className="[overflow-wrap:anywhere]">{schule.name}</DialogTitle>
            <DialogDescription>
              {schule.ort} · dabei seit {datumZahlen(schule.seit)}
            </DialogDescription>
          </div>
        </div>
      </DialogHeader>

      <dl className="grid grid-cols-3 gap-2 rounded-tile bg-vertieft/70 p-3 text-center">
        <div>
          <dt className="text-label text-muted-foreground uppercase">Nutzer</dt>
          <dd className="font-heading text-h3 tabular-nums">{zahl(schule.zahlen.nutzer)}</dd>
        </div>
        <div>
          <dt className="text-label text-muted-foreground uppercase">Tutoren</dt>
          <dd className="font-heading text-h3 tabular-nums">{zahl(schule.zahlen.tutoren)}</dd>
        </div>
        <div>
          <dt className="text-label text-muted-foreground uppercase">Sessions</dt>
          <dd className="font-heading text-h3 tabular-nums">{zahl(schule.zahlen.sessionsMonat)}</dd>
        </div>
      </dl>

      <div className="grid grid-cols-1 gap-4">
        <Feld label="Lizenz" hinweis={schule.unter14 ? KEINE_WERBUNG_U14 : "Werbung erscheint nur auf der Startseite der Schülerinnen und Schüler."}>
          {(id) => <LizenzWahl schule={schule} id={id} />}
        </Feld>

        <dl className="grid grid-cols-2 gap-3">
          <div className="grid grid-cols-1 gap-1">
            <dt className="text-label text-muted-foreground uppercase">Werbung</dt>
            <dd className="text-small font-bold">
              <WerbungText stufe={schule.lizenz} />
            </dd>
          </div>
          <div className="grid grid-cols-1 gap-1">
            <dt className="text-label text-muted-foreground uppercase">Bezahlt</dt>
            <dd className="text-small font-bold">
              <BezahltText schule={schule} />
            </dd>
          </div>
        </dl>

        <Feld label="Notiz zur Abmachung" hinweis="Nur zur Abmachung mit der Schule. Bitte keine Angaben zu einzelnen Personen.">
          {(id) => (
            <Textarea id={id} value={notiz} maxLength={300} rows={2} placeholder="z. B. Partnerschule, zahlt ab dem nächsten Schuljahr" onChange={(e) => setNotiz(e.target.value)} onBlur={notizSpeichern} />
          )}
        </Feld>
        <div className="flex items-center justify-between gap-3">
          <p className="text-xs text-muted-foreground" aria-live="polite">
            {geaendert ? "Noch nicht gespeichert" : "Notiz ist gespeichert"}
          </p>
          <Button size="sm" variant="secondary" className="h-10" disabled={!geaendert} onClick={notizSpeichern}>
            <Check />
            Notiz speichern
          </Button>
        </div>
      </div>

      <section className="grid grid-cols-1 gap-2" aria-label="Schuladmins dieser Schule">
        <div className="flex items-center justify-between gap-3">
          <h3 className="font-heading text-h3">Schuladmins</h3>
          <Button asChild size="sm" variant="ghost" className="h-10">
            <Link href="/plattform/schuladmins" onClick={onWeg}>
              Verwalten
              <ArrowRight />
            </Link>
          </Button>
        </div>
        {schule.admins.length ? (
          <ul className="grid grid-cols-1 gap-2">
            {schule.admins.map((a) => (
              <li key={a.id} className="flex items-center gap-3 rounded-tile bg-vertieft/70 p-2.5">
                <AdminBild id={a.id} status={a.status} />
                <span className="grid min-w-0 flex-1 grid-cols-1">
                  <span className="font-bold text-pretty">{a.name}</span>
                  <MailAdresse adresse={a.email} className="text-xs text-muted-foreground" />
                </span>
                <StatusBadge status={a.status} />
              </li>
            ))}
          </ul>
        ) : (
          <p className="rounded-tile border-2 border-dashed border-linie p-3 text-small text-muted-foreground">Noch niemand eingeladen. Ohne Schuladmin kann die Schule nicht starten.</p>
        )}
      </section>

      {schule.id === SCHULE_ID ? (
        <Button asChild variant="secondary">
          <Link href="/admin" onClick={onWeg}>
            Zur Verwaltung der Schule
            <ArrowRight />
          </Link>
        </Button>
      ) : null}
    </>
  )
}

const schulFarben: FachFarbe[] = ["himmel", "rosa", "minze", "pfirsich", "butter", "lila"]

function SchuleNeuFormular({ vorhandene, onFertig }: { vorhandene: Schule[]; onFertig: () => void }) {
  const [name, setName] = useState("")
  const [ort, setOrt] = useState("")
  const [farbe, setFarbe] = useState<FachFarbe>("himmel")
  const [unter14, setUnter14] = useState(false)
  const [geprueft, setGeprueft] = useState(false)

  const nameSauber = name.trim().replace(/\s+/g, " ")
  // Gleich ist auch „BORG Völkermarkt“ und „Borg Volkermarkt“: Beide bekämen dieselbe Kennung
  const gibtEsSchon = vorhandene.some((s) => deutsch.compare(s.name, nameSauber) === 0 || idAusName(s.name) === idAusName(nameSauber))
  const nameFehler = nameSauber.length < 3 ? "Bitte den Namen der Schule eintragen." : gibtEsSchon ? "Diese Schule gibt es schon." : undefined
  const ortFehler = ort.trim().length < 2 ? "Bitte den Ort eintragen." : undefined

  return (
    <form
      noValidate
      className="grid grid-cols-1 gap-4"
      onSubmit={(e) => {
        e.preventDefault()
        setGeprueft(true)
        if (nameFehler || ortFehler) return
        schuleAnlegen({ name: nameSauber, ort: ort.trim(), farbe, unter14 })
        toast.success(`${nameSauber} ist dabei`, { description: unter14 ? "Startet werbefrei (freigestellt), weil es eine Schule für Kinder unter 14 ist." : "Startet mit wenig Werbung. Die Lizenz kannst du jederzeit ändern." })
        onFertig()
      }}
    >
      <Feld label="Name der Schule" fehler={geprueft ? nameFehler : undefined}>
        {(id) => <Input id={id} value={name} maxLength={60} autoComplete="off" aria-invalid={geprueft && !!nameFehler} onChange={(e) => setName(e.target.value)} placeholder="z. B. BORG Seeblick" />}
      </Feld>
      <Feld label="Ort" fehler={geprueft ? ortFehler : undefined}>
        {(id) => <Input id={id} value={ort} maxLength={40} autoComplete="off" aria-invalid={geprueft && !!ortFehler} onChange={(e) => setOrt(e.target.value)} placeholder="z. B. Feldkirchen" />}
      </Feld>

      <fieldset className="grid grid-cols-1 gap-2">
        <legend className="mb-2 text-label text-muted-foreground uppercase">Farbe der Schule</legend>
        <div className="grid grid-cols-3 gap-2 sm:grid-cols-6">
          {schulFarben.map((f) => (
            <label
              key={f}
              className={cn(
                "flex cursor-pointer flex-col items-center gap-1.5 rounded-[12px] p-1.5 text-xs font-bold transition-colors has-focus-visible:ring-3 has-focus-visible:ring-ring/50",
                farbe === f ? "bg-marke-hell text-marke-tief" : "text-muted-foreground hover:bg-vertieft"
              )}
            >
              <input type="radio" name="schulfarbe" className="sr-only" checked={farbe === f} onChange={() => setFarbe(f)} />
              <span className={cn("flex h-10 w-full items-center justify-center rounded-[10px] text-tinte shadow-[inset_0_-3px_0_rgb(34_48_63/0.1)]", fachFarbKlasse[f])}>
                {farbe === f ? <Check className="size-4" strokeWidth={3} aria-hidden="true" /> : null}
              </span>
              {hintergrundName[f]}
            </label>
          ))}
        </div>
      </fieldset>

      <label className="flex cursor-pointer items-start gap-3 rounded-tile bg-vertieft/70 p-3">
        <input type="checkbox" checked={unter14} onChange={(e) => setUnter14(e.target.checked)} className="mt-0.5 size-5 shrink-0 accent-(--ds-primaer)" />
        <span className="grid grid-cols-1 gap-0.5 text-small">
          <span className="font-bold">Schule für Kinder unter 14</span>
          <span className="text-muted-foreground">Dann gibt es dort nie Werbung, und unter 14 braucht es das Okay der Eltern.</span>
        </span>
      </label>

      <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
        <Button type="button" variant="outline" onClick={onFertig}>
          Abbrechen
        </Button>
        <Button type="submit">
          <Plus />
          Schule anlegen
        </Button>
      </div>
    </form>
  )
}

// ---------------------------------------------------------------------------
// Werbung & Lizenzen
// ---------------------------------------------------------------------------

const stufenText: Record<LizenzStufe, { text: string; farbe: string }> = {
  "werbung-wenig": { text: "Kostenlos für die Schule. Ein Werbeplatz auf der Startseite.", farbe: orangeAufPfirsich },
  "werbung-normal": { text: "Kostenlos für die Schule. Zwei Werbeplätze auf der Startseite.", farbe: orangeAufPfirsich },
  einmalig: { text: "Einmal zahlen, dauerhaft ohne Werbung.", farbe: "bg-lila text-marke-tief" },
  jaehrlich: { text: "Pro Schuljahr, läuft bis Ende September.", farbe: "bg-himmel text-[#1f5d99] dark:text-foreground" },
  freigestellt: { text: "Von dir freigeschaltet, z. B. für Schulen mit Kindern unter 14.", farbe: gruenAufMinze },
}

/** „300 € einmalig“ → großer Betrag, kleiner Zusatz: So bricht der Preis in schmalen Karten nicht mitten im Wort um */
function PreisText({ preis }: { preis: string }) {
  const teile = /^(.+?€),?\s*(.*)$/.exec(preis)
  const betrag = teile?.[1] ?? preis
  const zusatz = teile?.[2] ?? ""
  return (
    <p className="flex flex-wrap items-baseline gap-x-1.5">
      <span className="font-heading text-h2 font-extrabold whitespace-nowrap">{betrag}</span>
      {zusatz ? <span className="text-small font-bold text-muted-foreground">{zusatz}</span> : null}
    </p>
  )
}

export function WerbungScreen() {
  const d = useDaten()
  const pilotName = d.schulen.find((s) => s.id === SCHULE_ID)?.name ?? appConfig.schoolName

  return (
    <div className="grid grid-cols-1 gap-gross">
      <section aria-labelledby="stufen-titel" className="grid grid-cols-1 gap-klein">
        <h2 id="stufen-titel" className="font-heading text-h2">
          Die fünf Stufen
        </h2>
        <ul className="grid grid-cols-1 gap-klein sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-5">
          {stufenReihenfolge.map((k) => {
            const s = lizenzStufen[k]
            const Icon = stufenSymbol[k]
            const anzahl = d.schulen.filter((x) => x.lizenz === k).length
            return (
              <li key={k} data-neigung="" className="grid grid-cols-1 content-start gap-2 rounded-card bg-card p-5 shadow-weich ring-1 ring-linie/70">
                <span className={cn("flex size-11 items-center justify-center rounded-tile", stufenText[k].farbe)}>
                  <Icon className="size-5" aria-hidden="true" />
                </span>
                <h3 className="font-heading text-h3">{s.name}</h3>
                <PreisText preis={s.preis} />
                <p className="text-small font-bold">
                  <WerbungText stufe={k} />
                </p>
                <p className="text-small text-muted-foreground">{stufenText[k].text}</p>
                <p className="mt-1 w-fit rounded-[8px] bg-vertieft px-2.5 py-1 text-xs font-bold text-muted-foreground">{anzahl === 1 ? "1 Schule" : `${anzahl} Schulen`}</p>
              </li>
            )
          })}
        </ul>
      </section>

      <Hinweis art="datenschutz" titel="Werbung nur auf der Startseite, ohne Tracking">
        <p>
          Anzeigen erscheinen ausschließlich auf der Startseite der Schülerinnen und Schüler, nie im Chat, bei Terminen oder in Kursen. Sie passen zum Ort (Betriebe aus
          der Umgebung), nicht zur Person: Es wird nichts gemessen und nichts weitergegeben. Welche Arten von Werbung erscheinen, legt die Schulverwaltung fest.
        </p>
        <p>{KEINE_WERBUNG_U14}</p>
      </Hinweis>

      <section aria-labelledby="proschule-titel" className="grid grid-cols-1 gap-4 rounded-card bg-card p-5 shadow-weich ring-1 ring-linie/70 md:p-6">
        <div className="grid grid-cols-1 gap-0.5">
          <h2 id="proschule-titel" className="font-heading text-h2">
            Pro Schule
          </h2>
          <p className="text-small text-muted-foreground">Zum Ausprobieren: Stell die Pilotschule ({pilotName}) auf werbefrei und sieh dir die Startseite als Schülerin an. Der Werbeplatz ist dann weg.</p>
        </div>

        {/* Sehr breiter Bildschirm: Tabelle. Neben der Seitenleiste eines Laptops wäre sie zu gedrängt
            (Auswahl, Namen und Notizen brechen um), dort stehen Karten nebeneinander. */}
        <div className="hidden 2xl:block">
          <table className="w-full text-left">
            <thead>
              <tr className="border-b border-linie text-label text-muted-foreground uppercase">
                <th scope="col" className="py-3 pr-3">
                  Schule
                </th>
                <th scope="col" className="px-3 py-3">
                  Stufe
                </th>
                <th scope="col" className="px-3 py-3">
                  Werbung
                </th>
                <th scope="col" className="px-3 py-3">
                  Bezahlt
                </th>
                <th scope="col" className="py-3 pl-3">
                  Notiz zur Abmachung
                </th>
              </tr>
            </thead>
            <tbody>
              {d.schulen.map((s) => (
                <tr key={s.id} className="border-b border-linie/70 align-top last:border-0">
                  <th scope="row" className="py-3 pr-3 font-bold">
                    <span className="flex items-center gap-3">
                      <SchulKachel schule={s} className="size-10 text-small" />
                      <span className="grid grid-cols-1">
                        {s.name}
                        <span className="text-xs font-medium text-muted-foreground">{s.ort}</span>
                      </span>
                    </span>
                  </th>
                  <td className="px-3 py-3">
                    <LizenzWahl schule={s} className="w-80" />
                    {s.unter14 ? <p className="mt-1.5 max-w-80 text-xs text-muted-foreground">{KEINE_WERBUNG_U14}</p> : null}
                  </td>
                  <td className="px-3 py-3 pt-5 text-small">
                    <WerbungText stufe={s.lizenz} />
                  </td>
                  <td className="px-3 py-3 pt-5 text-small">
                    <BezahltText schule={s} />
                  </td>
                  <td className="max-w-56 py-3 pt-5 pl-3 text-small text-muted-foreground">{s.notiz || "keine Notiz"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Handy, Tablet und Laptop: Karten */}
        <ul className="grid grid-cols-1 gap-3 lg:grid-cols-2 2xl:hidden">
          {d.schulen.map((s) => (
            <li key={s.id} className="grid grid-cols-1 content-start gap-3 rounded-tile bg-vertieft/60 p-4">
              <div className="flex items-center gap-3">
                <SchulKachel schule={s} className="size-10 text-small" />
                <div className="grid min-w-0 grid-cols-1">
                  <h3 className="font-heading text-h3 [overflow-wrap:anywhere]">{s.name}</h3>
                  <p className="text-xs text-muted-foreground">{s.ort}</p>
                </div>
              </div>
              <Feld label="Stufe" hinweis={s.unter14 ? KEINE_WERBUNG_U14 : undefined}>
                {(id) => <LizenzWahl schule={s} id={id} />}
              </Feld>
              <dl className="grid grid-cols-2 gap-3 text-small">
                <div className="grid grid-cols-1 gap-0.5">
                  <dt className="text-label text-muted-foreground uppercase">Werbung</dt>
                  <dd className="font-bold">
                    <WerbungText stufe={s.lizenz} />
                  </dd>
                </div>
                <div className="grid grid-cols-1 gap-0.5">
                  <dt className="text-label text-muted-foreground uppercase">Bezahlt</dt>
                  <dd className="font-bold">
                    <BezahltText schule={s} />
                  </dd>
                </div>
              </dl>
              {s.notiz ? <p className="text-small text-muted-foreground">Notiz: {s.notiz}</p> : null}
            </li>
          ))}
        </ul>

        <p className="text-xs text-muted-foreground">
          Notizen änderst du bei{" "}
          <Link href="/plattform" className="font-bold text-foreground underline underline-offset-2">
            Schulen
          </Link>{" "}
          unter „Details“. Die Preise sind ein erster Vorschlag.
        </p>
      </section>
    </div>
  )
}

// ---------------------------------------------------------------------------
// Schuladmins
// ---------------------------------------------------------------------------

/** Bild neben dem Namen: Wer erst eingeladen ist, hat noch keine eigene Figur */
function AdminBild({ id, status }: { id: string; status: "aktiv" | "eingeladen" }) {
  if (status === "aktiv") return <PersonAvatar id={id} size="default" />
  return (
    <span aria-hidden="true" className="flex size-10 shrink-0 items-center justify-center rounded-[12px] bg-himmel text-[#1f5d99] dark:text-foreground">
      <Mail className="size-5" />
    </span>
  )
}

/**
 * `bleiben`: Was nach dem Entfernen an der Schule übrig ist. „keiner“: gar kein Schuladmin mehr,
 * „nurEingeladen“: nur noch Einladungen, die noch niemand angenommen hat. Beides braucht eine deutliche Warnung.
 */
type AdminZiel = { schuleId: string; schulName: string; adminId: string; name: string; bleiben: "aktive" | "nurEingeladen" | "keiner" }

export function SchuladminsScreen() {
  const d = useDaten()
  // Offen und Inhalt getrennt, damit beim Schließen nichts kurz leer wird
  const [einladen, setEinladen] = useState<{ offen: boolean; schuleId: string; n: number }>({ offen: false, schuleId: "", n: 0 })
  const [entfernen, setEntfernen] = useState<{ offen: boolean; ziel: AdminZiel | null }>({ offen: false, ziel: null })
  // `n` zählt mit, damit das Formular bei jedem Öffnen leer beginnt
  const einladenFuer = (schuleId: string) => setEinladen((e) => ({ offen: true, schuleId, n: e.n + 1 }))
  const gesamt = d.schulen.reduce((summe, s) => summe + s.admins.length, 0)
  const offen = d.schulen.reduce((summe, s) => summe + s.admins.filter((a) => a.status === "eingeladen").length, 0)
  const mitAdmin = d.schulen.filter((s) => s.admins.length > 0).length
  const ohneAdmin = d.schulen.length - mitAdmin

  return (
    <div className="grid grid-cols-1 gap-gross">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-small text-muted-foreground">
          {gesamt} {gesamt === 1 ? "Schuladmin" : "Schuladmins"} an {mitAdmin} {mitAdmin === 1 ? "Schule" : "Schulen"}{offen ? `, ${offen} davon noch eingeladen` : ""}
          {ohneAdmin ? `. ${ohneAdmin === 1 ? "1 Schule wartet" : `${ohneAdmin} Schulen warten`} noch auf einen Schuladmin.` : ""}
        </p>
        <Button onClick={() => einladenFuer(d.schulen[0]?.id ?? "")} disabled={d.schulen.length === 0}>
          <UserPlus />
          Schuladmin einladen
        </Button>
      </div>

      <Hinweis art="datenschutz" titel="Schuladmins sind Erwachsene">
        <p>
          Schuladmins sind erwachsene Mitarbeiterinnen und Mitarbeiter der Schule (Lehrpersonen oder Sekretariat), nie Schülerinnen oder Schüler. Gespeichert werden nur
          Name und Schul-Adresse. Im Prototyp wird keine E-Mail verschickt: Die Einladung steht danach als „Eingeladen“ in der Liste.
        </p>
      </Hinweis>

      {d.schulen.length === 0 ? (
        <Leer icon={Building2} titel="Noch keine Schule" text="Leg zuerst eine Schule an, dann kannst du ihre Schuladmins einladen.">
          <Button asChild variant="secondary">
            <Link href="/plattform">Zu den Schulen</Link>
          </Button>
        </Leer>
      ) : null}

      {d.schulen.map((s) => (
        <section key={s.id} aria-labelledby={`admins-${s.id}`} className="grid grid-cols-1 gap-3">
          <div className="flex flex-wrap items-center gap-3">
            <SchulKachel schule={s} className="size-10 text-small" />
            <div className="grid min-w-0 flex-1 grid-cols-1">
              <h2 id={`admins-${s.id}`} className="font-heading text-h3 [overflow-wrap:anywhere] md:text-h2">
                {s.name}
              </h2>
              <p className="text-xs text-muted-foreground">{s.ort}</p>
            </div>
            <Button variant="outline" size="sm" className="h-10" onClick={() => einladenFuer(s.id)}>
              <Plus />
              Einladen
              <span className="sr-only">: Schuladmin für {s.name}</span>
            </Button>
          </div>

          {s.admins.length === 0 ? (
            <Leer icon={UserPlus} titel="Noch kein Schuladmin" text="Ohne Schuladmin kann diese Schule nicht starten." className="py-8">
              <Button variant="secondary" onClick={() => einladenFuer(s.id)}>
                <UserPlus />
                Schuladmin einladen
              </Button>
            </Leer>
          ) : (
            <ul className="grid grid-cols-1 gap-3 lg:grid-cols-2">
              <AnimatePresence initial={false}>
                {s.admins.map((a) => {
                  const testperson = a.id === TESTPERSONEN.schuladmin
                  return (
                    <motion.li
                      key={a.id}
                      layout
                      initial={{ opacity: 0, scale: 0.94 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={{ opacity: 0, scale: 0.94 }}
                      transition={{ type: "spring", stiffness: 340, damping: 28 }}
                      className="flex items-start gap-3 rounded-card bg-card p-4 shadow-weich ring-1 ring-linie/70"
                    >
                      <AdminBild id={a.id} status={a.status} />
                      <div className="grid min-w-0 flex-1 grid-cols-1 gap-1">
                        <p className="font-heading text-h3 [overflow-wrap:anywhere]">{a.name}</p>
                        <MailAdresse adresse={a.email} className="text-small text-muted-foreground" />
                        <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
                          <StatusBadge status={a.status} />
                          <span className="text-xs text-muted-foreground">
                            {a.status === "eingeladen" ? "eingeladen am" : "seit"} {datumZahlen(a.seit)}
                          </span>
                        </div>
                        {testperson ? <p className="text-xs text-muted-foreground">Testperson für die Ansicht „Schuladmin“, bleibt deshalb in der Liste.</p> : null}
                      </div>
                      {testperson ? null : (
                        <Button
                          variant="destructive"
                          size="icon"
                          aria-label={`${a.name} entfernen`}
                          onClick={() => {
                            const rest = s.admins.filter((x) => x.id !== a.id)
                            const bleiben = rest.some((x) => x.status === "aktiv") ? "aktive" : rest.length ? "nurEingeladen" : "keiner"
                            setEntfernen({ offen: true, ziel: { schuleId: s.id, schulName: s.name, adminId: a.id, name: a.name, bleiben } })
                          }}
                        >
                          <Trash2 />
                        </Button>
                      )}
                    </motion.li>
                  )
                })}
              </AnimatePresence>
            </ul>
          )}
        </section>
      ))}

      <Dialog open={einladen.offen} onOpenChange={(offen) => setEinladen((e) => ({ ...e, offen }))}>
        <DialogContent className="max-h-[calc(100dvh-2rem)] overflow-y-auto sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Schuladmin einladen</DialogTitle>
            <DialogDescription>Nur erwachsene Mitarbeitende der Schule. Pro Schule sind mehrere Schuladmins möglich.</DialogDescription>
          </DialogHeader>
          <EinladenFormular key={einladen.n} schulen={d.schulen} start={einladen.schuleId} onFertig={() => setEinladen((e) => ({ ...e, offen: false }))} />
        </DialogContent>
      </Dialog>

      <Rueckfrage
        open={entfernen.offen}
        onOpenChange={(offen) => setEntfernen((e) => ({ ...e, offen }))}
        titel={entfernen.ziel ? `${entfernen.ziel.name} entfernen?` : "Schuladmin entfernen?"}
        text={entfernen.ziel ? `${entfernen.ziel.name} verliert den Zugang zur Verwaltung der Schule ${entfernen.ziel.schulName}.` : undefined}
        bestaetigen={entfernen.ziel && entfernen.ziel.bleiben !== "aktive" ? "Trotzdem entfernen" : "Entfernen"}
        gefaehrlich
        onBestaetigen={() => {
          const ziel = entfernen.ziel
          if (!ziel) return
          schuladminEntfernen(ziel.schuleId, ziel.adminId)
          if (ziel.bleiben === "aktive") toast.success(`${ziel.name} wurde entfernt`)
          else toast.warning(`${ziel.name} wurde entfernt`, { description: `${ziel.schulName} hat jetzt ${ziel.bleiben === "keiner" ? "keinen Schuladmin" : "keinen aktiven Schuladmin"}. Lade bald jemanden ein.` })
        }}
      >
        {entfernen.ziel && entfernen.ziel.bleiben !== "aktive" ? (
          <Hinweis art="achtung" titel={entfernen.ziel.bleiben === "keiner" ? "Das ist der letzte Schuladmin dieser Schule" : "Das ist der letzte aktive Schuladmin dieser Schule"}>
            <p>
              {entfernen.ziel.bleiben === "keiner"
                ? "Danach kann niemand mehr die Schule verwalten:"
                : "Die übrigen Einladungen sind noch nicht angenommen. Bis dahin kann niemand die Schule verwalten:"}{" "}
              keine Bewerbungen freigeben, keine Nutzer einladen und keine Datenanfragen beantworten.
            </p>
            <p>Am besten lädst du zuerst eine Nachfolge ein und entfernst erst dann.</p>
          </Hinweis>
        ) : null}
      </Rueckfrage>
    </div>
  )
}

const mailMuster = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/

function EinladenFormular({ schulen, start, onFertig }: { schulen: Schule[]; start: string; onFertig: () => void }) {
  const [schuleId, setSchuleId] = useState(start)
  const [name, setName] = useState("")
  const [email, setEmail] = useState("")
  const [geprueft, setGeprueft] = useState(false)

  const schule = schulen.find((s) => s.id === schuleId)
  const nameSauber = name.trim().replace(/\s+/g, " ")
  const mailSauber = email.trim().toLowerCase()
  const nameFehler = nameSauber.split(" ").length < 2 || nameSauber.length < 5 ? "Bitte Vor- und Nachnamen eintragen." : undefined
  const mailFehler = !mailMuster.test(mailSauber)
    ? "Bitte eine gültige Schul-E-Mail-Adresse eintragen, z. B. name@schule.at."
    : schule?.admins.some((a) => a.email.toLowerCase() === mailSauber)
      ? "Diese Adresse steht bei der Schule schon in der Liste."
      : undefined

  return (
    <form
      noValidate
      className="grid grid-cols-1 gap-4"
      onSubmit={(e) => {
        e.preventDefault()
        setGeprueft(true)
        if (!schule || nameFehler || mailFehler) return
        schuladminEinladen(schule.id, nameSauber, mailSauber)
        toast.success("Einladung vorgemerkt", { description: `${nameSauber} steht bei ${schule.name} als „Eingeladen“. Im Prototyp geht keine E-Mail hinaus.` })
        onFertig()
      }}
    >
      <Feld label="Schule">
        {(id) => (
          <Select value={schuleId} onValueChange={setSchuleId}>
            <SelectTrigger id={id} className="w-full">
              <SelectValue placeholder="Schule wählen" />
            </SelectTrigger>
            <SelectContent>
              {schulen.map((s) => (
                <SelectItem key={s.id} value={s.id} className="min-h-10">
                  {s.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        )}
      </Feld>
      <Feld label="Vor- und Nachname" fehler={geprueft ? nameFehler : undefined}>
        {(id) => <Input id={id} value={name} maxLength={60} autoComplete="off" aria-invalid={geprueft && !!nameFehler} onChange={(e) => setName(e.target.value)} placeholder="z. B. Daniela Hofer" />}
      </Feld>
      <Feld label="Schul-E-Mail" fehler={geprueft ? mailFehler : undefined} hinweis="Die dienstliche Adresse der Schule, keine private.">
        {(id) => (
          <Input
            id={id}
            type="email"
            inputMode="email"
            value={email}
            maxLength={80}
            autoComplete="off"
            autoCapitalize="none"
            spellCheck={false}
            aria-invalid={geprueft && !!mailFehler}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="name@schule.at"
          />
        )}
      </Feld>
      <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
        <Button type="button" variant="outline" onClick={onFertig}>
          Abbrechen
        </Button>
        <Button type="submit">
          <Mail />
          Einladen
        </Button>
      </div>
    </form>
  )
}
