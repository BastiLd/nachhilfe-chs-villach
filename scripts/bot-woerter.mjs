// Erzeugt src/lib/bot/deutsch.ts: eine Liste gewöhnlicher deutscher Wörter für den Hilfe-Bot.
//
// Wozu? Der Bot korrigiert Tippfehler, indem er ein unbekanntes Wort auf das ähnlichste Wort setzt, das er kennt.
// Ohne diese Liste hält er auch richtige Wörter für Tippfehler: aus „teuer“ wurde „Tour“, aus „Schnee“ wurde „schon“.
// Steht ein Wort in dieser Liste, bleibt es, wie es ist.
//
// Woher? Aus zwei Quellen, beide ohne fremde Wörterbücher:
//   1. alle Texte der App selbst (was auf den Seiten steht, kann jemand auch in eine Frage schreiben),
//   2. die Liste alltäglicher Wörter weiter unten (Schule, Freizeit, Essen, Wetter …), von Hand geschrieben.
//
// Aufrufen nach größeren Textänderungen an der App: `node scripts/bot-woerter.mjs`. Die erzeugte Datei wird mit
// eingecheckt, der Bau der App braucht dieses Skript nicht.

import fs from "node:fs"
import path from "node:path"
import { fileURLToPath } from "node:url"

const WURZEL = path.join(path.dirname(fileURLToPath(import.meta.url)), "..")

/** Dieselbe Faltung wie `umlauteFalten` in src/lib/bot/sprache.ts (ä, ae und a sind dasselbe) */
const falten = (t) =>
  t
    .toLowerCase()
    .replace(/ß/g, "ss")
    .replace(/[äàáâã]/g, "a")
    .replace(/[öòóôõ]/g, "o")
    .replace(/[üùúû]/g, "u")
    .replace(/[éèêë]/g, "e")
    .replace(/[íìîï]/g, "i")
    .replace(/ae/g, "a")
    .replace(/oe/g, "o")
    // „ue“ nach a, e und q ist kein Umlaut („neue“, „dauer“, „quelle“)
    .replace(/(?<![aeq])ue/g, "u")

// ---------------------------------------------------------------------------
// 1. Wörter aus den Texten der App
// ---------------------------------------------------------------------------

const dateien = []
function sammle(ordner) {
  for (const e of fs.readdirSync(ordner, { withFileTypes: true })) {
    const p = path.join(ordner, e.name)
    if (e.isDirectory()) sammle(p)
    else if (/\.(tsx?|md)$/.test(e.name)) dateien.push(p)
  }
}
sammle(path.join(WURZEL, "src"))
sammle(path.join(WURZEL, "unterlagen"))
dateien.push(path.join(WURZEL, "README.md"), path.join(WURZEL, "Checkliste-Start.md"))

