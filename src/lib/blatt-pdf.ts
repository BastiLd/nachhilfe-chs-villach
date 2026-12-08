// Bestätigungsblätter als PDF: je Lehrperson eine A4-Seite zum Ausdrucken und Unterschreiben.
//
// Das PDF entsteht ganz im Browser (Bibliothek pdf-lib, wird erst beim Erstellen geladen). Es geht nichts an einen
// Server. Die eingebauten PDF-Schriften kennen nur westeuropäische Zeichen: Andere (z. B. „č“) werden vor dem
// Schreiben vereinfacht, damit das Erstellen nie an einem Namen scheitert.

import type { Bestaetigungsblatt } from "@/lib/modell"

export type BlattAngaben = {
  /** Wer Nachhilfe geben möchte */
  name: string
  klasse?: string
  schule: string
  schuljahr: string
  /** „30.11.2026“ */
  datum: string
  /** Kennung der Anmeldung (steht klein auf dem Blatt, damit die SV es zuordnen kann) */
  nummer: string
  blaetter: Bestaetigungsblatt[]
  /** Adresse der Seite „Tutor werden“ (als Text und QR-Code) */
  link: string
  /** An wen man sich bei Fragen wendet */
  kontakt: string
}

/**
 * Unterschrift aus der App (die Lehrperson unterschreibt in ihrem Konto): Die angekreuzten Fächer bekommen ein
 * Häkchen, dazu Datum und Unterschrift. Die Unterschrift ist entweder mit Finger oder Maus gezeichnet (SVG-Pfad in
 * einem Feld von `breite` × `hoehe`) oder, ohne Zeichnen (z. B. nur mit der Tastatur), der Name in Schreibschrift-Art.
 */
export type AppUnterschrift = {
  faecher: string[]
  /** „8.12.2026“ */
  datum: string
  /** Wer unterschrieben hat (voller Name mit Titel) */
  name: string
  zeichnung?: { pfad: string; breite: number; hoehe: number }
}

/** Häkchen in einem Kästchen, im Raster des Kästchens (17 × 17) */
const HAEKCHEN = "M3.5 9l4 4.5 7-10"

// Zeichen, die die eingebaute Schrift außer Latin-1 noch kann (Windows-1252)
const EXTRA = "€‚ƒ„…†‡ˆ‰Š‹ŒŽ‘’“”•–—˜™š›œžŸ"

/** Text so vereinfachen, dass die PDF-Schrift ihn sicher schreiben kann */
export function pdfText(text: string) {
  let aus = ""
  for (const zeichen of text) {
    const code = zeichen.codePointAt(0) ?? 0
    if ((code >= 0x20 && code <= 0x7e) || (code >= 0xa0 && code <= 0xff) || EXTRA.includes(zeichen)) {
      aus += zeichen
      continue
    }
    // Buchstabe mit Akzent, den die Schrift nicht kennt: der Grundbuchstabe bleibt
    const grund = zeichen.normalize("NFD").replace(/\p{Diacritic}/gu, "")
    aus += grund && [...grund].every((g) => (g.codePointAt(0) ?? 0) <= 0x7e && (g.codePointAt(0) ?? 0) >= 0x20) ? grund : zeichen === "\n" ? " " : "?"
  }
  return aus
}

const A4: [number, number] = [595.28, 841.89]
const RAND = 56

type Farbe = [number, number, number]
const TINTE: Farbe = [0.15, 0.2, 0.26]
const GRAU: Farbe = [0.37, 0.41, 0.46]
const LINIE: Farbe = [0.78, 0.81, 0.84]
// Die vier Farben der CHS: Wirtschaft #008C9D, Kunst #F59D15, Medien #E74131, Mode #32435D
const TUERKIS: Farbe = [0, 0.549, 0.616]
const ORANGE: Farbe = [0.961, 0.616, 0.082]
const ROT: Farbe = [0.906, 0.255, 0.192]
const BLAU: Farbe = [0.196, 0.263, 0.365]
const HELL: Farbe = [0.953, 0.957, 0.961]

