// Hilfe-Bot, Teil 1: Sprache verstehen.
//
// Bevor der Bot eine Frage einordnet, wird sie „glattgezogen“: klein geschrieben, Umlaute in jeder Schreibweise gleich
// (ä, ae und a sind dasselbe), Umgangssprache und Kärntner Mundart auf Schriftdeutsch („i hob ka zeit“ → „ich habe
// kein zeit“), Abkürzungen ausgeschrieben („bwl“ → „betriebswirtschaft“), gedehnte Wörter gekürzt („hiiilfe“ → „hilfe“),
// getrennte Verben wieder zusammengesetzt („wie melde ich mich ab“ → „abmelden“).
// Danach kommen Wortstämme („tutoren“ → „tutor“) und für Tippfehler zwei Werkzeuge: der Abstand nach Damerau-Levenshtein
// (vertauschte, fehlende, doppelte Buchstaben) und die Kölner Phonetik (klingt gleich, z. B. „matematik“ ≈ „mathematik“).
// Korrigiert wird vorsichtig: Ein Wort, das es im Deutschen gibt (deutsch.ts), ist kein Tippfehler, auch wenn der Bot
// es nicht kennt. Lange zusammengesetzte Wörter („Mathenachhilfe“) werden in bekannte Teile zerlegt.
//
// Alles hier ist reine Rechnung ohne Speicher und ohne Netz: Es läuft im Browser, auch offline.

import { DEUTSCH } from "@/lib/bot/deutsch"

// ---------------------------------------------------------------------------
// Umlaute und Zeichen
// ---------------------------------------------------------------------------

/**
 * Umlaute in eine Form bringen: „ä“, „ae“ und „a“ werden gleich. So findet „konnen“, „koennen“ und „können“ dasselbe.
 * (Das ist bewusst grob: Für das Einordnen einer Frage zählt nur, dass dieselbe Frage immer gleich aussieht.)
 */
export function umlauteFalten(text: string) {
  return paareFalten(zeichenFalten(text))
}

/** Umlaute und Akzente als einzelne Zeichen: „ä“ → „a“, „ß“ → „ss“ */
function zeichenFalten(text: string) {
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
}

