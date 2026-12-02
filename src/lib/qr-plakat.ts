// Plakat zum Aushängen (A4 hoch, PDF): großer QR-Code im gewählten Design, kurze Botschaft, Farben der CHS.
// Entsteht im Browser mit pdf-lib (wird erst beim Erstellen geladen).

import { pdfText } from "@/lib/blatt-pdf"

export async function plakatPdf(qrPng: Uint8Array, seitenverhaeltnis: number, link: string, abStufe: number): Promise<Uint8Array> {
  const { PDFDocument, StandardFonts, rgb } = await import("pdf-lib")
  const pdf = await PDFDocument.create()
  pdf.setTitle("Nachhilfe an der CHS Villach")
  pdf.setAuthor("Schülervertretung CHS Villach")
  const seite = pdf.addPage([595.28, 841.89])
  const [b, h] = [595.28, 841.89]
  const fett = await pdf.embedFont(StandardFonts.HelveticaBold)
  const normal = await pdf.embedFont(StandardFonts.Helvetica)
  const f = (hex: string) => rgb(parseInt(hex.slice(1, 3), 16) / 255, parseInt(hex.slice(3, 5), 16) / 255, parseInt(hex.slice(5, 7), 16) / 255)
  const mitte = (text: string, y: number, groesse: number, schrift = fett, farbe = "#22303f") => {
    const t = pdfText(text)
    seite.drawText(t, { x: (b - schrift.widthOfTextAtSize(t, groesse)) / 2, y, size: groesse, font: schrift, color: f(farbe) })
  }

  // Farbband oben und unten
  ;["#008c9d", "#e74131", "#f59d15", "#32435d"].forEach((c, i) => {
    seite.drawRectangle({ x: (b / 4) * i, y: h - 18, width: b / 4 + 1, height: 18, color: f(c) })
    seite.drawRectangle({ x: (b / 4) * i, y: 0, width: b / 4 + 1, height: 10, color: f(c) })
  })

  mitte(":nachhilfe", h - 90, 22, fett, "#007987")
  mitte("Schüler helfen Schülern", h - 140, 38)
  mitte("Kostenlos, an der CHS Villach. Schreib einfach in Teams.", h - 172, 15, normal, "#56616e")

  const bild = await pdf.embedPng(qrPng)
  const breite = 330
  const hoehe = breite / seitenverhaeltnis
  seite.drawImage(bild, { x: (b - breite) / 2, y: h - 205 - hoehe, width: breite, height: hoehe })

  const unten = h - 205 - hoehe - 40
  mitte("Scannen und Tutor finden", unten, 22)
  mitte(`Gut in einem Fach? Ab der ${abStufe}. Klasse kannst du selbst Tutor werden.`, unten - 30, 13, normal, "#56616e")
  mitte(link.replace(/^https?:\/\//, ""), unten - 56, 11, normal, "#007987")
  mitte("Ein Projekt der Schülervertretung", 34, 11, fett, "#56616e")
  return pdf.save()
}
