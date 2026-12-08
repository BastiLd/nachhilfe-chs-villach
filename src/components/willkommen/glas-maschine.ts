// ===== KI START: Maschine der Glas-Ebene (ganze Datei) =====
// Zeichnet alles, was in der Begrüßung aus Glas ist, auf eine durchsichtige Fläche (WebGL) über die ganze Seite.
// Die Datei kennt kein React: `starteGlas` bekommt die Zeichenfläche und läuft dann selbst, bis `ende()` kommt.
// Das Bauteil dazu ist willkommen/glas-welt.tsx.
//
// Was gezeichnet wird:
//  1. Schwebende Seifenblasen im Hintergrund aller Schritte. Sie steigen langsam auf, weichen der Maus aus,
//     zerplatzen beim Antippen und werden beim Wechsel des Schritts wie von einem Windstoß zur Seite geweht.
//     Manche sind unscharf (weiter weg), so bekommt die Bühne Tiefe.
//  2. Glas über jedem Element mit `data-glas` ("blase" oder "kugel"). Der Inhalt einer Blase (Figur, Foto,
//     Fach-Symbol) bleibt gewöhnliches HTML darunter. Wo jedes Element gerade ist, wird bei jedem Bild aus dem
//     Dokument gelesen: So folgt das Glas allem, was Motion bewegt, auch dem Wackeln beim Berühren.
//  3. Die Glaskugel mit dem Logo wird ganz gerechnet, je Bildpunkt wie bei einer echten Kugel: Der Sehstrahl wird
//     an der Oberfläche gebrochen, läuft durch das Glas, trifft dort die Logo-Scheibe (sie wirkt darum vergrößert
//     und verschiebt sich beim Neigen) und wird hinten noch einmal gebrochen. Dazu Spiegelung des Fensters,
//     ein farbiger Schatten und der helle Lichtfleck darin.
//  4. Den Vorspann: Zwei Blasen steigen auf, berühren sich und fließen zu einer zusammen (weiche Vereinigung
//     zweier Kreise), die zur Glaskugel wird. Das Bild zum Satz „Lernen klappt besser zusammen.“
//  5. Tropfen und einen Ring, wenn eine Blase zerplatzt.
//
// Seifenblasen sind ein dünner Film: Am Rand spiegeln sie stark (Fresnel), in der Mitte fast gar nicht, und die
// Dicke des Films ergibt die schillernden Farben (Interferenz, für Rot, Grün und Blau getrennt gerechnet).
// Echtes Path Tracing (jeden Lichtweg zufällig verfolgen) wäre am Handy viel zu langsam. Für Kugeln lässt sich der
// Weg des Lichts aber genau ausrechnen, das sieht gleich aus und läuft flüssig, weil nur die Flächen der Blasen
// gezeichnet werden.
// Ohne WebGL gibt `starteGlas` null zurück: Dann bleiben die gemalten Glanzpunkte der Begrüßung.
// Bei „Weniger Bewegung“ gibt es keine schwebenden Blasen, der Film steht still und es wird nur bei Änderungen gezeichnet.

const ECKEN = `
attribute vec2 aEcke;
uniform vec2 uMitte;
uniform vec2 uRadius;
uniform vec2 uGroesse;
uniform float uRand;
varying vec2 vUv;
void main() {
  vUv = aEcke * uRand;
  vec2 p = uMitte + aEcke * uRadius * uRand;
  gl_Position = vec4(p.x / uGroesse.x * 2.0 - 1.0, 1.0 - p.y / uGroesse.y * 2.0, 0.0, 1.0);
}`

