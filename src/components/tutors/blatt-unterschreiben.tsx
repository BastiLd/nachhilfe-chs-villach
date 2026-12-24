"use client"

// Die Lehrperson unterschreibt ein Bestätigungsblatt in ihrem Konto (statt auf Papier).
//  1. Sie sieht, wer Nachhilfe geben will, und kreuzt die Fächer an, die sie bestätigt (wie auf dem Papier).
//  2. Sie unterschreibt mit Finger, Stift oder Maus. Ohne Zeichnen (z. B. nur mit der Tastatur) setzt sie ihren Namen ein.
//  3. „Unterschreiben“: Im Browser entsteht das unterschriebene PDF. Es gilt als hochgeladen, die Schülerin oder der
//     Schüler muss nichts mehr ausdrucken und bekommt Bescheid.
// Oder: „Nicht unterschreiben“ mit einem kurzen Grund. Lehrpersonen werden mit „Sie“ angesprochen.

import { useState } from "react"
import { Check, FileSignature, PenLine, X } from "lucide-react"
import { toast } from "sonner"

import { Feld, Hinweis } from "@/components/bausteine"
import { FachZeichen } from "@/components/fach-zeichen"
import { FensterKopf } from "@/components/fenster-kopf"
import { BREITE, HOEHE, UnterschriftFeld } from "@/components/tutors/unterschrift-feld"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogFooter } from "@/components/ui/dialog"
import { Textarea } from "@/components/ui/textarea"
import { personVon, vollerName } from "@/lib/abfragen"
import { blattNichtUnterschreiben, blattUnterschreiben } from "@/lib/aktionen"
import { blattDateiname, blaetterPdf } from "@/lib/blatt-pdf"
import { appConfig } from "@/lib/config"
import { datumZahlen } from "@/lib/dates"
import type { Bestaetigungsblatt, Bewerbung, Daten } from "@/lib/modell"
import { cn } from "@/lib/utils"

/** PDF-Bytes als data:-Adresse (so liegt es wie ein hochgeladenes Blatt im Speicher) */
function alsAdresse(bytes: Uint8Array) {
  return new Promise<string>((fertig, fehler) => {
    const leser = new FileReader()
    leser.onload = () => fertig(String(leser.result))
    leser.onerror = () => fehler(leser.error)
    leser.readAsDataURL(new Blob([bytes as BlobPart], { type: "application/pdf" }))
  })
}

