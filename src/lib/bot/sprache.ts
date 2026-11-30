// Hilfe-Bot, Teil 1: Sprache verstehen.
//
// Bevor der Bot eine Frage einordnet, wird sie „glattgezogen“: klein geschrieben, Umlaute in jeder Schreibweise gleich
// (ä, ae und a sind dasselbe), Umgangssprache und Kärntner Mundart auf Schriftdeutsch („i hob ka zeit“ → „ich habe
// kein zeit“), Abkürzungen ausgeschrieben („bwl“ → „betriebswirtschaft“), gedehnte Wörter gekürzt („hiiilfe“ → „hilfe“).
// Danach kommen Wortstämme („tutoren“ → „tutor“) und für Tippfehler zwei Werkzeuge: der Abstand nach Damerau-Levenshtein
// (vertauschte, fehlende, doppelte Buchstaben) und die Kölner Phonetik (klingt gleich, z. B. „matematik“ ≈ „mathematik“).
//
// Alles hier ist reine Rechnung ohne Speicher und ohne Netz: Es läuft im Browser, auch offline.

// ---------------------------------------------------------------------------
// Umlaute und Zeichen
// ---------------------------------------------------------------------------

/**
 * Umlaute in eine Form bringen: „ä“, „ae“ und „a“ werden gleich. So findet „konnen“, „koennen“ und „können“ dasselbe.
 * (Das ist bewusst grob: Für das Einordnen einer Frage zählt nur, dass dieselbe Frage immer gleich aussieht.)
 */
export function umlauteFalten(text: string) {
  return text
    .replace(/ß/g, "ss")
    .replace(/[äàáâã]/g, "a")
    .replace(/[öòóôõ]/g, "o")
    .replace(/[üùúû]/g, "u")
    .replace(/[éèêë]/g, "e")
    .replace(/[íìîï]/g, "i")
    .replace(/[čć]/g, "c")
    .replace(/[šś]/g, "s")
    .replace(/[žź]/g, "z")
    .replace(/ae/g, "a")
    .replace(/oe/g, "o")
    .replace(/ue/g, "u")
}

/** Emojis und Zeichen, die etwas bedeuten, als Wort (alles andere fällt weg) */
const ZEICHEN: [RegExp, string][] = [
  [/👍|👌|✅|☑️|🆗/gu, " ok "],
  [/🙏|❤️|❤|♥|💕|💖|😍|🥰|😘/gu, " danke "],
  [/👋|🖐️|✋/gu, " hallo "],
  [/😭|😢|😞|😔|☹️|🙁|💔/gu, " traurig "],
  [/😡|🤬|😠/gu, " wuetend "],
  [/🤔|❓|❔|\?/gu, " ? "],
  [/😂|🤣|😆|😅|😄|😁|😀|🙂|😊|😉/gu, " "],
  [/🆘/gu, " hilfe "],
  [/📄|📃|📝|🧾/gu, " blatt "],
  [/📷|📸/gu, " foto "],
  [/🖨️|🖨/gu, " drucken "],
  [/💬/gu, " schreiben "],
]

// ---------------------------------------------------------------------------
// Umgangssprache, Mundart, Abkürzungen
// ---------------------------------------------------------------------------

/**
 * Einzelne Wörter (nach dem Falten der Umlaute!) → Schriftdeutsch. Ein leerer Ersatz heißt: Füllwort, fällt weg.
 * Mehrere Wörter im Ersatz sind erlaubt („kp“ → „keine ahnung“).
 */