/** Umlaute als Buchstabenpaar: „ae“ → „a“, „oe“ → „o“, „ue“ → „u“ */
function paareFalten(text: string) {
  return (
    text
      .replace(/ae/g, "a")
      .replace(/oe/g, "o")
      // „ue“ nach a, e und q ist kein Umlaut („neue“, „dauer“, „quelle“)
      .replace(/(?<![aeq])ue/g, "u")
  )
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
  gewackel: "wackeln",
  gezappel: "zappeln",
  gehupfe: "hupfen",
  herumgehupfe: "hupfen",
  blattl: "blatt",
  blatterl: "blatt",
  blattal: "blatt",
  zettl: "zettel",
  zettal: "zettel",
  kau: "kann",
  kaun: "kann",
  kaunn: "kann",
  kaunst: "kannst",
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
  hawedere: "hallo",
  habedere: "hallo",
  hawidere: "hallo",
  habidere: "hallo",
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
  bestatigungsblatt: "blatt",
  bestatigungsblatter: "blatt",
  unterschriftenblatt: "blatt",
  anmeldeblatt: "blatt",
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
  anmeldn: "anmelden",
  onmeldn: "anmelden",
  omeldn: "anmelden",
  onmodn: "anmelden",
  omodn: "anmelden",
  onmoden: "anmelden",
  omoden: "anmelden",
  aunmodn: "anmelden",
  aunmoden: "anmelden",
  anmodn: "anmelden",
  anmoden: "anmelden",
  registrieren: "anmelden",
  account: "konto",
  acc: "konto",
  // Verwandte Wörter auf eines bringen: So reicht ein Beispielsatz für viele Formulierungen
  unfreundlich: "gemein",
  fies: "gemein",
  frech: "gemein",
  unhoflich: "gemein",
  respektlos: "gemein",
  grob: "gemein",
  bose: "gemein",
  ungut: "gemein",
  verschwunden: "weg",
  futsch: "weg",
  auszeit: "pause",
  haberer: "freund",
  einverstandnis: "zustimmung",
  einwilligung: "zustimmung",
  erlaubnis: "zustimmung",
  // „Nutzer“ und „nutzen“ hätten sonst denselben Stamm („kann ich das am Handy nutzen?“ wäre dann eine Frage zur Nutzerverwaltung)
  nutzer: "konto",
  nutzern: "konto",
  nutzerin: "konto",
  benutzer: "konto",
  benutzern: "konto",
  user: "konto",
  usern: "konto",
  users: "konto",
  // Unregelmäßige Partizipien (die regelmäßigen erkennt `stamm`)
  gefunden: "finden",
  geholfen: "helfen",
  geschrieben: "schreiben",
  unterschrieben: "unterschreiben",
  genommen: "nehmen",
  gegangen: "gehen",
  gesprochen: "sprechen",
  gewusst: "wissen",
  verstanden: "verstehen",
  gebracht: "bringen",
  gezogen: "ziehen",
  zuruckgezogen: "zuruckziehen",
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
  kost: "kosten",
  kostn: "kosten",
  kostat: "kosten",
  gratis: "kostenlos",
  umsonst: "kostenlos",
  kostenlos: "kostenlos",
  free: "kostenlos",
  bezahlen: "bezahlen",
  zahlen: "bezahlen",
  bezahlt: "bezahlen",
  teuer: "kosten",
  teur: "kosten",
  preis: "kosten",
  billig: "kosten",
  // Verstehen (so reden Schülerinnen und Schüler)
  kapier: "verstehe",
  kapiere: "verstehe",
  kapieren: "verstehe",
  kapiert: "verstehe",
  check: "verstehe",
  checke: "verstehe",
  checken: "verstehe",
  checks: "verstehe",
  gecheckt: "verstehe",
  raff: "verstehe",
  raffe: "verstehe",
  raffen: "verstehe",
  gerafft: "verstehe",
  peil: "verstehe",
  peile: "verstehe",
  versteh: "verstehe",
  verstehen: "verstehe",
  verstehst: "verstehe",
  vasteh: "verstehe",
  vastehe: "verstehe",
  begreif: "verstehe",
  begreife: "verstehe",
  // Bekommen, brauchen
  krieg: "bekomme",
  kriege: "bekomme",
  kriegen: "bekommen",
  kriegt: "bekommt",
  kriagt: "bekommt",
  griag: "bekomme",
  erhalte: "bekomme",
  erhalten: "bekommen",
  benotige: "brauche",
  benotigen: "brauchen",
  brauch: "brauche",
  // Noten
  funfer: "schlecht",
  "5er": "schlecht",
  fleck: "schlecht",
  fetzen: "schlecht",
  fetzn: "schlecht",
  negativ: "schlecht",
  durchgefallen: "schlecht",
  // Personen in der Schule
  schuler: "schuler",
  schulerin: "schuler",
  schulerinnen: "schuler",
  schulern: "schuler",
  mitschuler: "schuler",
  mitschulerin: "schuler",
  nachhilfeschuler: "schuler",
  lehrern: "lehrperson",
  lehrers: "lehrperson",
  profs: "lehrperson",
  lehra: "lehrperson",
  fachlehrer: "lehrperson",
  fachlehrerin: "lehrperson",
  kv: "klassenvorstand",
  klassenvorstandin: "klassenvorstand",
  klassenlehrer: "klassenvorstand",
  klassenlehrerin: "klassenvorstand",
  eltern: "eltern",
  mama: "eltern",
  papa: "eltern",
  mutter: "eltern",
  vater: "eltern",
  erziehungsberechtigte: "eltern",
  freund: "freund",
  freundin: "freund",
  freunde: "freund",
  freundinnen: "freund",
  kumpel: "freund",
  kollege: "freund",
  kollegin: "freund",
  spezi: "freund",
  // Bilder
  bild: "foto",
  bilder: "foto",
  fotos: "foto",
  profilbild: "profil foto",
  profilfoto: "profil foto",
  pfp: "profil foto",
  pb: "profil foto",
  selfie: "foto",
  // Technik
  wlan: "internet",
  wifi: "internet",
  netz: "internet",
  empfang: "internet",
  insta: "instagram",
  snap: "snapchat",
  screenshot: "screenshot",
  bildschirmfoto: "screenshot",
  mail: "email",
  mails: "email",
  emails: "email",
  button: "knopf",
  buttons: "knopf",
  taste: "knopf",
  schaltflache: "knopf",
  // Mehr Kärntnerisch
  lei: "nur",
  decht: "doch",
  eppa: "vielleicht",
  nocha: "dann",
  nochand: "dann",
  gach: "schnell",
  hiaz: "jetzt",
  hiatz: "jetzt",
  jetz: "jetzt",
  jz: "jetzt",
  weng: "bisschen",
  wengl: "bisschen",
  olls: "alles",
  ollas: "alles",
  ois: "alles",
  olle: "alle",
  kummt: "kommt",
  kimmt: "kommt",
  kumm: "komm",
  sog: "sag",
  sogn: "sagen",
  sogst: "sagst",
  ondas: "anders",
  onders: "anders",
  ondere: "andere",
  onderen: "anderen",
  klan: "klein",
  kloa: "klein",
  schui: "schule",
  kloss: "klasse",
  wissn: "wissen",
  waas: "weiss",
  wearn: "werden",
  wern: "werden",
  wean: "werden",
  wead: "werde",
  werd: "werde",
  wiad: "wird",
  weat: "wird",
  wiast: "wirst",
  mochn: "machen",
  moch: "mache",
  gibt: "gibt",
  gibst: "gibst",
  gebn: "geben",
  gebm: "geben",
  gem: "geben",
  hobn: "haben",
  hots: "hat es",
  homs: "haben sie",
  kemma: "kommen",
  gemma: "gehen wir",
  schaun: "schauen",
  schau: "schau",
  leiwand: "gut",
  ursuper: "gut",
  zach: "schwierig",
  schwar: "schwierig",
  schwer: "schwierig",
  schwierig: "schwierig",
  // Englisch: ein paar Grundwörter, damit auch eine englische Frage ankommt
  how: "wie",
  what: "was",
  where: "wo",
  who: "wer",
  when: "wann",
  why: "warum",
  which: "welche",
  become: "werden",
  need: "brauche",
  teacher: "lehrperson",
  cost: "kosten",
  price: "kosten",
  delete: "loschen",
  password: "passwort",
  student: "schuler",
  tutoring: "nachhilfe",
  subject: "fach",
  subjects: "fach",
  // Fragen nach Menge, Dauer, Häufigkeit (als ein Wort, siehe WENDUNGEN)
  wieviel: "wieviel",
  wieviele: "wieviel",
  wv: "wieviel",
}