const GEMEINSAM = `
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
uniform float uZeit;
uniform float uSaat;
uniform float uDeck;
uniform float uKugel;
uniform float uUnscharf;
uniform float uLogoDa;
uniform vec2 uBlick;
uniform vec3 uTon;
uniform sampler2D uLogo;

float zufall(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float rauschen(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(zufall(i), zufall(i + vec2(1.0, 0.0)), f.x), mix(zufall(i + vec2(0.0, 1.0)), zufall(i + vec2(1.0, 1.0)), f.x), f.y);
}
float wolke(vec2 p) {
  float a = 0.5, s = 0.0;
  for (int i = 0; i < 4; i++) { s += a * rauschen(p); p = p * 2.03 + vec2(11.3, 7.1); a *= 0.5; }
  return s;
}

// Ein rechteckiges Licht (Fenster) in Richtung "mitte"; "halb" ist seine halbe Größe, mit Fensterkreuz
float fenster(vec3 d, vec3 mitte, vec2 halb, float weich, float kreuz) {
  float vorn = dot(d, mitte);
  if (vorn <= 0.02) return 0.0;
  vec3 rechts = normalize(cross(vec3(0.0, 1.0, 0.0), mitte));
  vec3 oben = cross(mitte, rechts);
  vec2 q = vec2(dot(d, rechts), dot(d, oben)) / vorn;
  vec2 a = smoothstep(halb + weich, halb - weich, abs(q));
  float steg = smoothstep(0.0, weich * 1.4, abs(q.x) - 0.022) * smoothstep(0.0, weich * 1.4, abs(q.y) - 0.022);
  return a.x * a.y * mix(1.0, steg, kreuz);
}

// Die Umgebung, die sich spiegelt: oben hell, unten dunkler, dazu zwei Lichter. "w" macht sie unscharf (Blase weit weg).
vec3 umgebung(vec3 d, float w) {
  float h = d.y * 0.5 + 0.5;
  vec3 c = mix(vec3(0.30, 0.34, 0.42), vec3(0.86, 0.92, 1.0), smoothstep(0.05, 0.95, h)) * 0.5;
  // Das Fenster steht flach seitlich oben: So liegt seine Spiegelung nahe am Rand und nicht auf dem Gesicht
  c += vec3(1.0, 0.99, 0.96) * fenster(d, normalize(vec3(-0.70, 0.72, 0.10)), vec2(0.34, 0.46), 0.05 + 0.30 * w, 0.8 * (1.0 - w)) * 14.0 * (1.0 - 0.55 * w);
  c += vec3(1.0, 0.93, 0.80) * fenster(d, normalize(vec3(0.74, -0.52, 0.30)), vec2(0.16, 0.22), 0.08 + 0.25 * w, 0.0) * 5.0 * (1.0 - 0.55 * w);
  return c;
}

// Farbe eines dünnen Films: Dicke in Nanometern, Einfallswinkel als Kosinus. Sehr dünn = fast schwarz, dann Farbbänder.
vec3 film(float dicke, float cosT) {
  float n = 1.33;
  float weg = 2.0 * n * dicke * sqrt(1.0 - (1.0 - cosT * cosT) / (n * n));
  return 0.5 - 0.5 * cos(6.2831853 * weg / vec3(650.0, 532.0, 460.0));
}

// Seifenblase. n = Richtung der Oberfläche (y nach oben), r = Abstand von der Mitte (0 bis 1), v = Blick.
// Ergebnis: Licht, das die Blase dazugibt, schon mit der Deckkraft malgenommen.
vec4 seife(vec3 n, float r, vec3 v) {
  float w = uUnscharf;
  float cosT = clamp(dot(n, v), 0.0, 1.0);
  float fres = 0.04 + 0.96 * pow(1.0 - cosT, 5.0);
  vec3 vorne = umgebung(reflect(-v, n), w);
  // Rückseite: Die Innenfläche hinten spiegelt dasselbe Fenster kopfüber und kleiner
  vec3 hinten = umgebung(reflect(-v, normalize(vec3(-n.x * 0.82, -n.y * 0.82, n.z))), w);
  // Seifenfilm: unten dicker (die Flüssigkeit sinkt), dazu langsam ziehende Schlieren
  float schlieren = wolke(n.xy * 1.7 + vec2(uSaat, uSaat * 0.37) + vec2(uZeit * 0.035, -uZeit * 0.055));
  float dicke = 150.0 + 520.0 * pow(0.5 - 0.5 * n.y, 1.15) + 260.0 * (schlieren - 0.5);
  vec3 farbe = film(dicke, cosT);
  // In der Mitte bleibt die Blase klar und die Spiegelung fast weiß, zum Rand hin nimmt die Farbe des Films zu
  float randnah = smoothstep(0.45, 1.0, r);
  vec3 ton = mix(vec3(1.0), 0.45 + 1.1 * farbe, mix(0.22, 0.9, randnah));
  vec3 licht = vorne * (fres + 0.014) * ton;
  licht += hinten * 0.03 * (1.0 - fres) * ton;
  // Schillernder Rand: Dort schaut man schräg durch viel Film
  licht += farbe * pow(r, 5.0) * 0.42;
  licht = (1.0 - exp(-licht * 1.5)) * (1.0 - 0.3 * w);
  float a = clamp(max(licht.r, max(licht.g, licht.b)), 0.0, 1.0);
  // Feiner dunkler Rand, damit die Blase auf hellem Grund Körper hat
  float rand = smoothstep(0.84 - 0.25 * w, 0.985, r) * 0.20 * (1.0 - 0.45 * w);
  vec3 randFarbe = vec3(0.10, 0.16, 0.26) * rand * (1.0 - a);
  return vec4(licht + randFarbe, a + rand * (1.0 - a));
}

// Was man DURCH die Glaskugel sieht (die Brechung stellt es auf den Kopf): die helle Bühne, unten warm.
// Die Richtungen sind so gewählt, dass die Kugel oben links hell und unten rechts warm bleibt.
vec3 durchblick(vec3 d) {
  float h = clamp(dot(d, normalize(vec3(0.55, -0.75, 0.25))) * 0.5 + 0.5, 0.0, 1.0);
  vec3 warm = vec3(1.0, 0.70, 0.54);
  vec3 mitte = mix(uTon, vec3(0.80, 0.77, 1.0), 0.6);
  vec3 kuehl = vec3(0.86, 0.95, 0.97);
  vec3 c = mix(warm, mitte, smoothstep(0.08, 0.46, h));
  c = mix(c, kuehl, smoothstep(0.46, 0.78, h));
  c = mix(c, vec3(1.0), smoothstep(0.74, 1.0, h));
  // Das Fenster, durch das Glas gesehen: ein weicher heller Fleck auf der gegenüberliegenden Seite
  c += vec3(1.0, 0.98, 0.92) * fenster(d, normalize(vec3(-0.70, 0.72, 0.10)), vec2(0.34, 0.46), 0.22, 0.0) * 0.55;
  return c;
}

// Glaskugel mit der Logo-Scheibe in der Mitte. Der Sehstrahl wird vorne und hinten gebrochen.
vec4 kugel(vec3 n, float r, vec3 v) {
  float cosT = clamp(dot(n, v), 0.0, 1.0);
  float fres = 0.045 + 0.955 * pow(1.0 - cosT, 5.0);
  vec3 ein = -v;
  // Rot, Grün und Blau werden leicht verschieden stark gebrochen: Das gibt den feinen Farbsaum am Rand
  vec3 innen = vec3(0.0);
  for (int i = 0; i < 3; i++) {
    float ior = 1.455 + 0.022 * float(i);
    vec3 e1 = refract(ein, n, 1.0 / ior);
    vec3 p2 = n + e1 * (-2.0 * dot(n, e1));
    vec3 e2 = refract(e1, -p2, ior);
    if (dot(e2, e2) < 0.0001) e2 = reflect(e1, -p2);
    vec3 c = durchblick(e2);
    if (i == 0) innen.r = c.r; else if (i == 1) innen.g = c.g; else innen.b = c.b;
  }
  // Die Logo-Scheibe steht aufrecht in der Kugelmitte (Ebene z = 0): Wo trifft sie der gebrochene Strahl?
  vec3 d1 = refract(ein, n, 1.0 / 1.47);
  float s = -n.z / min(d1.z, -0.05);
  vec2 q = (n + d1 * s).xy;
  vec2 uv = vec2(q.x, -q.y) / 0.98 + 0.5;
  vec2 rand2 = smoothstep(vec2(0.0), vec2(0.012), uv) * smoothstep(vec2(0.0), vec2(0.012), 1.0 - uv);
  vec4 logo = texture2D(uLogo, clamp(uv, 0.0, 1.0)) * rand2.x * rand2.y * uLogoDa;
  // Weicher Schatten der Scheibe auf dem Glas dahinter
  vec2 uvS = uv + vec2(-0.035, -0.045);
  float schatten = smoothstep(-0.06, 0.10, min(min(uvS.x, 1.0 - uvS.x), min(uvS.y, 1.0 - uvS.y))) * uLogoDa;
  innen *= 1.0 - 0.20 * schatten;
  innen = innen * (1.0 - logo.a) + logo.rgb;
  // Am Rand läuft das Licht lange durchs Glas: dort wird es dunkler und kühler
  innen *= mix(vec3(0.72, 0.80, 0.96), vec3(1.0), smoothstep(0.0, 0.62, n.z));
  vec3 vorne = umgebung(reflect(-v, n), 0.0);
  vec3 c = innen * (1.0 - fres) + vorne * fres;
  // Zweite, schwache Spiegelung an der Innenseite hinten (kopfüber)
  c += umgebung(reflect(-v, normalize(vec3(-n.x * 0.82, -n.y * 0.82, n.z))), 0.1) * 0.022;
  // Ein Hauch Seifenschimmer bleibt auch auf dem Glas
  c += film(260.0 + 300.0 * (0.5 - 0.5 * n.y), cosT) * pow(r, 6.0) * 0.10;
  return vec4(min(c, vec3(1.0)), 1.0);
}

vec4 flaeche(vec3 n, float r) {
  // Der Blick dreht sich leicht mit der Maus: So wandern die Spiegelungen wie auf einer echten Kugel
  vec3 v = normalize(vec3(uBlick.x * 0.22, -uBlick.y * 0.22, 1.0));
  vec4 a = seife(n, r, v);
  if (uKugel < 0.002) return a;
  return mix(a, kugel(n, r, v), uKugel);
}
`