export const WOERTER: Record<string, string> = {
  // Kärntner und österreichische Mundart
  i: "ich",
  mi: "mich",
  mir: "mir",
  di: "dich",
  du: "du",
  ma: "mir",
  mia: "wir",
  net: "nicht",
  ned: "nicht",
  nit: "nicht",
  nt: "nicht",
  nich: "nicht",
  nix: "nichts",
  nixe: "nichts",
  wos: "was",
  woas: "weiss",
  wass: "was",
  wia: "wie",
  wie: "wie",
  wo: "wo",
  wohin: "wohin",
  wer: "wer",
  wea: "wer",
  wonn: "wann",
  wan: "wann",
  wenn: "wenn",
  des: "das",
  dess: "das",
  dos: "das",
  is: "ist",
  isch: "ist",
  isses: "ist es",
  hob: "habe",
  hab: "habe",
  hom: "haben",
  hamma: "haben wir",
  hast: "hast",
  host: "hast",
  ham: "haben",
  san: "sind",
  sein: "sein",
  bin: "bin",
  bist: "bist",
  wor: "war",
  woa: "war",
  ka: "kein",
  kan: "keinen",
  kane: "keine",
  koa: "kein",
  a: "ein",
  an: "einen",
  ane: "eine",
  oana: "einer",
  oans: "eins",
  zwa: "zwei",
  drei: "drei",
  bissl: "bisschen",
  bisserl: "bisschen",
  bissel: "bisschen",
  bisi: "bisschen",
  bischen: "bisschen",
  bisschen: "bisschen",
  hoit: "halt",
  holt: "halt",
  jo: "ja",
  jaa: "ja",
  jep: "ja",
  jup: "ja",
  yes: "ja",
  yep: "ja",
  na: "nein",
  naa: "nein",
  nope: "nein",
  nee: "nein",
  ne: "nein",
  no: "nein",
  geht: "geht",
  gehts: "geht es",
  gibts: "gibt es",
  gips: "gibt es",
  gibs: "gibt es",
  kanns: "kann es",
  kannst: "kannst",
  konnst: "kannst",
  kau: "kann",
  ko: "kann",
  kon: "kann",
  muass: "muss",
  muas: "muss",
  mus: "muss",
  muasst: "musst",
  soll: "soll",
  sollt: "sollte",
  mog: "mag",
  mag: "mag",
  wul: "will",
  wil: "will",
  wuil: "will",
  mecht: "moechte",
  mocht: "moechte",
  mochte: "moechte",
  mochat: "moechte",
  wurd: "wuerde",
  tat: "wuerde",
  tad: "wuerde",
  tuat: "tut",
  tua: "tue",
  gscheit: "richtig",
  gschwind: "schnell",
  heit: "heute",
  heut: "heute",
  moang: "morgen",
  morgn: "morgen",
  gestan: "gestern",
  nimma: "nicht mehr",
  nimmer: "nicht mehr",
  scho: "schon",
  schon: "schon",
  nu: "noch",
  nou: "noch",
  oiso: "also",
  olso: "also",
  oba: "aber",
  owa: "aber",
  aba: "aber",
  weu: "weil",
  wei: "weil",
  wal: "weil",
  dass: "dass",
  das: "das",
  daun: "dann",
  donn: "dann",
  denn: "denn",
  dort: "dort",
  do: "da",
  doa: "da",
  hier: "hier",
  pfiat: "tschuess",
  pfiati: "tschuess",
  baba: "tschuess",
  ciao: "tschuess",
  tschau: "tschuess",
  tschuss: "tschuess",
  tschus: "tschuess",
  bye: "tschuess",
  cya: "tschuess",
  servus: "hallo",
  servas: "hallo",
  seas: "hallo",
  griasdi: "hallo",
  griasdich: "hallo",
  grussgott: "hallo",
  gruss: "hallo",
  hi: "hallo",
  hii: "hallo",
  hey: "hallo",
  heyy: "hallo",
  hallo: "hallo",
  halo: "hallo",
  hallochen: "hallo",
  moin: "hallo",
  yo: "hallo",
  hello: "hallo",
  guten: "guten",
  oida: "",
  oide: "",
  olda: "",
  alter: "",
  bro: "",
  bruder: "",
  digga: "",
  diggi: "",
  dude: "",
  eh: "",
  eig: "eigentlich",
  eigtl: "eigentlich",
  eigl: "eigentlich",
  halt: "",
  irgendwie: "",
  einfach: "",
  mal: "",
  mol: "",
  amol: "",
  bitte: "bitte",
  bite: "bitte",
  pls: "bitte",
  plz: "bitte",
  plss: "bitte",
  please: "bitte",
  bidde: "bitte",
  danke: "danke",
  dankee: "danke",
  danki: "danke",
  dnake: "danke",
  danek: "danke",
  thx: "danke",
  thanks: "danke",
  thank: "danke",
  thankyou: "danke",
  ty: "danke",
  merci: "danke",
  dankeschon: "danke",
  vielen: "vielen",
  vg: "",
  lg: "",
  glg: "",
  mfg: "",
  lol: "",
  xd: "",
  haha: "",
  hahaha: "",
  hehe: "",
  ok: "ok",
  okay: "ok",
  oki: "ok",
  okey: "ok",
  okk: "ok",
  kk: "ok",
  passt: "ok",
  basst: "ok",
  sry: "entschuldigung",
  sorry: "entschuldigung",
  sorri: "entschuldigung",
  tschuldigung: "entschuldigung",
  kp: "keine ahnung",
  idk: "keine ahnung",
  vllt: "vielleicht",
  vlt: "vielleicht",
  vill: "vielleicht",
  viell: "vielleicht",
  wsl: "wahrscheinlich",
  ggf: "gegebenenfalls",
  usw: "",
  bzw: "oder",
  zb: "zum beispiel",
  u: "und",
  nd: "und",
  un: "und",
  od: "oder",
  oda: "oder",
  wg: "wegen",
  wegn: "wegen",
  mit: "mit",
  ohne: "ohne",
  fur: "fuer",
  fuer: "fuer",
  fia: "fuer",
  vo: "von",
  vom: "von",
  zum: "zu",
  zur: "zu",
  ins: "in",
  im: "in",
  am: "an",
  gut: "gut",
  guad: "gut",
  guat: "gut",
  schlecht: "schlecht",
  schiach: "schlecht",
  orsch: "schlecht",
  mega: "sehr",
  voll: "sehr",
  urr: "sehr",
  ur: "sehr",
  sau: "sehr",
  echt: "wirklich",
  wirkli: "wirklich",
  ehrlich: "wirklich",
  warum: "warum",
  wieso: "warum",
  weshalb: "warum",
  wiaso: "warum",
  wiso: "warum",
  wozu: "warum",
  wofur: "wofuer",
  wann: "wann",
  wieviel: "wie viel",
  wieviele: "wie viele",
  wv: "wie viel",
  // Schule und App
  app: "app",
  ap: "app",
  website: "app",
  webseite: "app",
  homepage: "app",
  seite: "app",
  plattform: "app",
  site: "app",
  page: "app",
  tutor: "tutor",
  tutorin: "tutor",
  tutoren: "tutor",
  tutorinnen: "tutor",
  tutorrin: "tutor",
  tuter: "tutor",
  tutr: "tutor",
  toutor: "tutor",
  nachhilfelehrer: "tutor",
  nachhilfelehrerin: "tutor",
  nachhilfeperson: "tutor",
  nachhilfegeber: "tutor",
  helfer: "tutor",
  nachhilfe: "nachhilfe",
  nachilfe: "nachhilfe",
  nachhilf: "nachhilfe",
  nachhiilfe: "nachhilfe",
  lehrer: "lehrperson",
  lehrerin: "lehrperson",
  lehrerinnen: "lehrperson",
  lehrkraft: "lehrperson",
  lehrperson: "lehrperson",
  lehrpersonen: "lehrperson",
  prof: "lehrperson",
  professor: "lehrperson",
  professorin: "lehrperson",
  profin: "lehrperson",
  fesor: "lehrperson",
  sv: "sv",
  schulervertretung: "sv",
  schulervertreter: "sv",
  schulsprecher: "sv",
  schulsprecherin: "sv",
  schulerinnenvertretung: "sv",
  vertretung: "sv",
  admin: "admin",
  verwaltung: "admin",
  sekretariat: "sekretariat",
  direktion: "direktion",
  direktor: "direktion",
  direktorin: "direktion",
  teams: "teams",
  team: "teams",
  ms: "",
  microsoft: "",
  temas: "teams",
  teamz: "teams",
  pdf: "blatt",
  zettel: "blatt",
  formular: "blatt",
  dokument: "blatt",
  blatt: "blatt",
  blatter: "blatt",
  papier: "blatt",
  unterschrift: "unterschrift",
  unterschreiben: "unterschrift",
  unterschriebn: "unterschrift",
  untaschrift: "unterschrift",
  signatur: "unterschrift",
  hochladen: "hochladen",
  hochlade: "hochladen",
  uploaden: "hochladen",
  upload: "hochladen",
  uploade: "hochladen",
  raufladen: "hochladen",
  aufelodn: "hochladen",
  drucken: "drucken",
  ausdrucken: "drucken",
  drucker: "drucken",
  print: "drucken",
  printen: "drucken",
  handy: "handy",
  telefon: "handy",
  smartphone: "handy",
  iphone: "iphone",
  android: "android",
  samsung: "android",
  pc: "computer",
  laptop: "computer",
  computer: "computer",
  rechner: "computer",
  login: "anmelden",
  einloggen: "anmelden",
  anmelden: "anmelden",
  registrieren: "anmelden",
  account: "konto",
  acc: "konto",
  konto: "konto",
  profil: "profil",
  pw: "passwort",
  passwort: "passwort",
  kennwort: "passwort",
  ha: "hausuebung",
  hu: "hausuebung",
  hausubung: "hausuebung",
  hausaufgabe: "hausuebung",
  hausaufgaben: "hausuebung",
  hue: "hausuebung",
  sa: "schularbeit",
  schularbeit: "schularbeit",
  test: "test",
  matura: "matura",
  reifeprufung: "matura",
  geld: "geld",
  euro: "geld",
  kosten: "kosten",
  kostet: "kosten",
  gratis: "kostenlos",
  umsonst: "kostenlos",
  kostenlos: "kostenlos",
  free: "kostenlos",
  bezahlen: "bezahlen",
  zahlen: "bezahlen",
  bezahlt: "bezahlen",
}