/** Feste Wendungen aus mehreren Wörtern (nach dem Falten): werden vor dem Zerlegen ersetzt */
const WENDUNGEN: [RegExp, string][] = [
  // „alter, wie geht das?“ ist eine Anrede; „ab welchem alter“ nicht
  [/^\s*(?:ey |he |na |boah |oh )?alter\b(?! (?:muss|ist|darf|braucht|spielt))/g, " "],
  // „echt schlecht“, „richtig gut“: Die Verstärkung fällt weg („echt“ allein bleibt: „sind die Personen echt?“)
  [/\b(?:echt|wirklich|richtig|ziemlich|total|extrem) (schlecht|gut|schwer|schwierig|cool|toll|super|blod|mies|dringend|viel|wenig|gern|oft|lang|lange|teuer|wichtig|nett|gemein|traurig|mude|nervos|gestresst|schlimm|langweilig|kompliziert|einfach|leicht|schnell|langsam|klein|gross|hell|dunkel)\b/g, " $1 "],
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
  [/\bzuruck ?ziehen\b|\bzuruckziehen\b|\bruckgangig\b/g, " zurueckziehen "],
  [/\babmelden\b|\bauslogg?en\b|\blogout\b/g, " abmelden "],
  [/\bhaus ?ubung(en)?\b|\bhaus ?aufgabe(n)?\b/g, " hausuebung "],
  [/\bschul ?arbeit(en)?\b/g, " schularbeit "],
  [/\b(?:funktioniert|funktionirt|geht|klappt|funzt|funkt|lauft|tut) (?:nicht|net|ned|nit|nd|nimma|nimmer)\b|\bkaputt\b|\bbug\b|\bfehler\b|\bspinnt\b|\bhangt\b/g, " problem kaputt "],
  [/\bwer bist du\b|\bwas bist du\b|\bbist du (ein |eine |a )?(bot|mensch|ki|roboter|chatgpt|maschine|person)\b/g, " wer bist du bot "],
  // Fragen nach Menge, Dauer, Häufigkeit und Zeitpunkt bekommen ein eigenes Fragewort (sonst bliebe von „wie viele“ nichts übrig)
  [/\bwie ?viele?\b|\bwia ?vu\b|\bwie ?vu\b/g, " wieviel "],
  [/\bwie lang(e)?\b|\bwia long\b/g, " wielange "],
  [/\bwie oft\b/g, " wieoft "],
  [/\bwie alt\b/g, " wiealt "],
  [/\bab wann\b|\bseit wann\b|\bbis wann\b/g, " abwann "],
  [/\bkeinen? bock\b|\bnull bock\b|\bkeine lust\b|\bka lust\b/g, " keinelust "],
  [/\b(nicht mehr|nimmer|nimma|kein|keine) (tutor(in)?|nachhilfe) (mehr )?(sein|machen|geben)\b/g, " aufhoren tutor "],
  [/\be ?mail(s)?\b/g, " email "],
  [/\bhell(er)? ?modus\b|\blight ?mode\b/g, " hellmodus "],
  [/\bzu zweit\b|\bzu dritt\b|\bin der gruppe\b|\bals gruppe\b|\bgemeinsam mit\b/g, " gruppe "],
  [/\bnicht genugend\b/g, " schlecht "],
  [/\bgeht es\b(?= (auch|das|ohne|mit|am|auf|uber))/g, " funktioniert es "],
]