const woerter = new Set()
for (const datei of dateien) {
  // Der Bot selbst zählt nicht: Seine Beispielsätze enthalten absichtlich Tippfehler und Mundart
  if (datei.includes(`${path.sep}lib${path.sep}bot${path.sep}`)) continue
  const text = fs.readFileSync(datei, "utf8")
  // Aus Code nur, was Sprache ist: Zeichenketten, Kommentare und Text zwischen Tags
  const stuecke = datei.endsWith(".md") ? [text] : [...text.matchAll(/"([^"\n]{6,})"|'([^'\n]{6,})'|`([^`]{6,})`|\/\/(.*)|\/\*([\s\S]*?)\*\/|>([^<>{}]{4,})</g)].map((m) => m.slice(1).find(Boolean) ?? "")
  for (const stueck of stuecke) {
    const teile = stueck.split(/\s+/).filter(Boolean)
    if (teile.length < 2) continue
    // Klassenlisten und Code erkennt man an Bindestrichen, Doppelpunkten und Klammern mitten im Wort
    const code = teile.filter((w) => /[-:\[\]()=<>{}/_.]\w|^\w+\($|^[a-z]+[A-Z]/.test(w)).length
    if (code / teile.length > 0.25) continue
    for (const w of stueck.match(/[A-Za-zÄÖÜäöüß]{4,}/g) ?? []) {
      if (/[a-zäöüß][A-ZÄÖÜ]/.test(w)) continue
      woerter.add(falten(w))
    }
  }
}
const ausDerApp = woerter.size

// ---------------------------------------------------------------------------
// 2. Alltägliche Wörter (von Hand)
// ---------------------------------------------------------------------------

const ALLTAG = `
sein haben werden können müssen sollen wollen dürfen mögen wissen machen gehen kommen sehen geben nehmen finden stehen
liegen sitzen bleiben bringen denken glauben fragen sagen sprechen reden erzählen erklären zeigen helfen brauchen suchen
kaufen verkaufen kosten zahlen bezahlen essen trinken kochen backen schlafen aufstehen laufen rennen fahren fliegen
schwimmen spielen lernen lehren üben lesen schreiben rechnen zeichnen malen singen tanzen hören schauen gucken warten
treffen besuchen wohnen leben lieben hassen lachen weinen arbeiten öffnen schließen anfangen beginnen aufhören enden
starten stoppen ändern wechseln tauschen verlegen verschieben verlieren gewinnen vergessen erinnern merken verstehen
meinen heißen kennen probieren versuchen schaffen klappen funktionieren passieren dauern fehlen gehören passen holen
legen stellen setzen ziehen drücken tippen klicken wischen scrollen laden speichern löschen senden schicken bekommen
kriegen erhalten antworten rufen anrufen telefonieren chatten posten teilen folgen führen leiten planen organisieren
entscheiden wählen bestellen reservieren buchen stornieren absagen zusagen bestätigen ablehnen erlauben verbieten
empfehlen vorschlagen wünschen hoffen fürchten sorgen kümmern freuen ärgern nerven stören stressen entspannen
beruhigen lügen stimmen zählen messen wiegen bauen reparieren putzen waschen duschen anziehen tragen feiern schenken
reisen wandern klettern trainieren verletzen heilen sterben kämpfen streiten schlagen schreien flüstern rauchen
fotografieren filmen streamen zocken daddeln hängen fallen steigen sinken wachsen schrumpfen kleben schneiden werfen
fangen schießen treten springen hüpfen kriechen schieben heben senken drehen wenden biegen brechen reißen falten
mischen rühren würzen braten grillen schmecken riechen fühlen spüren berühren streicheln küssen umarmen heiraten
trennen verlassen vermissen vertrauen zweifeln bereuen entschuldigen verzeihen danken grüßen winken nicken
begrüßen verabschieden vorstellen einladen mitkommen mitmachen mitnehmen abholen hinbringen zurückkommen weggehen
ankommen abfahren einsteigen aussteigen umsteigen parken tanken bremsen überholen
zeit jahr jahre monat monate woche wochen tag tage stunde stunden minute minuten sekunde morgen abend nacht mittag
vormittag nachmittag wochenende montag dienstag mittwoch donnerstag freitag samstag sonntag jänner januar februar
märz april juni juli august september oktober november dezember frühling sommer herbst winter weihnachten ostern
pfingsten silvester neujahr fasching halloween nikolaus krampus advent geburtstag ferien urlaub feiertag wetter regen
schnee sonne wind gewitter sturm nebel hagel temperatur grad himmel wolke wolken regenbogen
welt land länder stadt städte dorf hauptstadt österreich kärnten villach klagenfurt wien graz salzburg innsbruck linz
deutschland italien slowenien kroatien frankreich spanien england schweiz europa amerika afrika asien berg berge see
meer fluss wald wiese strand insel haus wohnung zimmer küche bad keller garten balkon straße platz weg brücke bahnhof
bushaltestelle bus zug bahn auto fahrrad rad moped roller flugzeug schiff boot geld euro cent preis preise bank
arbeit job beruf firma chef chefin lehre lehrling ausbildung studium studieren uni universität fachhochschule matura
zeugnis note noten prüfung schularbeit test hausübung aufgabe aufgaben referat präsentation projekt stundenplan
supplierplan supplierung vertretung klassenbuch entschuldigung fehlstunden pause buffet mensa kantine spind turnsaal
turnen bibliothek direktion sekretariat schulwart klassenzimmer klassenraum tafel heft buch bücher stift mappe
rucksack schultasche federpennal taschenrechner laptop tablet computer handy telefon internet wlan passwort mail
email nachricht nachrichten foto fotos bild bilder video videos musik lied lieder film filme serie serien kino
spiel spiele game games fortnite minecraft fifa roblox fußball handball basketball volleyball tennis eishockey
schifahren skifahren snowboard sport training verein mannschaft weltmeisterschaft europameisterschaft olympia sieger
tor tore frühstück mittagessen abendessen jause pizza burger kebab spaghetti nudeln pommes schnitzel salat suppe
reis fleisch gemüse obst apfel banane brot semmel kuchen torte schokolade keks eis wasser saft cola kaffee tee
bier wein familie eltern mutter vater mama papa bruder schwester geschwister oma opa tante onkel cousin kind kinder
baby freund freundin freunde freundinnen kollege kollegin mensch menschen leute mann frau bub mädchen junge name
vorname nachname alter geburtsdatum adresse nummer telefonnummer hund katze tier tiere pferd vogel fisch hase maus
körper kopf hand hände fuß füße bein arm auge augen ohr nase mund zahn zähne herz bauch rücken krank gesund arzt
ärztin krankenhaus medikament schmerzen kopfweh bauchweh fieber grippe husten schnupfen erkältung corona liebe hass
angst stress freude spaß glück pech langeweile hunger durst müde wach farbe farben rot blau grün gelb schwarz weiß
orange lila rosa braun grau bunt groß größer klein kleiner kurz lang länger hoch tief breit schmal dick dünn schnell
schneller langsam leicht schwer einfach schwierig alt älter jung jünger neu neue frisch warm kalt heiß kühl nass
trocken laut leise hell dunkel schön hässlich gut besser beste schlecht schlechter schlimm toll super cool lustig
witzig traurig böse nett lieb freundlich gemein dumm klug schlau blöd fad langweilig spannend interessant wichtig
egal richtig falsch wahr möglich unmöglich sicher gefährlich fertig bereit frei besetzt voll leer offen geschlossen
billig billiger teuer teurer günstig gratis reich arm stark schwach fleißig faul ehrlich höflich frech peinlich
nervös ruhig aufgeregt glücklich unglücklich zufrieden sauer wütend eifersüchtig stolz mutig feige schüchtern
liste tabelle zahl zahlen wort wörter satz sätze text texte frage fragen antwort antworten idee ideen grund gründe
problem probleme lösung lösungen beispiel beispiele thema themen fach fächer stoff kapitel punkt punkte teil teile
stück ende anfang mitte rand ecke seite seiten oben unten links rechts vorne hinten innen außen drinnen draußen
browser chrome safari firefox edge google apple samsung huawei xiaomi windows android iphone ipad macbook instagram
tiktok snapchat whatsapp youtube discord twitch netflix spotify chatgpt roboter update download link knopf button
menü einstellung einstellungen speicher akku bildschirm display tastatur kamera mikrofon lautsprecher kopfhörer
drucker scanner datei dateien ordner word excel powerpoint onenote outlook office moodle webuntis untis eduvidual
sokrates classroom zoom skype signal telegram facebook twitter reddit wikipedia amazon paypal
heute gestern vorgestern übermorgen jetzt gleich sofort später früher bald nie niemals immer oft manchmal selten
meistens vielleicht wahrscheinlich sicherlich natürlich leider hoffentlich endlich plötzlich zuerst danach vorher
nachher inzwischen trotzdem deshalb deswegen darum außerdem sonst überhaupt ungefähr genau fast kaum ziemlich
besonders wirklich eigentlich einfach zusammen allein alleine gemeinsam gegenseitig miteinander
schule schulen schüler schülerin schülerinnen klasse klassen lehrer lehrerin unterricht stunde gegenstand
gegenstände mathematik deutsch englisch italienisch spanisch slowenisch französisch latein geschichte geografie
biologie chemie physik musik sport religion ethik informatik rechnungswesen betriebswirtschaft volkswirtschaft
wirtschaft recht politik psychologie philosophie werken kunst vokabel vokabeln grammatik aufsatz diktat gleichung
bruch prozent wurzel formel dreieck kreis fläche umfang winkel funktion ableitung integral vektor matrix
buchung bilanz inventur konto soll kalkulation kostenrechnung
jemand niemand alle alles nichts etwas irgendwas irgendwer irgendwo irgendwann irgendwie jeder jede jedes beide
viele wenige einige mehrere manche andere anderen anderer solche welche dieser diese dieses jener
erste zweite dritte vierte fünfte letzte nächste vorige eins zwei drei vier fünf sechs sieben acht neun zehn elf
zwölf zwanzig dreißig hundert tausend million halb doppelt einmal zweimal dreimal zweit dritt
`

// Unregelmäßige Formen häufiger Verben (die regelmäßigen erkennt der Bot am Wortstamm) und weitere Wörter des Alltags
const ALLTAG_2 = `
blind blinde blinder blinden sehbehindert sehbehinderte sehschwach sehschwäche gehörlos taub schwerhörig rollstuhl
behinderung behindert legasthenie legastheniker farbenblind screenreader vorlesen vorleser lupe kontrast
bist sind seid war warst waren wart gewesen wäre wären hast hatte hattest hatten hattet gehabt hätte hätten wirst wird
wurde wurdest wurden geworden würde würden kann kannst konnte konnten gekonnt könnte könnten muss musst musste mussten
gemusst müsste soll sollst sollte sollten will willst wollte wollten gewollt darf darfst durfte durften dürfte magst
mochte mochten gemocht möchte möchtest möchten weiß weißt wusste wussten gewusst wüsste
geht ging gingen gegangen kommt kam kamen gekommen sieht siehst sah sahen gesehen gibt gibst gab gaben gegeben nimmt
nimmst nahm nahmen genommen findet fand fanden gefunden steht stand standen gestanden liegt lag lagen gelegen sitzt
saß saßen gesessen bleibt blieb blieben geblieben bringt brachte brachten gebracht denkt dachte dachten gedacht
spricht sprichst sprach sprachen gesprochen hilft hilfst half halfen geholfen isst aß aßen gegessen trinkt trank
tranken getrunken schläft schlief schliefen geschlafen läuft lief liefen gelaufen fährt fuhr fuhren gefahren fliegt
flog flogen geflogen schwimmt schwamm geschwommen liest las lasen gelesen schreibt schrieb schrieben geschrieben
singt sang sangen gesungen trifft traf trafen getroffen verliert verlor verloren gewinnt gewann gewonnen vergisst
vergaß vergaßen versteht verstand verstanden heißt hieß hießen geheißen kennt kannte kannten gekannt zieht zog zogen
gezogen ruft rief riefen gerufen fällt fiel fielen gefallen steigt stieg stiegen gestiegen wächst wuchs gewachsen
schneidet schnitt geschnitten wirft warf warfen geworfen trägt trug trugen getragen schlägt schlug geschlagen
schreit schrie geschrien lügt log gelogen streitet stritt gestritten stirbt starb gestorben hält hältst hielt hielten
gehalten lässt ließ ließen gelassen tut tust tat taten getan beginnt begann begonnen bittet bat baten gebeten bietet
bot boten geboten biegt bog gebogen bindet band gebunden bricht brach gebrochen empfiehlt empfahl empfohlen erschrickt
erschrak erschrocken friert fror gefroren gelingt gelang gelungen geschieht geschah geschehen gilt galt gegolten
greift griff gegriffen hängt hing gehangen hebt hob gehoben klingt klang geklungen lädt lud geladen leidet litt
gelitten leiht lieh geliehen misst maß gemessen nennt nannte genannt rät riet geraten reißt riss gerissen reitet ritt
geritten rennt rannte gerannt riecht roch gerochen scheint schien geschienen schiebt schob geschoben schießt schoss
geschossen schließt schloss geschlossen schweigt schwieg geschwiegen sinkt sank gesunken springt sprang gesprungen
sticht stach gestochen stiehlt stahl gestohlen stößt stieß gestoßen streicht strich gestrichen tritt trat getreten
verzeiht verzieh verziehen wäscht wusch gewaschen wiegt wog gewogen zwingt zwang gezwungen
benehmen benimmt benahm benommen bekommt bekam bekamen unternehmen unternimmt unternommen übernehmen übernimmt
übernommen annehmen angenommen aufnehmen aufgenommen mitnehmen mitgenommen abnehmen abgenommen zunehmen zugenommen
teilnehmen teilgenommen vornehmen vorgenommen wahrnehmen wahrgenommen ausgeben ausgegeben aufgeben aufgegeben abgeben
angeben angegeben eingeben eingegeben zugeben zugegeben zurückgeben zurückgegeben weitergeben weitergegeben
ansehen angesehen aussehen ausgesehen zusehen fernsehen nachsehen übersehen aufstehen aufgestanden verstehen bestehen
bestanden entstehen entstanden anstehen ausstehen einsteigen aussteigen umsteigen ansteigen ankommen angekommen
mitkommen mitgekommen zurückkommen vorkommen vorgekommen auskommen bekommen vorbeikommen weiterkommen klarkommen
reinkommen rauskommen hinkommen herkommen anfangen angefangen anrufen angerufen aufhören aufgehört zuhören zugehört
einladen eingeladen ausladen hochladen hochgeladen herunterladen heruntergeladen runterladen runtergeladen
aufschreiben aufgeschrieben abschreiben abgeschrieben anschreiben angeschrieben unterschreiben unterschrieben
beschreiben beschrieben verschreiben verschrieben ausfüllen ausgefüllt einfügen eingefügt hinzufügen hinzugefügt
aufmachen aufgemacht zumachen zugemacht anmachen ausmachen ausgemacht mitmachen mitgemacht nachmachen weitermachen
einschalten eingeschaltet ausschalten ausgeschaltet umschalten abschalten anmelden angemeldet abmelden abgemeldet
ummelden einloggen eingeloggt ausloggen ausgeloggt anklicken angeklickt verklicken verklickt vertippen vertippt
verschreiben verrechnen verrechnet verwechseln verwechselt verlaufen verfahren verschlafen verpassen verpasst
versäumen versäumt verspäten verspätet vergessen verschwinden verschwunden verstecken versteckt verraten verbessern
verbessert verschlechtern verschlechtert vergleichen verglichen verbinden verbunden verdienen verdient verwenden
verwendet benutzen benutzt nutzen genutzt gebrauchen erledigen erledigt erreichen erreicht erfahren erleben erlebt
erkennen erkannt erinnern erinnert erklären erklärt erlauben erlaubt erwarten erwartet erzählen erzählt erstellen
erstellt entfernen entfernt entscheiden entschieden entschuldigen entschuldigt entwickeln entwickelt entdecken
entdeckt enttäuschen enttäuscht empfangen empfinden empfunden gefallen gehören gehört gelten genießen genossen
geschehen gewöhnen gewöhnt behalten bedeuten bedeutet bedanken bedankt beeilen beeilt beenden beendet befinden
begleiten begleitet begrüßen begrüßt behandeln behandelt behaupten beibringen beigebracht bemerken bemerkt bemühen
bemüht beobachten beraten berichten berichtet beruhigen beschäftigen beschäftigt beschweren beschwert besitzen
besorgen besorgt besprechen besprochen bestimmen bestimmt bestrafen betreuen betreut bewegen bewegt beweisen bewiesen
bewerben beworben bewerten bewertet bezahlen bezahlt beziehen bezogen genehmigen genehmigt mitteilen mitgeteilt
austeilen einteilen aufteilen verteilen verteilt zuteilen beurteilen kontrollieren kontrolliert korrigieren
korrigiert kopieren kopiert notieren notiert markieren markiert sortieren sortiert reagieren reagiert passieren
passiert probieren probiert studieren studiert diskutieren informieren informiert interessieren interessiert
konzentrieren konzentriert motivieren motiviert gratulieren präsentieren präsentiert reparieren repariert
funktionieren funktioniert akzeptieren akzeptiert ignorieren ignoriert blockieren blockiert aktivieren aktiviert
deaktivieren deaktiviert installieren installiert aktualisieren aktualisiert registrieren registriert
ausdrucken ausgedruckt drucken gedruckt scannen gescannt einscannen fotografieren fotografiert abfotografieren
heft hefte heften heftes buch bücher büchern mappe mappen ordner block blöcke zettel zetteln blatt blätter papier
papiere stift stifte bleistift kugelschreiber füller füllfeder radiergummi spitzer lineal geodreieck zirkel
taschenrechner rechner schultasche tasche taschen rucksack federschachtel federpennal pennal schere kleber marker
tafel kreide beamer leinwand pult tisch tische sessel stuhl stühle bank bänke kasten spind garderobe gang gänge stiege
stiegenhaus stock stockwerk keller dach hof schulhof pausenhof turnsaal turnhalle festsaal aula kantine buffet mensa
bibliothek bücherei labor werkstatt direktion sekretariat konferenzzimmer lehrerzimmer klassenzimmer klassenraum
raum räume zimmer saal säle eingang ausgang tür türen fenster wand wände boden decke lift aufzug treppe treppen
wc toilette klo parkplatz bushaltestelle haltestelle bahnhof bus zug bahn rad fahrrad roller moped auto
direktor direktorin direktion professor professorin klassenvorstand klassensprecher klassensprecherin schulsprecher
schulsprecherin schulwart sekretärin administrator administratorin elternverein elternsprechtag sprechstunde
sprechtag supplierung supplierstunde freistunde randstunde stundenplan vertretung entfall ausfall verspätung
entschuldigung fehlstunde fehlstunden klassenbuch mitteilungsheft elternheft zeugnis zeugnisse semester halbjahr
schuljahr schulnachricht frühwarnung nachprüfung wiederholungsprüfung aufnahmeprüfung matura reifeprüfung
diplomarbeit diplomprüfung abschlussprüfung prüfung prüfungen test tests schularbeit schularbeiten klausur
mitarbeit hausübung hausübungen hausaufgabe hausaufgaben aufgabe aufgaben übung übungen referat referate
präsentation projekt projekte gruppenarbeit partnerarbeit stoff lernstoff kapitel thema themen beispiel beispiele
lösung lösungen ergebnis ergebnisse fehler note noten sehr befriedigend genügend einser zweier dreier vierer
fünfer fleck negativ positiv bestanden durchgefallen sitzenbleiben wiederholen aufsteigen jahrgang jahrgänge
schulstufe unterstufe oberstufe abteilung zweig schwerpunkt ausbildung praktikum lehre lehrling beruf berufe job
arbeit arbeiten firma büro chef chefin kollege kollegin kunde kunden bewerbung lebenslauf
mutter vater eltern mama papa bruder brüder schwester schwestern geschwister oma opa großmutter großvater großeltern
tante onkel cousin cousine kind kinder baby sohn tochter familie verwandte freund freunde freundin freundinnen
kumpel kollegen nachbar nachbarin mensch menschen leute person personen mann männer frau frauen bub buben junge
jungs mädchen mädels dame herr herren gruppe gruppen team teams verein mannschaft partner partnerin
montag dienstag mittwoch donnerstag freitag samstag sonntag wochenende woche wochen monat monate jahr jahre tag tage
stunden minute minuten sekunde sekunden uhr uhrzeit zeit zeiten datum termin termine kalender früh morgen vormittag
mittag nachmittag abend nacht mitternacht heute gestern vorgestern übermorgen jetzt gleich sofort bald später
früher damals immer manchmal selten oft häufig täglich wöchentlich monatlich jährlich pünktlich spät zeitig
jänner januar februar märz april juni juli august september oktober november dezember frühling frühjahr sommer
herbst winter ferien feiertag feiertage weihnachten ostern pfingsten silvester neujahr fasching geburtstag
semesterferien osterferien sommerferien herbstferien weihnachtsferien
essen trinken frühstück jause mittagessen abendessen hunger durst brot semmel butter käse wurst schinken fleisch
fisch huhn gemüse obst apfel äpfel banane birne orange erdbeere kartoffel nudeln reis pizza burger pommes kebab
salat suppe kuchen torte schokolade keks kekse eis zucker salz pfeffer wasser saft tee kaffee milch kakao cola
flasche glas tasse teller gabel messer löffel küche
haus häuser wohnung zimmer garten balkon bett sofa schrank regal lampe licht teppich bad dusche spiegel
handy handys telefon smartphone tablet laptop computer bildschirm tastatur maus drucker scanner kopierer kamera
kopfhörer lautsprecher ladekabel kabel akku batterie strom steckdose wlan internet netz verbindung empfang browser
programm programme datei dateien dokument dokumente bild bilder foto fotos video videos musik lied lieder film filme
serie serien spiel spiele konsole passwort kennwort benutzername nutzername konto konten profil profile nachricht
nachrichten mitteilung mitteilungen benachrichtigung meldung meldungen fehlermeldung einstellung einstellungen
knopf knöpfe taste tasten schalter regler leiste menü fenster seite seiten startseite link links adresse nummer
nummern telefonnummer handynummer mail mails postfach anhang ordner speicher speicherplatz update version
wetter sonne regen schnee wind sturm gewitter wolke wolken nebel hitze kälte warm kalt heiß kühl nass trocken
berg berge see seen fluss meer strand wald wiese feld baum bäume blume blumen tier tiere hund katze vogel pferd
stadt städte dorf land länder straße straßen platz weg wege brücke kirche geschäft laden markt kino theater
museum schwimmbad sportplatz fußballplatz spielplatz park krankenhaus arzt ärztin apotheke polizei feuerwehr
rettung bank post hotel restaurant café gasthaus lokal disco
fußball handball volleyball basketball tennis schwimmen laufen radfahren schifahren snowboarden eislaufen turnen
tanzen reiten klettern wandern training turnier spiel sieg niederlage tor punkt punkte mannschaft trainer
gut besser beste besten schlecht schlechter schlimm schlimmer groß größer größte klein kleiner kleinste winzig
riesig lang länger kurz kürzer breit schmal hoch höher tief niedrig dick dünn schwer schwerer leicht leichter
einfach einfacher schwierig schwieriger kompliziert simpel schnell schneller langsam langsamer neu neuer alt älter
jung jünger früh spät voll leer offen zu geschlossen frei besetzt belegt fertig bereit richtig falsch wahr echt
unecht genau ungenau klar unklar deutlich undeutlich sicher unsicher möglich unmöglich nötig unnötig wichtig
unwichtig nützlich nutzlos hilfreich sinnvoll sinnlos praktisch unpraktisch bequem unbequem angenehm unangenehm
schön schöner hässlich hübsch toll super cool lässig krass geil mega nett lieb freundlich unfreundlich höflich
unhöflich frech gemein böse fies brav lustig witzig komisch seltsam merkwürdig langweilig spannend interessant
uninteressant aufregend anstrengend entspannt gestresst müde wach munter fit krank gesund verletzt stark schwach
klug schlau gescheit dumm blöd deppert faul fleißig ordentlich schlampig pünktlich unpünktlich zuverlässig
unzuverlässig ehrlich unehrlich mutig feig schüchtern ängstlich nervös ruhig laut leise still hell dunkel grell
bunt farbig schwarz weiß grau rot blau grün gelb orange lila rosa braun türkis golden silbern
glücklich unglücklich froh traurig fröhlich zufrieden unzufrieden wütend zornig sauer genervt enttäuscht
überrascht erstaunt verwirrt verzweifelt hoffnungslos einsam allein alleine verliebt eifersüchtig neidisch stolz
dankbar peinlich schuldig unschuldig besorgt beunruhigt erleichtert begeistert motiviert unmotiviert überfordert
unterfordert gelangweilt neugierig aufgeregt
angst ängste sorge sorgen stress druck ärger streit problem probleme schwierigkeit schwierigkeiten frage fragen
antwort antworten idee ideen wunsch wünsche traum träume ziel ziele plan pläne grund gründe ursache folge folgen
lösung hilfe unterstützung rat ratschlag tipp tipps hinweis hinweise regel regeln gesetz verbot pflicht recht
rechte erlaubnis zustimmung einverständnis unterschrift unterschriften bestätigung bescheinigung nachweis
zertifikat urkunde ausweis formular formulare antrag anmeldung anmeldungen abmeldung bewerbung bewerbungen
freigabe genehmigung ablehnung absage zusage einladung rückfrage rückmeldung beschwerde vorschlag vorschläge
kritik lob meinung erfahrung erfahrungen wissen können fähigkeit kenntnisse stärke stärken schwäche schwächen
leistung leistungen erfolg erfolge misserfolg fortschritt verbesserung lücke lücken nachholbedarf
geld euro cent preis preise kosten gebühr gebühren gratis kostenlos umsonst billig teuer günstig bezahlung lohn
gehalt taschengeld gutschein geschenk geschenke belohnung prämie
ding dinge sache sachen zeug teil teile stück stücke art arten sorte form formen farbe farben größe länge breite
höhe gewicht menge anzahl zahl zahlen ziffer buchstabe buchstaben wort wörter worte satz sätze text texte zeile
zeilen absatz abschnitt überschrift titel name namen vorname nachname familienname spitzname anfang ende mitte
rand ecke ecken seite oben unten links rechts vorne hinten innen außen drinnen draußen hier dort da drüben überall
nirgends irgendwo daheim zuhause heim unterwegs
vielleicht wahrscheinlich sicherlich bestimmt hoffentlich leider zum glück eigentlich überhaupt ungefähr circa
ziemlich besonders wirklich natürlich selbstverständlich trotzdem deshalb deswegen darum daher außerdem sonst
ansonsten nämlich allerdings jedoch sondern obwohl während bevor nachdem sobald solange falls damit dadurch
dafür dagegen dabei danach davor dazu daran darauf daraus darin darüber darunter davon worüber woran worauf
weshalb weswegen wieso warum wozu womit wofür woher wohin wann wie viel wieviele wessen welcher welchem welchen
bitte danke gerne entschuldigung verzeihung tschüss servus hallo grüß gott willkommen glückwunsch gratuliere
login logout account upload download update darkmode screenshot browser homescreen display chat online offline
feedback support server backup reset code scanner link button icon widget popup tab tabs app apps store playstore
appstore homepage website webseite email mail newsletter pdf jpg png foto selfie emoji sticker story post
tool tools feature features bug bugs crash error fail test tester demo beta pin tan qr handy smartphone iphone ipad
android windows mac macbook chrome safari firefox edge google microsoft teams outlook office word excel powerpoint
whatsapp instagram snapchat tiktok youtube discord zoom skype webuntis untis moodle classroom
`

for (const w of `${ALLTAG} ${ALLTAG_2}`.split(/\s+/).filter(Boolean)) woerter.add(falten(w))

// ---------------------------------------------------------------------------
// Schreiben
// ---------------------------------------------------------------------------

const liste = [...woerter].filter((w) => w.length >= 4 && /^[a-z]+$/.test(w)).sort()
const zeilen = []
let zeile = ""
for (const w of liste) {
  if (zeile.length + w.length + 1 > 150) {
    zeilen.push(zeile)
    zeile = ""
  }
  zeile += (zeile ? " " : "") + w
}
if (zeile) zeilen.push(zeile)

const inhalt = `// Hilfe-Bot: gewöhnliche deutsche Wörter (Umlaute gefaltet wie in sprache.ts). Steht ein Wort hier, hält der Bot es
// nicht für einen Tippfehler. ERZEUGT von scripts/bot-woerter.mjs, bitte nicht von Hand ändern.

/** ${liste.length} Wörter, durch Leerzeichen getrennt */
export const DEUTSCH = \`
${zeilen.join("\n")}
\`
`
fs.writeFileSync(path.join(WURZEL, "src", "lib", "bot", "deutsch.ts"), inhalt)
console.log(`${liste.length} Wörter (${ausDerApp} aus den Texten der App), ${Math.round(inhalt.length / 1024)} KB`)