/** Alle Blätter einer Anmeldung als ein PDF (eine Seite je Lehrperson). Ein einzelnes Blatt: `nur` = seine Kennung. */
export async function blaetterPdf(a: BlattAngaben, nur?: string, unterschrift?: AppUnterschrift): Promise<Uint8Array> {
  const [{ PDFDocument, StandardFonts, rgb, LineCapStyle }, { default: qrcode }] = await Promise.all([import("pdf-lib"), import("qrcode-generator")])
  const pdf = await PDFDocument.create()
  pdf.setTitle(pdfText(`Bestätigung der Lehrperson für ${a.name}`))
  pdf.setAuthor(pdfText(`Nachhilfe ${a.schule}`))
  pdf.setSubject("Tutor-Anmeldung")
  pdf.setLanguage("de-AT")
  const normal = await pdf.embedFont(StandardFonts.Helvetica)
  const fett = await pdf.embedFont(StandardFonts.HelveticaBold)
  const schraeg = await pdf.embedFont(StandardFonts.HelveticaOblique)
  const farbe = (f: Farbe) => rgb(f[0], f[1], f[2])
  const [breite, hoehe] = A4
  const innen = breite - 2 * RAND

  const qr = qrcode(0, "M")
  qr.addData(a.link)
  qr.make()

  const seiten = nur ? a.blaetter.filter((b) => b.id === nur) : a.blaetter
  for (const blatt of seiten) {
    const nr = a.blaetter.indexOf(blatt) + 1
    const seite = pdf.addPage(A4)
    let y = hoehe

    const text = (inhalt: string, x: number, yy: number, groesse: number, opt: { fett?: boolean; schraeg?: boolean; farbe?: Farbe } = {}) =>
      seite.drawText(pdfText(inhalt), { x, y: yy, size: groesse, font: opt.fett ? fett : opt.schraeg ? schraeg : normal, color: farbe(opt.farbe ?? TINTE) })
    const rechts = (inhalt: string, yy: number, groesse: number, opt: { fett?: boolean; farbe?: Farbe } = {}) => {
      const sauber = pdfText(inhalt)
      text(sauber, breite - RAND - (opt.fett ? fett : normal).widthOfTextAtSize(sauber, groesse), yy, groesse, opt)
    }
    /** Absatz mit Zeilenumbruch; gibt die neue Höhe zurück */
    const absatz = (inhalt: string, x: number, yy: number, groesse: number, weite: number, opt: { fett?: boolean; farbe?: Farbe; abstand?: number } = {}) => {
      const schrift = opt.fett ? fett : normal
      const zeilen: string[] = []
      let zeile = ""
      for (const wort of pdfText(inhalt).split(/\s+/)) {
        const probe = zeile ? `${zeile} ${wort}` : wort
        if (zeile && schrift.widthOfTextAtSize(probe, groesse) > weite) {
          zeilen.push(zeile)
          zeile = wort
        } else zeile = probe
      }
      if (zeile) zeilen.push(zeile)
      const schritt = groesse * (opt.abstand ?? 1.42)
      zeilen.forEach((z, i) => text(z, x, yy - i * schritt, groesse, opt))
      return yy - zeilen.length * schritt
    }
    const strich = (x1: number, yy: number, x2: number, f: Farbe = TINTE, dicke = 0.8) => seite.drawLine({ start: { x: x1, y: yy }, end: { x: x2, y: yy }, thickness: dicke, color: farbe(f) })

    // Farbband oben in den vier Farben der Schule
    const band = [TUERKIS, ROT, ORANGE, BLAU]
    band.forEach((f, i) => seite.drawRectangle({ x: (breite / 4) * i, y: hoehe - 10, width: breite / 4 + 1, height: 10, color: farbe(f) }))

    // Kopf: Zeichen der App (zwei Sprechblasen: eine fragt, eine antwortet) und Name.
    // Dieselben Formen wie in components/app-logo.tsx, im Raster 100 × 100, hier auf 36 Punkte verkleinert.
    y = hoehe - 62
    const logo = { x: RAND, y: y + 26, scale: 0.36 }
    seite.drawSvgPath("M24 0H76A24 24 0 0 1 100 24V76A24 24 0 0 1 76 100H24A24 24 0 0 1 0 76V24A24 24 0 0 1 24 0Z", { ...logo, color: farbe(BLAU) })
    seite.drawSvgPath("M20 20h44a10 10 0 0 1 10 10v24a10 10 0 0 1-10 10H40L26 76V64h-6A10 10 0 0 1 10 54V30a10 10 0 0 1 10-10Z", { ...logo, color: rgb(1, 1, 1) })
    seite.drawSvgPath("M46 40h36a10 10 0 0 1 10 10v20a10 10 0 0 1-10 10h-4v11L64 80H46a10 10 0 0 1-10-10V50a10 10 0 0 1 10-10Z", { ...logo, color: farbe(ORANGE) })
    seite.drawSvgPath("M19.5 34a7.5 7.5 0 1 1 11 6.6c-2.4 1.3-3.5 2.6-3.5 5.4", { ...logo, borderColor: farbe(TUERKIS), borderWidth: 5.6, borderLineCap: LineCapStyle.Round })
    seite.drawCircle({ x: RAND + 27 * 0.36, y: y + 26 - 54.5 * 0.36, size: 3.5 * 0.36, color: farbe(TUERKIS) })
    seite.drawSvgPath("M64 49v13", { ...logo, borderColor: farbe(TINTE), borderWidth: 6.4, borderLineCap: LineCapStyle.Round })
    seite.drawCircle({ x: RAND + 64 * 0.36, y: y + 26 - 71.5 * 0.36, size: 3.7 * 0.36, color: farbe(TINTE) })
    text(`Nachhilfe ${a.schule}`, RAND + 48, y + 9, 15, { fett: true })
    text("Schülerinnen und Schüler helfen einander · ein Projekt der Schülervertretung", RAND + 48, y - 6, 9, { farbe: GRAU })
    rechts(`Blatt ${nr} von ${a.blaetter.length}`, y + 9, 10, { fett: true })
    rechts(`Nr. ${a.nummer}-${nr}`, y - 6, 9, { farbe: GRAU })

    y -= 46
    strich(RAND, y, breite - RAND, LINIE)

    // Titel
    y -= 44
    text("Bestätigung der Lehrperson", RAND, y, 24, { fett: true })
    y -= 20
    text("für die Anmeldung als Tutorin oder Tutor", RAND, y, 12, { farbe: GRAU })

    // Wer
    y -= 40
    seite.drawRectangle({ x: RAND, y: y - 48, width: innen, height: 66, color: farbe(HELL) })
    text("SCHÜLERIN / SCHÜLER", RAND + 14, y, 8, { fett: true, farbe: GRAU })
    text("KLASSE", RAND + 300, y, 8, { fett: true, farbe: GRAU })
    text("SCHULJAHR", RAND + 390, y, 8, { fett: true, farbe: GRAU })
    y -= 20
    text(a.name, RAND + 14, y, 15, { fett: true })
    text(a.klasse ?? "–", RAND + 300, y, 15, { fett: true })
    text(a.schuljahr, RAND + 390, y, 15, { fett: true })
    y -= 16
    text(`Blatt erstellt am ${a.datum}`, RAND + 14, y, 9, { farbe: GRAU })

    // Fächer (bei vier Fächern rücken die Zeilen etwas zusammen, damit unten Platz für die Unterschrift bleibt)
    const zeile = blatt.faecher.length > 3 ? 27 : 30
    y -= 42
    text(blatt.faecher.length === 1 ? "Ich möchte in diesem Fach Nachhilfe geben:" : "Ich möchte in diesen Fächern Nachhilfe geben:", RAND, y, 12, { fett: true })
    y -= 8
    for (const fach of blatt.faecher) {
      y -= zeile
      seite.drawRectangle({ x: RAND + 2, y: y - 4, width: 17, height: 17, borderColor: farbe(TINTE), borderWidth: 1.2 })
      if (unterschrift?.faecher.includes(fach)) {
        seite.drawSvgPath(HAEKCHEN, { x: RAND + 2, y: y + 13, borderColor: farbe(TUERKIS), borderWidth: 2.2, borderLineCap: LineCapStyle.Round })
      }
      text(fach, RAND + 32, y, 14)
    }
    y -= 20
    text(unterschrift ? "Angekreuzt sind die Fächer, die die Lehrperson bestätigt." : "Bitte jedes Fach ankreuzen, das Sie bestätigen.", RAND, y, 9.5, { farbe: GRAU })

    // Bestätigung
    y -= 34
    text("Bestätigung", RAND, y, 14, { fett: true })
    y -= 20
    y = absatz(
      `Ich bestätige, dass ${a.name} die fachlichen Voraussetzungen hat, um jüngeren Schülerinnen und Schülern in den angekreuzten Fächern Nachhilfe zu geben.`,
      RAND,
      y,
      11.5,
      innen
    )

    // So geht es weiter: fester Platz unten
    const kasten = 132
    const unten = 70

    // Lehrperson, Datum, Unterschrift: gleich unter dem Text, aber nie tiefer als knapp über dem Kasten
    y = Math.max(y - 40, unten + kasten + 102)
    text("LEHRPERSON", RAND, y + 22, 8, { fett: true, farbe: GRAU })
    if (blatt.lehrperson) text(blatt.lehrperson, RAND, y + 4, 13, { fett: true })
    strich(RAND, y, RAND + 230)
    y -= 56
    if (unterschrift) {
      text(unterschrift.datum, RAND, y + 6, 13)
      const feld = { x: RAND + 196, breite: breite - RAND - (RAND + 196), hoehe: 50 }
      const z = unterschrift.zeichnung
      if (z) {
        // Die Zeichnung füllt das Feld über der Linie, ohne verzerrt zu werden
        const mass = Math.min(feld.breite / z.breite, feld.hoehe / z.hoehe)
        seite.drawSvgPath(z.pfad, { x: feld.x, y: y + 4 + z.hoehe * mass, scale: mass, borderColor: rgb(0.11, 0.25, 0.56), borderWidth: 2.4 / mass, borderLineCap: LineCapStyle.Round })
      } else text(unterschrift.name, feld.x, y + 8, 20, { farbe: [0.11, 0.25, 0.56], schraeg: true })
    }
    strich(RAND, y, RAND + 150)
    strich(RAND + 190, y, breite - RAND)
    text("Datum", RAND, y - 13, 9, { farbe: GRAU })
    text("Unterschrift der Lehrperson", RAND + 190, y - 13, 9, { farbe: GRAU })
    if (unterschrift) text(`In der App unterschrieben von ${unterschrift.name} am ${unterschrift.datum}`, RAND + 190, y - 25, 8, { farbe: GRAU })

    seite.drawRectangle({ x: RAND, y: unten, width: innen, height: kasten, borderColor: farbe(LINIE), borderWidth: 1 })
    seite.drawRectangle({ x: RAND, y: unten, width: 5, height: kasten, color: farbe(ORANGE) })
    let k = unten + kasten - 22
    text("So geht es weiter", RAND + 20, k, 12, { fett: true })
    const schritte = unterschrift
      ? ["Die Lehrperson hat dieses Blatt in der App unterschrieben.", "Es liegt schon bei deiner Anmeldung, du musst nichts hochladen.", "Sind alle Blätter fertig: in der App auf „Senden“ drücken."]
      : ["Dieses Blatt ausdrucken.", "Der Lehrperson geben und unterschreiben lassen.", "Das unterschriebene Blatt fotografieren oder scannen.", "In der App bei „Tutor werden“ hochladen und auf „Senden“ drücken."]
    schritte.forEach((s, i) => {
      k -= 17
      text(`${i + 1}.`, RAND + 20, k, 10.5, { fett: true, farbe: TUERKIS })
      text(s, RAND + 36, k, 10.5)
    })
    k -= 19
    absatz("Danach prüft die Schülervertretung deine Anmeldung und gibt dich frei.", RAND + 20, k, 9.5, innen - 150, { farbe: GRAU })

    // QR-Code zur Seite „Tutor werden“
    const felder = qr.getModuleCount()
    const groesse = 86
    const zelle = groesse / felder
    const qx = breite - RAND - groesse - 14
    const qy = unten + (kasten - groesse) / 2 + 6
    for (let r = 0; r < felder; r++) {
      for (let c = 0; c < felder; c++) {
        if (qr.isDark(r, c)) seite.drawRectangle({ x: qx + c * zelle, y: qy + (felder - 1 - r) * zelle, width: zelle + 0.2, height: zelle + 0.2, color: farbe(TINTE) })
      }
    }
    const zur = "Zur App"
    text(zur, qx + (groesse - normal.widthOfTextAtSize(zur, 8)) / 2, qy - 11, 8, { farbe: GRAU })

    // Fuß
    absatz(`Fragen? ${a.kontakt}. Dieses Blatt wird nur verwendet, um die Anmeldung zu prüfen.`, RAND, 50, 8.5, innen, { farbe: GRAU })
    text(pdfText(a.link), RAND, 32, 8, { farbe: GRAU })
  }
  return pdf.save()
}