/** Feste Wendungen aus mehreren Wörtern (nach dem Falten): werden vor dem Zerlegen ersetzt */
const WENDUNGEN: [RegExp, string][] = [
  [/\bwie geht'?s\b|\bwie gehts\b|\bwia gehts\b|\bwie geht es dir\b|\bwie gehts dir\b|\bwas geht\b|\bwos geht\b/g, " wie geht es dir "],
  [/\bgrus+ ?gott\b|\bgrias ?di(ch)?\b|\bgruss di(ch)?\b/g, " hallo "],
  [/\bguten (morgen|tag|abend)\b|\bmahlzeit\b/g, " hallo "],
  [/\bbis (bald|dann|spater|morgen)\b|\bschonen tag\b/g, " tschuess "],
  [/\bkeine ahnung\b|\bkA\b/gi, " keine ahnung "],
  [/\bms ?teams\b|\bmicrosoft ?teams\b/g, " teams "],
  [/\bnachhilfe ?lehrer(in)?\b|\bnachhilfe ?geber(in)?\b|\bnachhilfe ?person\b/g, " tutor "],
  [/\bschul(er|erinnen)? ?vertretung\b|\bschul ?sprecher(in)?\b/g, " sv "],
  [/\bhome ?screen\b|\bstart ?bildschirm\b|\bhome ?bildschirm\b/g, " startbildschirm "],
  [/\bdark ?mode\b|\bdunkel ?modus\b|\bnacht ?modus\b|\bdunkles design\b/g, " dunkelmodus "],
  [/\bqr ?code\b|\bqr\b/g, " qrcode "],
  [/\bto ?do\b/g, " aufgabe "],
  [/\bonline\b/g, " online "],
  [/\bvor ?ort\b/g, " vorort "],
  [/\bin der schule\b/g, " vorort "],
  [/\bzuruck ?ziehen\b|\bzuruckziehen\b|\bruckgangig\b/g, " zurueckziehen "],
  [/\babmelden\b|\bauslogg?en\b|\blogout\b/g, " abmelden "],
  [/\bhaus ?ubung(en)?\b|\bhaus ?aufgabe(n)?\b/g, " hausuebung "],
  [/\bschul ?arbeit(en)?\b/g, " schularbeit "],
  [/\bfunktioniert nicht\b|\bgeht nicht\b|\bklappt nicht\b|\bfunzt nicht\b|\bfunkt nicht\b|\bgeht net\b|\bgeht ned\b|\bkaputt\b|\bbug\b|\bfehler\b|\bspinnt\b|\bhangt\b/g, " problem kaputt "],
  [/\bwer bist du\b|\bwas bist du\b|\bbist du (ein )?(bot|mensch|ki|roboter|chatgpt)\b/g, " wer bist du bot "],
]

// ---------------------------------------------------------------------------
// Normalisieren
// ---------------------------------------------------------------------------

/** Text so umformen, dass dieselbe Frage immer gleich aussieht. Ergibt einen Satz aus Kleinbuchstaben, Ziffern und Leerzeichen. */
export function normalisiere(roh: string) {
  let t = ` ${roh} `
  for (const [muster, ersatz] of ZEICHEN) t = t.replace(muster, ersatz)
  t = t.toLowerCase()
  // Gedehnte Wörter („hiiiilfe“, „neeein“) auf einen Buchstaben kürzen; echte Doppelbuchstaben bleiben
  t = t.replace(/([a-zäöüß])\1{2,}/g, "$1")
  t = umlauteFalten(t)
  // Apostroph und Bindestrich verbinden („gibt's“ → „gibts“, „e-mail“ → „email“)
  t = t.replace(/['’`´]/g, "").replace(/(\w)-(\w)/g, "$1$2")
  for (const [muster, ersatz] of WENDUNGEN) t = t.replace(muster, ersatz)
  // Zahl und Punkt („2. klasse“) als Ordnungszahl behalten
  t = t.replace(/(\d+)\./g, "$1 ")
  t = t.replace(/[^a-z0-9?+\-*/=:() ]+/g, " ")
  const woerter = t
    .split(/\s+/)
    .filter(Boolean)
    .flatMap((w) => {
      if (w === "?") return []
      const ersatz = WOERTER[w]
      if (ersatz === undefined) return [w]
      return ersatz ? ersatz.split(" ") : []
    })
  return woerter.join(" ").trim()
}

// ---------------------------------------------------------------------------
// Wörter, Stämme, Füllwörter
// ---------------------------------------------------------------------------

/** Füllwörter, die für die Bedeutung einer Frage nichts beitragen (nach dem Normalisieren) */
export const FUELLWOERTER = new Set(
  (
    "der die das den dem des ein eine einen einem einer eines und oder aber auch noch schon nur so ja nein doch denn dann da " +
    "ich du er sie es wir ihr mich dich mir dir uns euch sich mein meine meinen meinem meiner dein deine deinen deinem " +
    "ist bin bist sind seid war waren sein habe hast hat haben hatte wird werden wurde kann kannst koennen muss musst " +
    "soll sollte will willst mag moechte wuerde tut tue mache machen macht " +
    "in an auf aus bei mit nach von vor zu zum zur ueber unter fuer um durch gegen ohne bis seit " +
    "wie was wo wer wen wem wessen wann warum welche welcher welches wieso wofuer wohin woher " +
    "bitte danke mal halt eben gerade jetzt hier dort sehr ganz gar etwas viel mehr wenig " +
    "man als wenn dass ob weil damit sodass also eigentlich vielleicht"
  ).split(" ")
)

/** Fragewörter: Sie sind Füllwörter beim Suchen, bestimmen aber die Art der Frage (wo? wann? wie?) */
export const FRAGEWOERTER = new Set(["wie", "was", "wo", "wer", "wann", "warum", "welche", "welcher", "welches", "wohin", "woher", "wofuer", "ob"])

/**
 * Einfacher Wortstamm für Deutsch (stark gekürzte Snowball-Regeln): „tutoren“ → „tutor“, „hochgeladen“ → „hochgelad“,
 * „blaetter“ → „blatt“. Kurze Wörter bleiben, wie sie sind.
 */
export function stamm(wort: string) {
  let w = wort
  if (w.length <= 3 || /^\d/.test(w)) return w
  // ge-…-t und ge-…-en am Partizip nicht anfassen (das „ge“ ist oft Teil des Wortes), nur die Endung
  for (const endung of ["innen", "ungen", "erin", "ern", "ung", "heit", "keit", "lich", "isch", "end", "est", "en", "em", "er", "es", "st", "e", "s", "n", "t"]) {
    if (w.length - endung.length >= 3 && w.endsWith(endung)) {
      w = w.slice(0, -endung.length)
      break
    }
  }
  // Doppelte Endbuchstaben glätten („blatt“ und „blat“ sind gleich)
  return w.replace(/(.)\1$/, "$1")
}

/** Inhaltswörter einer normalisierten Frage (ohne Füllwörter) */
export function inhalt(normal: string) {
  return normal.split(" ").filter((w) => w && !FUELLWOERTER.has(w))
}

// ---------------------------------------------------------------------------
// Tippfehler: Damerau-Levenshtein und Kölner Phonetik
// ---------------------------------------------------------------------------

/** Wie viele Schritte (einfügen, löschen, ersetzen, zwei Nachbarn tauschen) zwischen zwei Wörtern liegen. Bricht ab über `grenze`. */
export function abstand(a: string, b: string, grenze = 3): number {
  if (a === b) return 0
  if (Math.abs(a.length - b.length) > grenze) return grenze + 1
  const n = a.length
  const m = b.length
  let vorvor = new Array<number>(m + 1).fill(0)
  let vor = Array.from({ length: m + 1 }, (_, j) => j)
  let jetzt = new Array<number>(m + 1).fill(0)
  for (let i = 1; i <= n; i++) {
    jetzt[0] = i
    let kleinste = jetzt[0]
    for (let j = 1; j <= m; j++) {
      const kosten = a[i - 1] === b[j - 1] ? 0 : 1
      let wert = Math.min(vor[j] + 1, jetzt[j - 1] + 1, vor[j - 1] + kosten)
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) wert = Math.min(wert, vorvor[j - 2] + 1)
      jetzt[j] = wert
      if (wert < kleinste) kleinste = wert
    }
    if (kleinste > grenze) return grenze + 1
    ;[vorvor, vor, jetzt] = [vor, jetzt, vorvor]
  }
  return vor[m]
}

/** Erlaubter Tippfehler-Abstand nach Wortlänge: kurze Wörter müssen stimmen, lange dürfen zwei Fehler haben */
export function erlaubterAbstand(laenge: number) {
  return laenge <= 3 ? 0 : laenge <= 6 ? 1 : 2
}

/**
 * Kölner Phonetik: Wörter, die gleich klingen, bekommen denselben Code („Mathematik“, „Matematik“, „Mahtematick“).
 * Nach Hans Joachim Postel (1969), wie in der deutschen Ahnenforschung und Namenssuche üblich.
 */
export function phonetik(wort: string) {
  const w = umlauteFalten(wort.toLowerCase()).replace(/[^a-z]/g, "")
  if (!w) return ""
  const code: string[] = []
  for (let i = 0; i < w.length; i++) {
    const c = w[i]
    const vor = w[i - 1] ?? ""
    const nach = w[i + 1] ?? ""
    let z = ""
    if ("aeijouy".includes(c)) z = "0"
    else if (c === "h") z = ""
    else if (c === "b") z = "1"
    else if (c === "p") z = nach === "h" ? "3" : "1"
    else if (c === "d" || c === "t") z = "csz".includes(nach) ? "8" : "2"
    else if (c === "f" || c === "v" || c === "w") z = "3"
    else if (c === "g" || c === "k" || c === "q") z = "4"
    else if (c === "c") {
      if (i === 0) z = "ahkloqrux".includes(nach) ? "4" : "8"
      else z = "sz".includes(vor) ? "8" : "ahkoqux".includes(nach) ? "4" : "8"
    } else if (c === "x") z = "ckq".includes(vor) ? "8" : "48"
    else if (c === "l") z = "5"
    else if (c === "m" || c === "n") z = "6"
    else if (c === "r") z = "7"
    else if (c === "s" || c === "z") z = "8"
    if (z) code.push(z)
  }
  // Gleiche Nachbarn zusammenfassen, Nullen (Vokale) außer am Anfang weglassen
  let aus = ""
  for (const z of code.join("")) if (aus.at(-1) !== z) aus += z
  return aus[0] + aus.slice(1).replace(/0/g, "")
}

/** Wortschatz nach Anfangsbuchstaben (damit nicht jedes Mal alle Wörter verglichen werden) und schon gefundene Korrekturen */
const nachAnfang = new WeakMap<Set<string>, Map<string, string[]>>()
const gemerkt = new WeakMap<Set<string>, Map<string, string>>()

/**
 * Ein unbekanntes Wort auf das nächste bekannte Wort setzen (Tippfehler). Gibt das Wort selbst zurück, wenn nichts
 * nah genug ist. `bekannt` ist der Wortschatz des Bots, `nachPhonetik` derselbe Wortschatz nach Kölner Phonetik.
 * Verglichen wird mit Wörtern gleichen Anfangs (der erste Buchstabe ist fast immer richtig), sonst nach dem Klang.
 */
export function korrigiere(wort: string, bekannt: Set<string>, nachPhonetik: Map<string, string[]>): string {
  if (bekannt.has(wort) || wort.length < 4 || /\d/.test(wort)) return wort
  let cache = gemerkt.get(bekannt)
  if (!cache) gemerkt.set(bekannt, (cache = new Map()))
  const schon = cache.get(wort)
  if (schon !== undefined) return schon
  let gruppen = nachAnfang.get(bekannt)
  if (!gruppen) {
    gruppen = new Map()
    for (const w of bekannt) gruppen.set(w[0], [...(gruppen.get(w[0]) ?? []), w])
    nachAnfang.set(bekannt, gruppen)
  }
  const grenze = erlaubterAbstand(wort.length)
  let bestes = wort
  let besterAbstand = grenze + 1
  for (const kandidat of gruppen.get(wort[0]) ?? []) {
    if (Math.abs(kandidat.length - wort.length) > grenze) continue
    const d = abstand(wort, kandidat, grenze)
    if (d < besterAbstand) {
      bestes = kandidat
      besterAbstand = d
      if (d === 1) break
    }
  }
  if (bestes === wort) {
    // Klingt gleich? Dann das gleich klingende Wort mit der ähnlichsten Länge nehmen
    const gleich = wort.length >= 5 ? nachPhonetik.get(phonetik(wort)) : undefined
    if (gleich?.length) bestes = [...gleich].sort((a, b) => Math.abs(a.length - wort.length) - Math.abs(b.length - wort.length))[0]
  }
  cache.set(wort, bestes)
  return bestes
}

// ---------------------------------------------------------------------------
// Zeichen-N-Gramme (für die Ähnlichkeit ganzer Fragen)
// ---------------------------------------------------------------------------

/** Buchstaben-Dreier eines Wortes mit Rand: „blatt“ → „#bl“, „bla“, „lat“, „att“, „tt#“ */
export function dreier(wort: string) {
  const w = `#${wort}#`
  const aus: string[] = []
  for (let i = 0; i + 3 <= w.length; i++) aus.push(w.slice(i, i + 3))
  return aus
}

/** Schneller Hash eines Textes in den Bereich 0 … groesse-1 (FNV-1a, 32 Bit) */
export function hash(text: string, groesse: number) {
  let h = 0x811c9dc5
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i)
    h = Math.imul(h, 0x01000193)
  }
  return (h >>> 0) % groesse
}