// Ein Viereck je Blase. uArt: 0 = Blase oder Kugel, 2 = Tropfen, 3 = Ring beim Zerplatzen, 4 = Schatten der Kugel
const VIERECK = `
varying vec2 vUv;
uniform float uPx;
uniform float uArt;
void main() {
  float r = length(vUv);
  if (uArt > 3.5) {
    // Farbiger Schatten unter der Kugel, in der Mitte der helle Fleck, den das Glas bündelt
    float s = smoothstep(1.0, 0.0, r);
    float a = s * s * 0.34 * uDeck;
    float kern = smoothstep(0.62, 0.0, length((vUv - vec2(0.16, -0.08)) * vec2(1.5, 2.3))) * uDeck;
    gl_FragColor = vec4(vec3(0.36, 0.36, 0.97) * a + vec3(1.0, 0.92, 0.76) * kern * 0.5, a + kern * 0.12);
    return;
  }
  if (uArt > 2.5) {
    float ring = smoothstep(0.78, 0.9, r) * (1.0 - smoothstep(0.93, 1.0, r));
    vec3 farbe = 0.75 + 0.25 * film(380.0 + 240.0 * vUv.y, 0.7);
    gl_FragColor = vec4(farbe * ring * uDeck * 0.8, ring * uDeck * 0.7);
    return;
  }
  if (uArt > 1.5) {
    float kreis = 1.0 - smoothstep(0.62, 1.0, r);
    float glanz = smoothstep(0.55, 0.0, length(vUv - vec2(-0.3, -0.32)));
    gl_FragColor = vec4((vec3(0.80, 0.90, 1.0) * 0.55 + glanz * 0.55) * kreis * uDeck, kreis * 0.62 * uDeck);
    return;
  }
  float kante = 1.0 - smoothstep(1.0 - uPx * (1.5 + 12.0 * uUnscharf), 1.0, r);
  if (kante <= 0.0) discard;
  vec3 n = vec3(vUv.x, -vUv.y, sqrt(max(0.0, 1.0 - r * r)));
  gl_FragColor = flaeche(n, r) * (kante * uDeck);
}`

// Zwei Blasen, die zusammenfließen: weiche Vereinigung zweier Kreise (uK = wie weich), gerechnet in Bildpunkten
const VEREINT = `
uniform vec2 uA;
uniform vec2 uB;
uniform float uRa;
uniform float uRb;
uniform float uK;
uniform float uHoehe;
void main() {
  vec2 p = vec2(gl_FragCoord.x, uHoehe - gl_FragCoord.y);
  float a = length(p - uA) - uRa;
  float b = length(p - uB) - uRb;
  float h = clamp(0.5 + 0.5 * (b - a) / max(uK, 0.001), 0.0, 1.0);
  float bauch = uK * h * (1.0 - h);
  float d = mix(b, a, h) - bauch;
  float kante = clamp(-d / 1.5, 0.0, 1.0);
  if (kante <= 0.0) discard;
  vec2 g = normalize(mix(normalize(p - uB + 0.001), normalize(p - uA + 0.001), h) + 0.0001);
  float halb = mix(uRb, uRa, h) + bauch;
  float r = 1.0 - clamp(-d / halb, 0.0, 1.0);
  vec3 n = vec3(g.x * r, -g.y * r, sqrt(max(0.0, 1.0 - r * r)));
  gl_FragColor = flaeche(n, r) * (kante * uDeck);
}`

/** Meldungen an die Glas-Ebene (Fenster-Koordinaten in px) */
export type GlasEreignis = { art: "platzt"; x: number; y: number; r: number } | { art: "feier"; x: number; y: number }

const EREIGNIS = "glas-ereignis"

/** Eine Blase der Begrüßung ist zerplatzt (Tropfen fliegen) oder es gibt etwas zu feiern (Blasen steigen auf) */
export function glasEreignis(e: GlasEreignis) {
  if (typeof window !== "undefined") window.dispatchEvent(new CustomEvent<GlasEreignis>(EREIGNIS, { detail: e }))
}

/** Zeiten des Vorspanns in Sekunden: Die Blasen berühren sich, sind eine, die Kugel steht (die Begrüßung richtet ihre Wörter danach) */
export const VORSPANN = { beruehren: 1.05, eins: 1.5, fertig: 2.3 } as const