/** PDF im Browser speichern (Download) */
export function pdfSpeichern(bytes: Uint8Array, dateiname: string) {
  const adresse = URL.createObjectURL(new Blob([bytes as BlobPart], { type: "application/pdf" }))
  const link = document.createElement("a")
  link.href = adresse
  link.download = dateiname
  document.body.appendChild(link)
  link.click()
  link.remove()
  // Kurz warten, bis der Browser die Datei übernommen hat, dann die Adresse wieder freigeben
  window.setTimeout(() => URL.revokeObjectURL(adresse), 4000)
}

/** PDF in einem neuen Tab öffnen (zum Ansehen und Drucken). Gibt false zurück, wenn der Browser das Fenster blockt. */
export function pdfOeffnen(bytes: Uint8Array) {
  const adresse = URL.createObjectURL(new Blob([bytes as BlobPart], { type: "application/pdf" }))
  const fenster = window.open(adresse, "_blank", "noopener")
  window.setTimeout(() => URL.revokeObjectURL(adresse), 60000)
  return !!fenster
}

/** „Bestaetigung-Lena-Moser-Blatt-1.pdf“ */
export function blattDateiname(name: string, blattNr?: number) {
  const sauber = pdfText(name)
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .replace(/ß/g, "ss")
    .replace(/[^A-Za-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
  return `Bestaetigung-${sauber || "Tutor"}${blattNr ? `-Blatt-${blattNr}` : ""}.pdf`
}