// ---------------------------------------------------------------------------
// Trennbare Verben
// ---------------------------------------------------------------------------

/** Formen häufiger trennbarer Verben (nach dem Falten der Umlaute) → Grundform */
const VERB_FORMEN: Record<string, string> = {}
for (const [grundform, formen] of [
  ["melden", "melde meldest meldet melden meld"],
  ["sagen", "sage sagst sagt sag"],
  ["schreiben", "schreibe schreibst schreibt schreib"],
  ["laden", "lade ladest ladst ladet ladt lad"],
  ["drucken", "drucke druckst druckt druck"],
  ["schalten", "schalte schaltest schaltet schalt"],
  ["ziehen", "ziehe ziehst zieht zieh"],
  ["horen", "hore horst hort hor"],
  ["loggen", "logge loggst loggt logg"],
  ["blenden", "blende blendest blendet blend"],
  ["geben", "gebe gibst gibt gib geb"],
  ["stellen", "stelle stellst stellt stell"],
  ["fangen", "fange fangst fangt fang"],
  ["rufen", "rufe rufst ruft ruf"],
  ["nehmen", "nehme nimmst nimmt nimm nehm"],
  ["schicken", "schicke schickst schickt schick"],
  ["senden", "sende sendest sendet send"],
  ["legen", "lege legst legt leg"],
  ["tragen", "trage tragst tragt trag"],
  ["sehen", "sehe siehst sieht sieh seh"],
  ["schauen", "schaue schaust schaut schau"],
  ["fullen", "fulle fullst fullt full"],
  ["lehnen", "lehne lehnst lehnt lehn"],
  ["wahlen", "wahle wahlst wahlt wahl"],
  ["kreuzen", "kreuze kreuzt kreuz"],
  ["setzen", "setze setzt setz"],
  ["machen", "mache machst macht mach"],
  ["fugen", "fuge fugst fugt fug"],
  ["kommen", "komme kommst kommt komm"],
  ["bringen", "bringe bringst bringt bring"],
  ["laufen", "laufe laufst lauft lauf"],
  ["bereiten", "bereite bereitest bereitet"],
  ["stehen", "stehe stehst steht steh"],
  ["klicken", "klicke klickst klickt klick"],
  ["zeigen", "zeige zeigst zeigt zeig"],
  ["holen", "hole holst holt hol"],
  ["tauschen", "tausche tauschst tauscht tausch"],
  ["geben", "gebt"],
  ["sprechen", "spreche sprichst spricht sprich sprech"],
  ["passen", "passe passt pass"],
  ["suchen", "suche suchst sucht such"],
  ["probieren", "probiere probierst probiert probier"],
  ["fotografieren", "fotografiere fotografierst fotografiert fotografier"],
] as const) {
  for (const form of formen.split(" ")) VERB_FORMEN[form] = grundform
}