export function BlattUnterschreiben({
  d,
  b,
  blatt,
  ich,
  open,
  onOpenChange,
}: {
  d: Daten
  b: Bewerbung
  blatt: Bestaetigungsblatt
  /** Die Lehrperson, die unterschreibt */
  ich: string
  open: boolean
  onOpenChange: (offen: boolean) => void
}) {
  const schueler = personVon(d, b.personId)
  const lehrperson = personVon(d, ich)
  const name = vollerName(schueler)
  const [faecher, setFaecher] = useState<string[]>(blatt.faecher)
  const [pfad, setPfad] = useState<string | null>(null)
  const [mitNamen, setMitNamen] = useState(false)
  const [art, setArt] = useState<"unterschreiben" | "ablehnen">("unterschreiben")
  const [grund, setGrund] = useState("")
  const [geprueft, setGeprueft] = useState(false)
  const [laeuft, setLaeuft] = useState(false)

  const fehler = {
    faecher: faecher.length ? undefined : "Bitte mindestens ein Fach ankreuzen.",
    unterschrift: pfad || mitNamen ? undefined : "Bitte unterschreiben oder Ihren Namen einsetzen.",
    grund: grund.trim().length >= 3 ? undefined : "Bitte kurz schreiben, warum.",
  }

  async function unterschreiben() {
    setGeprueft(true)
    if (fehler.faecher || fehler.unterschrift || !lehrperson) return
    setLaeuft(true)
    try {
      const bytes = await blaetterPdf(
        {
          name,
          klasse: schueler?.klasse,
          schule: appConfig.schoolName,
          schuljahr: appConfig.schuljahr,
          datum: datumZahlen(b.angelegtAm.slice(0, 10)),
          nummer: b.id.replace(/^bw-/, "").toUpperCase(),
          blaetter: b.blaetter,
          link: `${window.location.origin}${process.env.NEXT_PUBLIC_BASIS ?? ""}/tutor-werden/`,
          kontakt: `${d.plattform.kontakt.name} (${d.plattform.kontakt.klasse}) über Teams`,
        },
        blatt.id,
        { faecher, datum: datumZahlen(d.heute), name: vollerName(lehrperson), zeichnung: pfad ? { pfad, breite: BREITE, hoehe: HOEHE } : undefined }
      )
      const nr = b.blaetter.indexOf(blatt) + 1
      const ok = blattUnterschreiben(b.id, blatt.id, ich, faecher, { name: blattDateiname(name, b.blaetter.length > 1 ? nr : undefined), daten: await alsAdresse(bytes) })
      if (!ok) throw new Error("nicht erlaubt")
      toast.success(`Blatt von ${name} unterschrieben`, { description: `${schueler?.vorname ?? "Die Person"} bekommt Bescheid und muss nichts mehr ausdrucken.` })
      onOpenChange(false)
    } catch {
      toast.error("Das Unterschreiben hat nicht geklappt", { description: "Bitte versuchen Sie es noch einmal." })
    } finally {
      setLaeuft(false)
    }
  }

  function ablehnen() {
    setGeprueft(true)
    if (fehler.grund) return
    if (blattNichtUnterschreiben(b.id, blatt.id, ich, grund)) {
      toast.success("Nicht unterschrieben", { description: `${schueler?.vorname ?? "Die Person"} sieht Ihren Grund.` })
      onOpenChange(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="flex max-h-[calc(100dvh-2rem)] flex-col gap-4 overflow-y-auto sm:max-w-xl">
        <FensterKopf
          personId={b.personId}
          titel={`Bestätigungsblatt von ${name}`}
          text={`${schueler?.vorname ?? "Die Person"}${schueler?.klasse ? ` aus der ${schueler.klasse}` : ""} möchte Nachhilfe geben. Mit Ihrer Unterschrift bestätigen Sie, dass die Leistungen in den angekreuzten Fächern dafür reichen.`}
        />

        {art === "unterschreiben" ? (
          <>
            <fieldset className="grid grid-cols-1 gap-2">
              <legend className="mb-2 text-label text-muted-foreground uppercase">Fächer, die Sie bestätigen</legend>
              {blatt.faecher.map((f) => {
                const an = faecher.includes(f)
                return (
                  <label key={f} className={cn("flex min-h-12 cursor-pointer items-center gap-3 rounded-tile px-3.5 ring-1 transition-colors has-focus-visible:ring-3 has-focus-visible:ring-ring/50", an ? "bg-marke-hell/60 ring-marke/40" : "bg-card ring-linie hover:bg-vertieft")}>
                    <input type="checkbox" checked={an} onChange={(e) => setFaecher((alt) => (e.target.checked ? blatt.faecher.filter((x) => x === f || alt.includes(x)) : alt.filter((x) => x !== f)))} className="size-5 shrink-0" />
                    <FachZeichen fach={f} />
                    <span className="font-bold">{f}</span>
                  </label>
                )
              })}
              {geprueft && fehler.faecher ? (
                <p className="text-small font-bold text-schlecht-text" role="alert">
                  {fehler.faecher}
                </p>
              ) : null}
            </fieldset>

            <div className="grid grid-cols-1 gap-2">
              <p className="text-label text-muted-foreground uppercase">Ihre Unterschrift</p>
              {mitNamen ? (
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-tile bg-white px-5 py-4 ring-1 ring-linie">
                  <span className="font-heading text-[1.6rem] text-[#1c3f8f] italic">{vollerName(lehrperson)}</span>
                  <Button type="button" variant="ghost" size="sm" onClick={() => setMitNamen(false)}>
                    <PenLine />
                    Doch zeichnen
                  </Button>
                </div>
              ) : (
                <>
                  <UnterschriftFeld beschriftung="Unterschrift" onChange={setPfad} />
                  <Button type="button" variant="link" className="h-auto justify-self-start p-0 text-left whitespace-normal" onClick={() => setMitNamen(true)}>
                    Stattdessen meinen Namen einsetzen
                  </Button>
                </>
              )}
              {geprueft && fehler.unterschrift ? (
                <p className="text-small font-bold text-schlecht-text" role="alert">
                  {fehler.unterschrift}
                </p>
              ) : null}
            </div>

            <Hinweis art="info">
              <p>Datum: {datumZahlen(d.heute)}. Das unterschriebene Blatt geht direkt an die Anmeldung, die Schülervertretung prüft sie danach.</p>
            </Hinweis>

            <DialogFooter className="gap-2 sm:justify-between">
              <Button type="button" variant="ghost" onClick={() => { setArt("ablehnen"); setGeprueft(false) }}>
                <X />
                Nicht unterschreiben
              </Button>
              <Button type="button" onClick={unterschreiben} disabled={laeuft}>
                {laeuft ? <FileSignature className="animate-pulse" /> : <Check />}
                {laeuft ? "Wird unterschrieben …" : "Unterschreiben"}
              </Button>
            </DialogFooter>
          </>
        ) : (
          <>
            <Feld label="Warum unterschreiben Sie nicht?" fehler={geprueft ? fehler.grund : undefined} hinweis={`${schueler?.vorname ?? "Die Person"} sieht diesen Text.`}>
              {(id) => <Textarea id={id} value={grund} maxLength={300} onChange={(e) => setGrund(e.target.value)} placeholder="Zum Beispiel: Die Note reicht dafür noch nicht." aria-invalid={geprueft && !!fehler.grund} className="min-h-24" />}
            </Feld>
            <DialogFooter className="gap-2 sm:justify-between">
              <Button type="button" variant="outline" onClick={() => { setArt("unterschreiben"); setGeprueft(false) }}>
                Zurück
              </Button>
              <Button type="button" variant="gefahr" onClick={ablehnen}>
                Nicht unterschreiben
              </Button>
            </DialogFooter>
          </>
        )}
      </DialogContent>
    </Dialog>
  )
}