export type GlasStand = {
  schritt: number
  richtung: number
  /** Der Vorspann läuft (zwei Blasen werden eine) */
  vorspann: boolean
  /** Vor und während des Vorspanns: noch keine schwebenden Blasen */
  ruhe: boolean
  reduce: boolean
  /** Farbe der Bühne, je 0 bis 1 */
  ton: [number, number, number]
}

export type GlasOptionen = {
  /** Wohin die Maus zeigt, je -1 bis 1 */
  blick: () => [number, number]
  onGlas: (an: boolean) => void
  /** Die Ebene soll kurz über dem Inhalt liegen (Feier) */
  onVorne?: (vorne: boolean) => void
  /** Nur für den Prüfstand: feste Zeit in Sekunden statt der Uhr */
  uhr?: () => number
}

export type GlasSteuerung = { setze: (neu: Partial<GlasStand>) => void; ende: () => void }

type Schwebe = {
  x: number
  y: number
  vx: number
  vy: number
  r: number
  saat: number
  unscharf: number
  phase: number
  tempo: number
  /** 0 bis 1: wächst beim Erscheinen */
  gross: number
  /** 0 bis 1: sichtbar oder gerade ausgeblendet */
  sicht: number
  /** Sekunden bis zum Wiederkommen (über 0 = zerplatzt) */
  ruhe: number
  wackel: number
  /** Blasen einer Feier leben nur kurz (Sekunden), 0 = bleibt */
  kurz: number
}
type Tropfen = { x: number; y: number; vx: number; vy: number; r: number; alter: number; dauer: number }
type Ring = { x: number; y: number; r: number; alter: number; dauer: number }
type Orte = Record<string, WebGLUniformLocation | null>

const TAU = Math.PI * 2
const weich = (t: number) => (t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t))
const hinaus = (t: number) => 1 - Math.pow(1 - Math.min(1, Math.max(0, t)), 3)
const mische = (a: number, b: number, t: number) => a + (b - a) * t

function programm(gl: WebGLRenderingContext, ecken: string, farbe: string) {
  const teil = (art: number, quelle: string) => {
    const s = gl.createShader(art)
    if (!s) return null
    gl.shaderSource(s, quelle)
    gl.compileShader(s)
    return gl.getShaderParameter(s, gl.COMPILE_STATUS) ? s : null
  }
  const v = teil(gl.VERTEX_SHADER, ecken)
  const f = teil(gl.FRAGMENT_SHADER, farbe)
  const p = gl.createProgram()
  if (!v || !f || !p) return null
  gl.attachShader(p, v)
  gl.attachShader(p, f)
  // Beide Programme nutzen dieselben Ecken
  gl.bindAttribLocation(p, 0, "aEcke")
  gl.linkProgram(p)
  return gl.getProgramParameter(p, gl.LINK_STATUS) ? p : null
}

/** Liegt unter dem Finger eine Fläche mit eigener Farbe (Karte, Feld)? Dann ist eine Blase dahinter nicht zu sehen. */
function verdeckt(ziel: Element, wurzel: HTMLElement) {
  for (let el: Element | null = ziel; el && el !== wurzel; el = el.parentElement) {
    if (el instanceof HTMLImageElement || el instanceof SVGElement) return true
    const farbe = getComputedStyle(el).backgroundColor
    const teile = farbe.match(/[\d.]+/g)
    if (farbe !== "transparent" && teile && (teile.length < 4 || Number(teile[3]) > 0.2)) return true
  }
  return false
}

/**
 * Startet die Glas-Ebene auf `flaeche` (liegt fest über dem ganzen Fenster). `wurzel` ist die Seite der Begrüßung:
 * Darin werden die Elemente mit `data-glas` gesucht. Gibt null zurück, wenn der Browser kein WebGL hat.
 */
