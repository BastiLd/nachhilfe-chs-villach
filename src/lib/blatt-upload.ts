// Unterschriebenes Blatt hochladen: Foto oder PDF einlesen und für den Speicher im Browser klein genug machen.
//
// Im Prototyp gibt es keinen Server: Das Blatt liegt als data:-Adresse im Speicher des Browsers, und der ist klein
// (rund 5 MB für alles). Fotos werden darum verkleinert (lange Seite höchstens 1500 Punkte, JPEG), ein PDF darf
// höchstens 1,2 MB groß sein. In der echten App landet die Datei verschlüsselt in der Datenbank der Schule.

export type BlattUpload = { name: string; art: "bild" | "pdf"; daten: string }

export const UPLOAD_ARTEN = "image/jpeg,image/png,image/webp,image/heic,image/heif,application/pdf"
const PDF_MAX = 1.2 * 1024 * 1024
const BILD_KANTE = 1500

export class UploadFehler extends Error {}

function alsDataUrl(datei: Blob) {
  return new Promise<string>((ok, fehler) => {
    const leser = new FileReader()
    leser.onload = () => ok(String(leser.result))
    leser.onerror = () => fehler(new UploadFehler("Die Datei ließ sich nicht lesen. Versuch es bitte noch einmal."))
    leser.readAsDataURL(datei)
  })
}

/** Foto für den kleinen Speicher im Browser verkleinern: lange Seite höchstens `kante` Punkte, als JPEG */
export async function bildVerkleinern(datei: File, kante = BILD_KANTE, qualitaet = 0.72): Promise<string> {
  let bild: ImageBitmap | HTMLImageElement
  try {
    // Dreht das Foto gleich richtig (Handy-Fotos tragen ihre Ausrichtung in den Bilddaten)
    bild = await createImageBitmap(datei, { imageOrientation: "from-image" })
  } catch {
    // Älterer Browser oder ein Format, das er nicht zeichnen kann (z. B. HEIC außerhalb von Safari)
    const adresse = URL.createObjectURL(datei)
    try {
      bild = await new Promise<HTMLImageElement>((ok, fehler) => {
        const img = new Image()
        img.onload = () => ok(img)
        img.onerror = () => fehler(new UploadFehler("Dieses Bildformat kann dein Browser nicht öffnen. Mach bitte ein Foto als JPG oder nimm ein PDF."))
        img.src = adresse
      })
    } finally {
      window.setTimeout(() => URL.revokeObjectURL(adresse), 2000)
    }
  }
  const faktor = Math.min(1, kante / Math.max(bild.width, bild.height))
  const leinwand = document.createElement("canvas")
  leinwand.width = Math.max(1, Math.round(bild.width * faktor))
  leinwand.height = Math.max(1, Math.round(bild.height * faktor))
  const stift = leinwand.getContext("2d")
  if (!stift) throw new UploadFehler("Das Bild ließ sich nicht verarbeiten.")
  // Weißer Grund: ein PNG mit durchsichtigen Stellen würde als JPEG sonst schwarz
  stift.fillStyle = "#fff"
  stift.fillRect(0, 0, leinwand.width, leinwand.height)
  stift.drawImage(bild, 0, 0, leinwand.width, leinwand.height)
  if ("close" in bild) bild.close()
  return leinwand.toDataURL("image/jpeg", qualitaet)
}

/** Datei prüfen und als kleine data:-Adresse zurückgeben. Wirft `UploadFehler` mit einem Satz für die Person. */
export async function blattEinlesen(datei: File): Promise<BlattUpload> {
  const istPdf = datei.type === "application/pdf" || /\.pdf$/i.test(datei.name)
  const istBild = datei.type.startsWith("image/") || /\.(jpe?g|png|webp|heic|heif)$/i.test(datei.name)
  if (!istPdf && !istBild) throw new UploadFehler("Bitte ein Foto (JPG, PNG) oder ein PDF hochladen.")
  if (istPdf) {
    if (datei.size > PDF_MAX) throw new UploadFehler("Dieses PDF ist zu groß (mehr als 1,2 MB). Mach stattdessen einfach ein Foto vom Blatt.")
    return { name: datei.name, art: "pdf", daten: await alsDataUrl(datei) }
  }
  return { name: datei.name.replace(/\.[^.]+$/, "") + ".jpg", art: "bild", daten: await bildVerkleinern(datei) }
}