const VERB_TEILE = "an|ab|auf|aus|ein|hoch|herunter|runter|zuruck|frei|weiter|mit|weg|fest|hinzu|vor"
/** „melde ich mich ab“: Verbform, dann der Rest des Satzteils, am Ende die Vorsilbe */
const TRENNBAR = new RegExp(`\\b(${Object.keys(VERB_FORMEN).join("|")})\\b([^.?!,;]*?)\\s(${VERB_TEILE})(?=\\s*(?:[.?!,;]|$|\\bund\\b|\\boder\\b|\\bdanke\\b|\\bbitte\\b))`, "g")

/** Trennbare Verben wieder zusammensetzen: „wie melde ich mich ab?“ → „wie abmelden ich mich?“ */
export function verbenZusammensetzen(text: string) {
  return text.replace(TRENNBAR, (_, form: string, mitte: string, teil: string) => ` ${teil}${VERB_FORMEN[form]}${mitte} `)
}

// ---------------------------------------------------------------------------
// Normalisieren
// ---------------------------------------------------------------------------

const GEDEHNT = /([a-z])\1{2,}/g

/** Erster Schritt: Sonderzeichen, Kleinbuchstaben, Umlaute. Noch ohne Wendungen und Wörterliste. */
function grundform(roh: string) {
  let t = ` ${roh} `
  for (const [muster, ersatz] of ZEICHEN) t = t.replace(muster, ersatz)
  t = t.toLowerCase()
  t = zeichenFalten(t)
  // Apostroph fällt weg („gibt's“ → „gibts“), ein Bindestrich trennt („Tutor-Profil“ → „tutor profil“)
  return t.replace(/['’`´]/g, "").replace(/([a-z])-(?=[a-z])/g, "$1 ")
}

/** Die Wörter eines Satzes, wie sie jemand schreibt (nur der erste Schritt von `normalisiere`) */
export function rohWoerter(roh: string) {
  return paareFalten(grundform(roh).replace(GEDEHNT, "$1")).match(/[a-z]+/g) ?? []
}

/** Wörter, die in den Wendungen und bei den trennbaren Verben vorkommen: Sie dürfen nicht „korrigiert“ werden */
export function wendungsWoerter() {
  const aus = new Set<string>([...Object.keys(VERB_FORMEN), ...VERB_TEILE.split("|")])
  for (const [muster] of WENDUNGEN) for (const w of muster.source.match(/[a-z]{4,}/g) ?? []) aus.add(w)
  return aus
}

/** Formen trennbarer Verben („melde“, „lade“) und ihre Vorsilben („hoch“, „zuruck“) */
export function verbWoerter() {
  return [...Object.keys(VERB_FORMEN), ...VERB_TEILE.split("|")]
}

/**
 * Text so umformen, dass dieselbe Frage immer gleich aussieht. Ergibt einen Satz aus Kleinbuchstaben, Ziffern und Leerzeichen.
 * `wortKorrektur` bekommt jedes Wort, bevor Wendungen und Wörterliste greifen, und gibt das richtige Wort zurück
 * (oder null, wenn es das Wort nicht kennt und nichts Ähnliches findet): So wird aus „gutrn morgen“ erst
 * „guten morgen“ und dann „hallo“.
 */
export function normalisiere(roh: string, wortKorrektur?: (wort: string) => string | null) {
  let t = grundform(roh)
  // Gedehnte Wörter („hiiiilfe“, „neeein“) auf einen Buchstaben kürzen; echte Doppelbuchstaben bleiben
  if (!wortKorrektur) t = paareFalten(t.replace(GEDEHNT, "$1"))
  else {
    t = t.replace(/(?<![a-z0-9])[a-z]+(?![a-z0-9])/g, (wort) => {
      // Drei gleiche Buchstaben sind entweder gedehnt („hiiilfe“) oder einer zu viel („loggge“): beides versuchen
      const lesarten = /([a-z])\1{2,}/.test(wort) ? [wort.replace(GEDEHNT, "$1"), wort.replace(GEDEHNT, "$1$1")] : [wort]
      // Zuerst zählt eine Lesart, die schon ein Wort ist („logge“), dann die erste, die sich ausbessern lässt
      for (const w of lesarten) if (wortKorrektur(paareFalten(w)) === paareFalten(w)) return paareFalten(w)
      for (const w of lesarten) {
        const gefaltet = paareFalten(w)
        const a = wortKorrektur(gefaltet)
        if (a !== null) return a
        // „ae“, „oe“, „ue“ sind meist Umlaute („naechste“). Ergibt das kein Wort, ist es eher ein Tippfehler:
        // „daei“ ist „datei“ und „pasue“ ist „pause“
        const b = gefaltet === w ? null : wortKorrektur(w)
        if (b !== null) return b
      }
      return paareFalten(lesarten[0])
    })
    t = paareFalten(t)
  }
  for (const [muster, ersatz] of WENDUNGEN) t = t.replace(muster, ersatz)
  t = verbenZusammensetzen(t)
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
    "ist bin bist sind seid war waren sein habe hast hat haben hatte wurde kann kannst koennen muss musst " +
    "soll sollte will willst mag moechte wuerde tut tue mache machen macht " +
    "in an auf aus bei mit nach von vor zu zum zur ueber unter fuer um durch gegen ohne bis seit " +
    "wie was wo wer wen wem wessen wann warum welche welcher welches wieso wofuer wohin woher " +
    "bitte danke mal halt eben gerade jetzt hier dort sehr ganz gar etwas viel mehr wenig " +
    "man als wenn dass ob weil damit sodass also eigentlich vielleicht " +
    // dieselben Wörter mit gefalteten Umlauten (so kommen sie aus `normalisiere`) und weitere Formen
    "konnen konnte konnten konnt uber mussen musste durfen darf darfst durfte sollen solltest sollten wollen wollte " +
    "mochte mochten wurden ware hatte hatten gibt gibts es irgendwer jemand jemanden jemandem " +
    "diese dieser dieses diesem diesen euer eure euren ihre ihren ihrem unser unsere unseren " +
    "gern gerne uberhaupt denn immer oft manchmal " +
    "wieviel wielange wieoft wiealt abwann " +
    "mach machst"
  ).split(" ")
)

/** Fragewörter: Sie sind Füllwörter beim Suchen, bestimmen aber die Art der Frage (wo? wann? wie? wie viele? wie lange?) */
export const FRAGEWOERTER = new Set(["wie", "was", "wo", "wer", "wann", "warum", "welche", "welcher", "welches", "wohin", "woher", "wofuer", "ob", "wieviel", "wielange", "wieoft", "wiealt", "abwann"])

/**
 * Einfacher Wortstamm für Deutsch (stark gekürzte Snowball-Regeln): „tutoren“ → „tutor“, „hochgeladen“ → „hochgelad“,
 * „blaetter“ → „blatt“. Kurze Wörter bleiben, wie sie sind.
 */
/** Partizip: „hochgeladen“ → „hochlad“, „abgelehnt“ → „ablehn“, „gespeichert“ → „speicher“ (wie die Grundform) */
const PARTIZIP = /^(an|ab|auf|aus|ein|hoch|zuruck|frei|weiter|mit|weg|fest|vor|nach|zu|um|durch|her|hin|los|runter|herunter|hinzu)?ge([a-z]{3,}?)(et|t|en)$/
/** Wörter und Verben, bei denen das „ge“ zum Wort gehört („gestalten“, „gefallen“, „Gewicht“) */
const KEIN_PARTIZIP = /^ge(stalt|fall|hor|winn|brauch|ling|nies|scheh|wohn|lang|nug|sund|mein|heim|nau|samt|sicht|wicht|richt|schicht|biet|rat|schaft|schenk|dicht|fuhl|dank|spenst|trank)/
/** Wörter auf „-et“, die keine Verbform sind */
const KEIN_VERB = new Set(["internet", "tablet", "ticket", "budget", "alphabet", "paket"])

/** Wortstamm, ohne doppelte Endbuchstaben zu glätten („blatt“ bleibt „blatt“) */
function stammGenau(wort: string) {
  let w = wort
  if (w.length <= 3 || /^\d/.test(w)) return w
  const partizip = w.length >= 6 && !KEIN_PARTIZIP.test(w) ? w.match(PARTIZIP) : null
  if (partizip) return `${partizip[1] ?? ""}${partizip[2]}`
  // „kostet“, „meldet“, „wartet“ wie „kosten“, „melden“, „warten“
  if (w.length >= 6 && w.endsWith("et") && !KEIN_VERB.has(w)) return w.slice(0, -2)
  for (const endung of ["innen", "ungen", "erin", "ern", "ung", "heit", "keit", "lich", "isch", "end", "est", "en", "em", "er", "es", "st", "e", "s", "n", "t"]) {
    if (w.length - endung.length >= 3 && w.endsWith(endung)) {
      w = w.slice(0, -endung.length)
      break
    }
  }
  return w
}

export function stamm(wort: string) {
  // Doppelte Endbuchstaben glätten („blatt“ und „blat“ sind gleich)
  return stammGenau(wort).replace(/(.)\1$/, "$1")
}

/** Inhaltswörter einer normalisierten Frage (ohne Füllwörter) */
export function inhalt(normal: string) {
  return normal.split(" ").filter((w) => w && !FUELLWOERTER.has(w))
}

// ---------------------------------------------------------------------------
// Tippfehler: Damerau-Levenshtein und Kölner Phonetik
// ---------------------------------------------------------------------------

/**
 * Buchstaben, die man leicht verwechselt: Nachbarn auf der deutschen Tastatur (QWERTZ) und ähnliche Laute (d/t, f/v,
 * in der Mundart auch a/o: „Nochhilfe“).
 * Nur solche Vertauschungen sind wahrscheinlich Tippfehler: „hefte“ ist kein vertipptes „heute“ (f und u liegen weit
 * auseinander), „heite“ schon.
 */
const NAH: Record<string, string> = {
  q: "wa",
  w: "qeasv",
  e: "wrsdai",
  r: "etdf",
  t: "rzfgd",
  z: "tughsc",
  u: "zihjo",
  i: "uojkey",
  o: "ipklua",
  p: "olb",
  a: "qwsyeo",
  s: "adweyxz",
  d: "sferxct",
  f: "dgrtcv",
  g: "fhtzvbk",
  h: "gjzubn",
  j: "hkuinm",
  k: "jliomgc",
  l: "kop",
  y: "asxi",
  x: "ycsd",
  c: "xvdfkz",
  v: "cbfgw",
  b: "vnghp",
  n: "bmhj",
  m: "njk",
}

/**
 * Wie viele Schritte (einfügen, löschen, ersetzen, zwei Nachbarn tauschen) zwischen zwei Wörtern liegen. Einen
 * Buchstaben durch einen ganz anderen zu ersetzen (kein Nachbar auf der Tastatur, kein ähnlicher Laut) zählt doppelt.
 * Bricht ab über `grenze`.
 */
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
      const kosten = a[i - 1] === b[j - 1] ? 0 : NAH[a[i - 1]]?.includes(b[j - 1]) ? 1 : 2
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

// ---------------------------------------------------------------------------
// Gewöhnliche deutsche Wörter: kein Tippfehler, auch wenn der Bot sie nicht kennt
// ---------------------------------------------------------------------------

let deutsch: { woerter: Set<string>; staemme: Set<string> } | null = null

function deutschVon() {
  if (!deutsch) {
    const woerter = new Set(DEUTSCH.split(/\s+/).filter(Boolean))
    const staemme = new Set<string>()
    for (const w of woerter) staemme.add(stammGenau(w))
    deutsch = { woerter, staemme }
  }
  return deutsch
}

/** Gibt es das Wort im Deutschen (auch gebeugt: „kaufst“, „gekauft“)? Dann ist es kein Tippfehler. `genau`: nur genau so. */
export function istDeutsch(wort: string, genau = false) {
  const d = deutschVon()
  if (d.woerter.has(wort)) return true
  if (genau) return false
  // Über den Stamm erst ab fünf Buchstaben und nur, wenn etwas abgetrennt wurde („hefte“ → „heft“): Bei kürzeren
  // wäre das zu großzügig („tuto“ ist kein Wort)
  // Verglichen wird der Stamm mit doppeltem Endbuchstaben: „seitte“ ist kein Wort, obwohl „seit“ eines ist
  const st = stammGenau(wort)
  if ((wort.length >= 6 || (wort.length === 5 && st.length === 4)) && d.staemme.has(st)) return true
  return wort.length >= 7 && wort.startsWith("ge") && d.staemme.has(stammGenau(wort.slice(2)))
}

// ---------------------------------------------------------------------------
// Wortschatz des Bots und Korrektur
// ---------------------------------------------------------------------------

export type Wortschatz = {
  /** Alle Wörter, die der Bot kennt (aus Beispielen und Stichwörtern, normalisiert) */
  woerter: Set<string>
  /** Wie oft jedes Wort dort steht: Bei zwei gleich nahen Korrekturen gewinnt das häufigere */
  haeufig: Map<string, number>
  /** Nach Anfangsbuchstaben, damit nicht jedes Mal alle Wörter verglichen werden */
  nachAnfang: Map<string, string[]>
  /** Nach Klang (Kölner Phonetik) */
  nachPhonetik: Map<string, string[]>
  /** Schon gefundene Korrekturen */
  gemerkt: Map<string, string>
}

export function baueWortschatz(haeufig: Map<string, number>): Wortschatz {
  const woerter = new Set(haeufig.keys())
  const nachAnfang = new Map<string, string[]>()
  const nachPhonetik = new Map<string, string[]>()
  for (const w of woerter) {
    if (w.length < 4) continue
    nachAnfang.set(w[0], [...(nachAnfang.get(w[0]) ?? []), w])
    if (w.length >= 5) {
      const p = phonetik(w)
      nachPhonetik.set(p, [...(nachPhonetik.get(p) ?? []), w])
    }
  }
  return { woerter, haeufig, nachAnfang, nachPhonetik, gemerkt: new Map() }
}

/**
 * Ein Wort mit Tippfehler auf das nächste Wort setzen, das der Bot kennt. Gibt das Wort selbst zurück, wenn es
 * richtig ist (der Bot kennt es, oder es ist ein gewöhnliches deutsches Wort) oder nichts nah genug liegt.
 * Verglichen wird mit Wörtern gleichen Anfangs (der erste Buchstabe ist fast immer richtig), sonst nach dem Klang.
 */
export function korrigiere(wort: string, ws: Wortschatz): string {
  if (wort.length < 4 || /\d/.test(wort) || ws.woerter.has(wort)) return wort
  const schon = ws.gemerkt.get(wort)
  if (schon !== undefined) return schon
  let bestes = wort
  if (!istDeutsch(wort)) {
    const grenze = erlaubterAbstand(wort.length)
    let wert = Infinity
    for (const kandidat of ws.nachAnfang.get(wort[0]) ?? []) {
      if (Math.abs(kandidat.length - wort.length) > grenze) continue
      const d = abstand(wort, kandidat, grenze)
      if (d > grenze) continue
      // Näher ist besser. Bei Gleichstand: ein Wort mit Inhalt vor einem Füllwort („daei“ ist „datei“, nicht „dabei“),
      // dann derselbe letzte Buchstabe, dann das häufigere Wort
      const w = d * 100 + (FUELLWOERTER.has(kandidat) ? 20 : 0) - (kandidat.at(-1) === wort.at(-1) ? 10 : 0) - Math.min(9, ws.haeufig.get(kandidat) ?? 0)
      if (w < wert) {
        wert = w
        bestes = kandidat
      }
    }
    if (bestes === wort && wort.length >= 5) {
      // Klingt gleich und sieht ähnlich aus („matematik“, „untaschrifft“): das Wort mit der ähnlichsten Länge
      const gleich = (ws.nachPhonetik.get(phonetik(wort)) ?? []).filter((k) => k[0] === wort[0] && Math.abs(k.length - wort.length) <= 2 && abstand(wort, k, 3) <= 3)
      if (gleich.length) bestes = gleich.sort((a, b) => Math.abs(a.length - wort.length) - Math.abs(b.length - wort.length))[0]
    }
  }
  ws.gemerkt.set(wort, bestes)
  return bestes
}

/**
 * Ein langes zusammengesetztes Wort in zwei Teile zerlegen, die der Bot kennt: „mathenachhilfe“ → „mathe“, „nachhilfe“;
 * „klassenliste“ → „klasse“, „liste“ (mit Fugen-n). Gibt null zurück, wenn es keine solche Zerlegung gibt.
 */
export function zerlege(wort: string, ws: Wortschatz): string[] | null {
  if (wort.length < 8 || /\d/.test(wort)) return null
  const teil = (t: string) => WOERTER[t] || (ws.woerter.has(t) ? t : null)
  for (let i = 4; i <= wort.length - 4; i++) {
    const anfang = wort.slice(0, i)
    const links = teil(anfang) ?? (/(?:en|s|n|e)$/.test(anfang) ? (teil(anfang.replace(/(?:en|s|n|e)$/, "")) ?? (anfang.endsWith("en") ? teil(anfang.slice(0, -1)) : null)) : null)
    if (!links) continue
    const rechts = teil(wort.slice(i))
    if (rechts) return [...links.split(" "), ...rechts.split(" ")]
  }
  return null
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