export function starteGlas(flaeche: HTMLCanvasElement, wurzel: HTMLElement, opt: GlasOptionen, anfang: GlasStand): GlasSteuerung | null {
  let gl: WebGLRenderingContext | null = null
  try {
    gl = flaeche.getContext("webgl", { alpha: true, premultipliedAlpha: true, antialias: false, powerPreference: "low-power" })
  } catch {
    gl = null
  }
  if (!gl) return null
  const g = gl
  const pViereck = programm(g, ECKEN, GEMEINSAM + VIERECK)
  const pVereint = programm(g, ECKEN, GEMEINSAM + VEREINT)
  if (!pViereck || !pVereint) return null

  const puffer = g.createBuffer()
  g.bindBuffer(g.ARRAY_BUFFER, puffer)
  g.bufferData(g.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), g.STATIC_DRAW)
  g.enableVertexAttribArray(0)
  g.vertexAttribPointer(0, 2, g.FLOAT, false, 0, 0)
  g.enable(g.BLEND)
  // Die Farben sind schon mit der Deckkraft malgenommen (siehe gl_FragColor)
  g.blendFunc(g.ONE, g.ONE_MINUS_SRC_ALPHA)
  g.clearColor(0, 0, 0, 0)

  const orte = (p: WebGLProgram, namen: string[]): Orte => Object.fromEntries(namen.map((n) => [n, g.getUniformLocation(p, "u" + n)]))
  const ALLE = ["Mitte", "Radius", "Groesse", "Rand", "Zeit", "Saat", "Deck", "Kugel", "Unscharf", "LogoDa", "Blick", "Ton", "Logo"]
  const oV = orte(pViereck, [...ALLE, "Px", "Art"])
  const oT = orte(pVereint, [...ALLE, "A", "B", "Ra", "Rb", "K", "Hoehe"])

  // Bild des Logos (kommt aus dem Dokument, sobald die Kugel da ist). Bis dahin ein durchsichtiger Punkt.
  const logo = g.createTexture()
  g.activeTexture(g.TEXTURE0)
  g.bindTexture(g.TEXTURE_2D, logo)
  g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, 1, 1, 0, g.RGBA, g.UNSIGNED_BYTE, new Uint8Array([0, 0, 0, 0]))
  let logoStand: "fehlt" | "laedt" | "da" | "kaputt" = "fehlt"

  const stand: GlasStand = { ...anfang }
  let weg = false
  let verloren = false
  let bild = 0
  let laeuft = false
  let gemeldet = false
  let zeit = 0
  let zuletzt = -1
  let aktivBis = 0
  let dichte = Math.min(window.devicePixelRatio || 1, 2)
  let langsam = 0
  let wind = 0
  let filmStart = -1
  let vorneBis = -1
  let maus: { x: number; y: number } | null = null
  let mx = 1
  let my = 1
  const schweben: Schwebe[] = []
  const tropfen: Tropfen[] = []
  const ringe: Ring[] = []

  const uhr = () => (opt.uhr ? opt.uhr() : performance.now() / 1000)

  const neueSchwebe = (b: number, h: number, vonUnten: boolean): Schwebe => {
    const klein = Math.random() < 0.5
    const r = klein ? 4 + Math.random() * 8 : 14 + Math.random() * (b > 900 ? 34 : 18)
    return {
      x: Math.random() * b,
      y: vonUnten ? h + r + Math.random() * 90 : Math.random() * h,
      vx: 0,
      vy: 0,
      r,
      saat: Math.random() * 90,
      unscharf: Math.random() < 0.38 ? 0.3 + Math.random() * 0.6 : 0,
      phase: Math.random() * TAU,
      tempo: 0.45 + Math.random() * 0.6,
      gross: vonUnten ? 1 : 0,
      sicht: 0,
      ruhe: 0,
      wackel: 0,
      kurz: 0,
    }
  }

  /** Eine Blase zerplatzt an dieser Stelle (CSS-px der Zeichenfläche): Tropfen fliegen, ein Ring läuft nach außen */
  const platze = (x: number, y: number, r: number) => {
    const anzahl = Math.round(Math.min(16, 7 + r / 4))
    for (let i = 0; i < anzahl; i++) {
      const w = (i / anzahl) * TAU + Math.random() * 0.5
      const tempo = 50 + Math.random() * 130 + r * 1.2
      tropfen.push({
        x: x + Math.cos(w) * r * 0.85,
        y: y + Math.sin(w) * r * 0.85,
        vx: Math.cos(w) * tempo,
        vy: Math.sin(w) * tempo - 40,
        r: Math.max(1.3, Math.min(4, r * 0.07) * (0.6 + Math.random() * 0.8)),
        alter: 0,
        dauer: 0.4 + Math.random() * 0.35,
      })
    }
    ringe.push({ x, y, r, alter: 0, dauer: 0.26 })
    if (tropfen.length > 160) tropfen.splice(0, tropfen.length - 160)
  }

  const schleife = (jetzt: number) => {
    zeichne(jetzt)
    if (weg || verloren) {
      laeuft = false
      return
    }
    // Mit Bewegung: jedes Bild. Bei „Weniger Bewegung“: nur kurz nach einer Änderung.
    if (!stand.reduce || uhr() < aktivBis || tropfen.length > 0) bild = requestAnimationFrame(schleife)
    else laeuft = false
  }
  const wecke = () => {
    aktivBis = uhr() + 2.5
    if (!laeuft && !weg && !verloren) {
      laeuft = true
      bild = requestAnimationFrame(schleife)
    }
  }

  const ladeLogo = (svg: SVGElement) => {
    logoStand = "laedt"
    try {
      const kopie = svg.cloneNode(true) as SVGElement
      kopie.setAttribute("xmlns", "http://www.w3.org/2000/svg")
      kopie.setAttribute("width", "256")
      kopie.setAttribute("height", "256")
      kopie.removeAttribute("class")
      // „currentColor“ im Logo ist die Hauptfarbe der Schule: als festen Wert mitgeben
      kopie.setAttribute("style", "color:" + getComputedStyle(svg).color)
      const img = new Image()
      img.onerror = () => {
        logoStand = "kaputt"
      }
      img.onload = () => {
        if (weg || verloren) return
        try {
          const blatt = document.createElement("canvas")
          blatt.width = 256
          blatt.height = 256
          const stift = blatt.getContext("2d")
          if (!stift) return
          stift.drawImage(img, 0, 0, 256, 256)
          g.bindTexture(g.TEXTURE_2D, logo)
          g.pixelStorei(g.UNPACK_PREMULTIPLY_ALPHA_WEBGL, 1)
          g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, g.RGBA, g.UNSIGNED_BYTE, blatt)
          g.generateMipmap(g.TEXTURE_2D)
          g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MIN_FILTER, g.LINEAR_MIPMAP_LINEAR)
          g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MAG_FILTER, g.LINEAR)
          g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE)
          g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE)
          logoStand = "da"
          wecke()
        } catch {
          logoStand = "kaputt"
        }
      }
      img.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(new XMLSerializer().serializeToString(kopie))
    } catch {
      logoStand = "kaputt"
    }
  }

  const anpassen = () => {
    const b = Math.max(1, Math.round(flaeche.clientWidth * dichte))
    const h = Math.max(1, Math.round(flaeche.clientHeight * dichte))
    if (flaeche.width !== b || flaeche.height !== h) {
      flaeche.width = b
      flaeche.height = h
    }
  }

  /** Ein Viereck zeichnen. Alle Maße in CSS-px der Zeichenfläche. */
  const viereck = (x: number, y: number, rx: number, ry: number, saat: number, deck: number, kugel: number, unscharf: number, art: number, rand: number, logoDa: number) => {
    g.uniform2f(oV.Mitte, x * mx, y * my)
    g.uniform2f(oV.Radius, rx * mx, ry * my)
    g.uniform1f(oV.Rand, rand)
    g.uniform1f(oV.Px, 1 / Math.max(1, Math.min(rx * mx, ry * my)))
    g.uniform1f(oV.Saat, saat)
    g.uniform1f(oV.Deck, deck)
    g.uniform1f(oV.Kugel, kugel)
    g.uniform1f(oV.Unscharf, unscharf)
    g.uniform1f(oV.Art, art)
    g.uniform1f(oV.LogoDa, logoDa)
    g.drawArrays(g.TRIANGLE_STRIP, 0, 4)
  }

  /** Die Glaskugel samt Schatten. `glas` 0 = noch Seifenblase, 1 = Glas. */
  const kugelZeichnen = (x: number, y: number, rx: number, ry: number, deck: number, glas: number, logoDa: number) => {
    if (glas > 0.01) viereck(x + rx * 0.1, y + ry * 1.04, rx * 1.3, ry * 0.42, 0, deck * glas, 0, 0, 4, 1, 0)
    viereck(x, y, rx, ry, 3.7, deck, glas, 0, 0, 1.04, logoDa)
  }

  const gemeinsam = (o: Orte, blick: [number, number]) => {
    g.uniform2f(o.Groesse, flaeche.width, flaeche.height)
    g.uniform1f(o.Zeit, stand.reduce ? 0 : zeit)
    g.uniform2f(o.Blick, blick[0], blick[1])
    g.uniform3f(o.Ton, stand.ton[0], stand.ton[1], stand.ton[2])
    g.uniform1i(o.Logo, 0)
  }

  function zeichne(jetztMs: number) {
    if (weg || verloren) return
    const jetzt = opt.uhr ? opt.uhr() : jetztMs / 1000
    const dt = zuletzt < 0 ? 0 : Math.min(0.05, Math.max(0, jetzt - zuletzt))
    // Läuft es auf diesem Gerät zäh? Dann mit weniger Bildpunkten weiterzeichnen (sieht man bei weichem Glas kaum)
    if (zuletzt >= 0 && !opt.uhr && !stand.reduce) {
      langsam = jetzt - zuletzt > 0.03 ? langsam + 1 : Math.max(0, langsam - 0.25)
      if (langsam > 24 && dichte > 1) {
        dichte = Math.max(1, dichte * 0.8)
        langsam = 0
      }
    }
    zuletzt = jetzt
    zeit = jetzt
    anpassen()
    const rahmen = flaeche.getBoundingClientRect()
    const b = rahmen.width
    const h = rahmen.height
    if (b < 1 || h < 1) return
    mx = flaeche.width / b
    my = flaeche.height / h
    const blick = opt.blick()
    g.viewport(0, 0, flaeche.width, flaeche.height)
    g.clear(g.COLOR_BUFFER_BIT)
    g.useProgram(pViereck)
    gemeinsam(oV, blick)

    // Das Blasenfeld des ersten Schritts: Dort bleiben nur die kleinen Blasen, damit das Bild ruhig ist
    const feld = stand.schritt === 0 ? wurzel.querySelector<HTMLElement>("[data-glas-feld]")?.getBoundingClientRect() : undefined
    const feldOben = feld ? feld.top - rahmen.top - 30 : 0
    const feldUnten = feld ? feld.bottom - rahmen.top : 0

    // 1. Schwebende Blasen
    if (!stand.reduce) {
      const soll = Math.round(Math.min(24, Math.max(10, (b * h) / 60000)))
      let feste = 0
      for (const s of schweben) if (s.kurz === 0) feste++
      for (; feste < soll; feste++) schweben.push(neueSchwebe(b, h, false))
      wind = Math.max(0, wind - dt)
      for (let i = schweben.length - 1; i >= 0; i--) {
        const s = schweben[i]
        if (s.ruhe > 0) {
          s.ruhe -= dt
          if (s.ruhe <= 0) Object.assign(s, neueSchwebe(b, h, true), { gross: 0 })
          continue
        }
        s.gross = Math.min(1, s.gross + dt * 1.5)
        const steig = -(9 + s.r * 0.5) * s.tempo
        const quer = Math.sin(zeit * 0.5 * s.tempo + s.phase) * (5 + s.r * 0.22)
        const zaeh = Math.min(1, dt * (wind > 0 ? 1.1 : 2.4))
        s.vx += (quer - s.vx) * zaeh
        s.vy += (steig - s.vy) * zaeh
        if (maus) {
          const dx = s.x - maus.x
          const dy = s.y - maus.y
          const abstand = Math.hypot(dx, dy)
          const reich = s.r + 80
          if (abstand < reich && abstand > 0.01) {
            const kraft = (1 - abstand / reich) * 1100 * dt
            s.vx += (dx / abstand) * kraft
            s.vy += (dy / abstand) * kraft
            s.wackel = Math.min(1, s.wackel + dt * 5)
          }
        }
        s.x += s.vx * dt
        s.y += s.vy * dt
        s.wackel = Math.max(0, s.wackel - dt * 1.3)
        if (s.kurz > 0) {
          s.kurz -= dt
          if (s.kurz <= 0 || s.y < -s.r) {
            if (s.y > -s.r) platze(s.x, s.y, s.r)
            schweben.splice(i, 1)
            continue
          }
        } else if (s.y < -s.r - 30) Object.assign(s, neueSchwebe(b, h, true))
        if (s.x < -s.r - 70) s.x = b + s.r + 60
        else if (s.x > b + s.r + 70) s.x = -s.r - 60
        const zielSicht = s.kurz > 0 ? 1 : filmStart >= 0 || stand.ruhe ? 0 : stand.schritt === 0 ? (s.r <= 12 && s.y < feldUnten - 14 && s.y > feldOben ? 1 : 0) : 1
        s.sicht += (zielSicht - s.sicht) * Math.min(1, dt * 3.2)
        const deck = s.sicht * weich(s.gross) * (s.unscharf > 0 ? 0.8 : 1)
        if (deck < 0.02) continue
        const wachs = 0.55 + 0.45 * hinaus(s.gross)
        const beule = 0.09 * s.wackel * Math.sin(zeit * 15 + s.phase)
        viereck(s.x, s.y, s.r * wachs * (1 + beule), s.r * wachs * (1 - beule), s.saat, deck, 0, s.unscharf, 0, 1.04, 0)
      }
    }

    // 2. Glas über den Elementen im Dokument
    let kugelEl: HTMLElement | null = null
    const elemente = wurzel.querySelectorAll<HTMLElement>("[data-glas]")
    for (let i = 0; i < elemente.length; i++) {
      const el = elemente[i]
      const istKugel = el.dataset.glas === "kugel"
      if (istKugel) {
        kugelEl = el
        if (logoStand === "fehlt") {
          const svg = el.querySelector("svg")
          if (svg) ladeLogo(svg)
        }
      }
      const r = el.getBoundingClientRect()
      if (r.width < 6 || r.height < 6 || r.bottom < rahmen.top - 40 || r.top > rahmen.bottom + 40) continue
      // Deckkraft: alle Hüllen malgenommen (Einblenden beim Aufsteigen, Zerplatzen). Der berechnete Wert, nicht der
      // am Element: Motion lässt die Deckkraft vom Browser animieren und schreibt sie erst am Ende hin.
      let deck = 1
      for (let hu = el.closest<HTMLElement>("[data-glas-huelle]"); hu && hu !== wurzel; hu = hu.parentElement?.closest<HTMLElement>("[data-glas-huelle]") ?? null) {
        deck *= Number(getComputedStyle(hu).opacity)
      }
      if (!(deck > 0.01)) continue
      // Weicher Beginn: Solange eine Blase noch schnell aufsteigt (und erst halb zu sehen ist), bleibt das Glas
      // zurückhaltend. So fällt nicht auf, wenn es der Bewegung um ein Bild nachläuft.
      deck = Math.min(1, deck * deck * deck)
      const x = r.left + r.width / 2 - rahmen.left
      const y = r.top + r.height / 2 - rahmen.top
      // Ließ sich das Logo nicht als Bild laden, bleibt die Kugel eine Seifenblase: Darunter ist das Logo aus dem Dokument zu sehen
      if (istKugel && logoStand !== "kaputt") kugelZeichnen(x, y, r.width / 2, r.height / 2, deck, 1, logoStand === "da" ? 1 : 0)
      else viereck(x, y, r.width / 2, r.height / 2, i * 17.31 + 3.7, deck, 0, 0, 0, 1.04, 0)
    }

    // 3. Vorspann: zwei Blasen werden eine, die zur Glaskugel wird
    if (filmStart >= 0 && kugelEl && !stand.reduce) {
      const t = zeit - filmStart
      const kr = kugelEl.getBoundingClientRect()
      const kx = kr.left + kr.width / 2 - rahmen.left
      const ky = kr.top + kr.height / 2 - rahmen.top
      const R = kugelEl.offsetWidth / 2
      const ra = R * 0.75
      const rb = R * 0.66
      // Beim Berühren liegen die Mitten genau ra + rb auseinander, die gemeinsame Mitte ist die der Kugel
      const axEnde = kx - rb
      const bxEnde = kx + ra
      const weite = Math.min(b * 0.38, 300)
      if (t < VORSPANN.beruehren) {
        // Jede Blase wächst und steigt in einem Bogen zur Mitte, die zweite etwas später
        const blase = (seite: number, xEnde: number, rEnde: number, spaet: number, saat: number) => {
          const p = Math.min(1, Math.max(0, (t - spaet) / (VORSPANN.beruehren - spaet)))
          if (p <= 0) return
          const x = mische(kx + seite * weite, xEnde, weich(p)) + Math.sin(p * 9 + saat) * 5 * (1 - p)
          const y = mische(ky + 150 + (seite > 0 ? 40 : 0), ky, hinaus(p))
          const r = rEnde * (0.25 + 0.75 * hinaus(Math.min(1, p * 1.8)))
          viereck(x, y, r, r, saat, weich(Math.min(1, p * 4)), 0, 0, 0, 1.04, 0)
        }
        blase(-1, axEnde, ra, 0, 41.3)
        blase(1, bxEnde, rb, 0.12, 77.9)
      } else if (t < VORSPANN.eins) {
        // Zusammenfließen: Die Mitten wandern zueinander, die weiche Brücke wächst und geht wieder
        const u = (t - VORSPANN.beruehren) / (VORSPANN.eins - VORSPANN.beruehren)
        const nah = 1 - weich(u)
        const k = R * 0.95 * Math.sin(Math.PI * Math.min(1, u)) + 0.001
        g.useProgram(pVereint)
        gemeinsam(oT, blick)
        g.uniform2f(oT.Mitte, kx * mx, ky * my)
        g.uniform2f(oT.Radius, R * 2.5 * mx, R * 1.6 * my)
        g.uniform1f(oT.Rand, 1)
        g.uniform1f(oT.Saat, 41.3)
        g.uniform1f(oT.Deck, 1)
        g.uniform1f(oT.Kugel, 0)
        g.uniform1f(oT.Unscharf, 0)
        g.uniform1f(oT.LogoDa, 0)
        g.uniform2f(oT.A, mische(kx, axEnde, nah) * mx, ky * my)
        g.uniform2f(oT.B, mische(kx, bxEnde, nah) * mx, ky * my)
        g.uniform1f(oT.Ra, mische(ra, R, weich(u)) * mx)
        g.uniform1f(oT.Rb, mische(rb, R, weich(u)) * mx)
        g.uniform1f(oT.K, k * mx)
        g.uniform1f(oT.Hoehe, flaeche.height)
        g.drawArrays(g.TRIANGLE_STRIP, 0, 4)
        g.useProgram(pViereck)
      } else {
        // Eine Blase: Sie schwingt aus und wird zu Glas, das Logo erscheint in ihrer Mitte
        const t3 = t - VORSPANN.eins
        const schwung = 0.15 * Math.exp(-5.5 * t3) * Math.sin(21 * t3)
        kugelZeichnen(kx, ky, R * (1 + schwung), R * (1 - schwung), 1, logoStand === "kaputt" ? 0 : weich(t3 / 0.5), logoStand === "da" ? weich((t3 - 0.2) / 0.4) : 0)
      }
    }

    // 4. Tropfen und Ringe
    for (let i = tropfen.length - 1; i >= 0; i--) {
      const tr = tropfen[i]
      tr.alter += dt
      if (tr.alter >= tr.dauer) {
        tropfen.splice(i, 1)
        continue
      }
      tr.vy += 620 * dt
      tr.x += tr.vx * dt
      tr.y += tr.vy * dt
      viereck(tr.x, tr.y, tr.r, tr.r, 0, Math.min(1, (1 - tr.alter / tr.dauer) * 1.6), 0, 0, 2, 1, 0)
    }
    for (let i = ringe.length - 1; i >= 0; i--) {
      const ring = ringe[i]
      ring.alter += dt
      if (ring.alter >= ring.dauer) {
        ringe.splice(i, 1)
        continue
      }
      const p = ring.alter / ring.dauer
      const r = ring.r * (1 + 0.35 * hinaus(p))
      viereck(ring.x, ring.y, r, r, 0, 1 - p, 0, 0, 3, 1, 0)
    }

    if (vorneBis >= 0 && zeit > vorneBis) {
      vorneBis = -1
      opt.onVorne?.(false)
    }
    if (!gemeldet) {
      gemeldet = true
      opt.onGlas(true)
    }
  }

  const mausBewegt = (e: PointerEvent) => {
    if (e.pointerType !== "mouse") return
    const rahmen = flaeche.getBoundingClientRect()
    maus = { x: e.clientX - rahmen.left, y: e.clientY - rahmen.top }
  }
  const mausWeg = () => {
    maus = null
  }
  const druck = (e: PointerEvent) => {
    if (stand.reduce) return
    const rahmen = flaeche.getBoundingClientRect()
    const x = e.clientX - rahmen.left
    const y = e.clientY - rahmen.top
    // Ein Finger stößt die Blasen in der Nähe an (die Maus schiebt sie ohnehin)
    if (e.pointerType !== "mouse") {
      for (const s of schweben) {
        const dx = s.x - x
        const dy = s.y - y
        const abstand = Math.hypot(dx, dy)
        if (abstand < 150 && abstand > 0.01) {
          const kraft = (1 - abstand / 150) * 260
          s.vx += (dx / abstand) * kraft
          s.vy += (dy / abstand) * kraft
          s.wackel = 1
        }
      }
    }
    const ziel = e.target instanceof Element ? e.target : null
    if (ziel?.closest("a, button, input, select, textarea, label, summary, [role='button'], [role='combobox'], [role='listbox'], [role='option'], [data-glas]")) return
    // Liegt die Ebene hinter dem Inhalt, zählt nur ein Tipp auf den freien Grund
    const obenauf = stand.schritt === 0 || vorneBis >= 0
    if (!obenauf && ziel && verdeckt(ziel, wurzel)) return
    let treffer: Schwebe | null = null
    for (const s of schweben) {
      if (s.ruhe > 0 || s.sicht < 0.5) continue
      if (Math.hypot(s.x - x, s.y - y) <= Math.max(s.r, 18) && (!treffer || s.r > treffer.r)) treffer = s
    }
    if (treffer) {
      platze(treffer.x, treffer.y, treffer.r)
      if (treffer.kurz > 0) schweben.splice(schweben.indexOf(treffer), 1)
      else treffer.ruhe = 1.2 + Math.random() * 1.6
    }
  }
  const ereignis = (e: Event) => {
    const d = (e as CustomEvent<GlasEreignis>).detail
    if (!d || stand.reduce) return
    const rahmen = flaeche.getBoundingClientRect()
    const x = d.x - rahmen.left
    const y = d.y - rahmen.top
    if (d.art === "platzt") platze(x, y, d.r)
    else {
      // Feier: Ein Schwung Blasen steigt von dieser Stelle auf und zerplatzt nach kurzer Zeit von selbst
      for (let i = 0; i < 18; i++) {
        const w = -Math.PI / 2 + (Math.random() * 2 - 1) * 1.25
        const tempo = 160 + Math.random() * 420
        schweben.push({
          ...neueSchwebe(rahmen.width, rahmen.height, false),
          x: x + (Math.random() * 2 - 1) * 24,
          y: y + (Math.random() * 2 - 1) * 12,
          vx: Math.cos(w) * tempo,
          vy: Math.sin(w) * tempo,
          r: 7 + Math.random() * 20,
          unscharf: 0,
          gross: 0.35,
          sicht: 1,
          kurz: 1.1 + Math.random() * 1.5,
        })
      }
      wind = 0.8
      vorneBis = zeit + 3
      opt.onVorne?.(true)
    }
    wecke()
  }
  const kontextWeg = (e: Event) => {
    e.preventDefault()
    verloren = true
    cancelAnimationFrame(bild)
    opt.onGlas(false)
  }
  window.addEventListener("pointermove", mausBewegt, { passive: true })
  window.addEventListener("pointerdown", druck, { passive: true })
  window.addEventListener("blur", mausWeg)
  document.documentElement.addEventListener("mouseleave", mausWeg)
  window.addEventListener(EREIGNIS, ereignis)
  window.addEventListener("resize", wecke)
  window.addEventListener("scroll", wecke, { passive: true })
  flaeche.addEventListener("webglcontextlost", kontextWeg)
  wecke()

  return {
    setze(neu) {
      if (neu.schritt !== undefined && neu.schritt !== stand.schritt) {
        // Windstoß in Laufrichtung: Die Blasen ziehen mit dem alten Schritt hinaus
        const richtung = neu.richtung ?? stand.richtung
        for (const s of schweben) s.vx -= richtung * (220 + Math.random() * 520) * (0.5 + Math.min(1, s.r / 30))
        wind = 0.8
      }
      if (neu.vorspann !== undefined && neu.vorspann !== stand.vorspann) {
        filmStart = neu.vorspann ? uhr() : -1
      }
      Object.assign(stand, neu)
      wecke()
    },
    ende() {
      weg = true
      cancelAnimationFrame(bild)
      window.removeEventListener("pointermove", mausBewegt)
      window.removeEventListener("pointerdown", druck)
      window.removeEventListener("blur", mausWeg)
      document.documentElement.removeEventListener("mouseleave", mausWeg)
      window.removeEventListener(EREIGNIS, ereignis)
      window.removeEventListener("resize", wecke)
      window.removeEventListener("scroll", wecke)
      flaeche.removeEventListener("webglcontextlost", kontextWeg)
      opt.onGlas(false)
      // Aufräumen, aber den Kontext behalten: Beim Entwickeln läuft der Effekt zweimal hintereinander auf derselben
      // Zeichenfläche, und ein verworfener Kontext käme nicht wieder
      g.deleteBuffer(puffer)
      g.deleteTexture(logo)
      g.deleteProgram(pViereck)
      g.deleteProgram(pVereint)
    },
  }
}
// ===== KI ENDE: Maschine der Glas-Ebene (ganze Datei) =====
