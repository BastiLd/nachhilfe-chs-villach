// Schloss für die öffentliche Vorschau (GitHub Pages).
//
// Dort gibt es keinen Server. Darum prüft der Browser das Passwort selbst, ohne dass es irgendwo lesbar steht:
//
//  1. Beim Bauen macht next.config.ts aus dem Passwort (GitHub-Geheimnis OBERADMIN_PASSWORT) einen Schlüssel
//     (PBKDF2 mit SHA-256, 600 000 Runden) und daraus einen Prüfwert (SHA-256 des Schlüssels). In die Seite
//     kommt nur der Prüfwert (NEXT_PUBLIC_SCHLOSS).
//  2. Beim Anmelden rechnet der Browser aus dem eingegebenen Passwort genauso den Schlüssel. Passt er zum
//     Prüfwert, liegt der Schlüssel danach im Speicher des Prototyps: Das ist die Anmeldung auf diesem Gerät.
//  3. Ob eine gespeicherte Anmeldung gilt, prüft `schluesselGueltig` (ein SHA-256, sofort). Den Schlüssel kann
//     man aus dem Prüfwert nicht zurückrechnen: Wer nur in den Browser-Speicher schreibt, kommt nicht hinein.
//
// Ein neues Passwort ergibt einen neuen Prüfwert. Damit endet jede alte Anmeldung von selbst.
// Grenze: Es ist ein Schloss im Browser. Wer die Seite mit Entwickler-Werkzeugen umbaut, käme daran vorbei.
// Zum Zeigen reicht das, echte Daten gibt es im Prototyp nicht.

/** Öffentliche Vorschau: ohne Beispieldaten, Schuladmin und Plattform-Admin nur mit Passwort (siehe next.config.ts) */
export const OEFFENTLICH = process.env.NEXT_PUBLIC_OEFFENTLICH === "1"

type Pruefwert = { n: number; salz: string; pruef: string }

function lesePruefwert(): Pruefwert | null {
  try {
    const roh: unknown = JSON.parse(process.env.NEXT_PUBLIC_SCHLOSS || "null")
    if (typeof roh !== "object" || roh === null) return null
    const { n, salz, pruef } = roh as Record<string, unknown>
    if (typeof n !== "number" || typeof salz !== "string" || typeof pruef !== "string" || !/^[0-9a-f]{64}$/.test(pruef)) return null
    return { n, salz, pruef }
  } catch {
    return null
  }
}

/** Ohne Passwort beim Bauen gibt es keinen Prüfwert: Dann passt kein Passwort, das Schloss bleibt zu */
const PRUEFWERT = lesePruefwert()

// ---------------------------------------------------------------------------
// SHA-256 ohne Warten (Web Crypto rechnet nur asynchron, die Prüfung beim Zeichnen muss sofort gehen)
// ---------------------------------------------------------------------------

const K = new Uint32Array([
  0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5, 0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe,
  0x9bdc06a7, 0xc19bf174, 0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da, 0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7,
  0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967, 0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85, 0xa2bfe8a1, 0xa81a664b,
  0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070, 0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
  0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2,
])

const drehe = (x: number, n: number) => (x >>> n) | (x << (32 - n))

/** SHA-256 als Hex-Text (FIPS 180-4) */
export function sha256Hex(daten: Uint8Array): string {
  const laenge = daten.length
  const m = new Uint8Array(Math.ceil((laenge + 9) / 64) * 64)
  m.set(daten)
  m[laenge] = 0x80
  const blick = new DataView(m.buffer)
  blick.setUint32(m.length - 8, Math.floor((laenge * 8) / 0x100000000))
  blick.setUint32(m.length - 4, (laenge * 8) >>> 0)
  const h = new Uint32Array([0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a, 0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19])
  const w = new Uint32Array(64)
  for (let block = 0; block < m.length; block += 64) {
    for (let i = 0; i < 16; i++) w[i] = blick.getUint32(block + i * 4)
    for (let i = 16; i < 64; i++) {
      const s0 = drehe(w[i - 15], 7) ^ drehe(w[i - 15], 18) ^ (w[i - 15] >>> 3)
      const s1 = drehe(w[i - 2], 17) ^ drehe(w[i - 2], 19) ^ (w[i - 2] >>> 10)
      w[i] = w[i - 16] + s0 + w[i - 7] + s1
    }
    let [a, b, c, d, e, f, g, hh] = h
    for (let i = 0; i < 64; i++) {
      const t1 = (hh + (drehe(e, 6) ^ drehe(e, 11) ^ drehe(e, 25)) + ((e & f) ^ (~e & g)) + K[i] + w[i]) | 0
      const t2 = ((drehe(a, 2) ^ drehe(a, 13) ^ drehe(a, 22)) + ((a & b) ^ (a & c) ^ (b & c))) | 0
      hh = g
      g = f
      f = e
      e = (d + t1) | 0
      d = c
      c = b
      b = a
      a = (t1 + t2) | 0
    }
    h[0] += a
    h[1] += b
    h[2] += c
    h[3] += d
    h[4] += e
    h[5] += f
    h[6] += g
    h[7] += hh
  }
  return Array.from(h, (x) => x.toString(16).padStart(8, "0")).join("")
}

const hexZuBytes = (hex: string) => Uint8Array.from(hex.match(/../g) ?? [], (b) => parseInt(b, 16))
const bytesZuHex = (bytes: Uint8Array) => Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("")

// ---------------------------------------------------------------------------
// Prüfen
// ---------------------------------------------------------------------------

let zuletzt: { schluessel: string; gueltig: boolean } | null = null

/** Gilt die gespeicherte Anmeldung (noch)? Nach einem neuen Passwort nicht mehr. */
export function schluesselGueltig(schluessel: string | undefined): boolean {
  if (!PRUEFWERT || typeof schluessel !== "string" || !/^[0-9a-f]{64}$/.test(schluessel)) return false
  if (zuletzt?.schluessel !== schluessel) zuletzt = { schluessel, gueltig: sha256Hex(hexZuBytes(schluessel)) === PRUEFWERT.pruef }
  return zuletzt.gueltig
}

/**
 * Passwort prüfen (dauert mit Absicht einen Moment: 600 000 Runden PBKDF2). Liefert den Schlüssel für den Speicher,
 * bei einem falschen Passwort null. Geht nur über https oder localhost (Web Crypto).
 */
export async function passwortPruefen(passwort: string): Promise<string | null> {
  if (!PRUEFWERT || !passwort || typeof crypto === "undefined" || !crypto.subtle) return null
  try {
    const text = new TextEncoder()
    const roh = await crypto.subtle.importKey("raw", text.encode(passwort.normalize("NFC")), "PBKDF2", false, ["deriveBits"])
    const bits = await crypto.subtle.deriveBits({ name: "PBKDF2", hash: "SHA-256", salt: text.encode(PRUEFWERT.salz), iterations: PRUEFWERT.n }, roh, 256)
    const schluessel = bytesZuHex(new Uint8Array(bits))
    return schluesselGueltig(schluessel) ? schluessel : null
  } catch {
    return null
  }
}
