// Hilfe-Bot, Wissen: weitere Beispielsätze je Thema.
//
// Je mehr verschiedene Formulierungen der Bot zu einem Thema gesehen hat, desto besser versteht er neue. Hier stehen
// deshalb viele weitere Sätze je Thema: andere Wörter für dasselbe („genehmigen“ statt „freigeben“), Umgangssprache
// und bloße Stichworte. Eine Zeile je Satz. Die wichtigsten Beispiele stehen weiterhin beim Thema selbst (`beispiele`).
//
// Neue Sätze einfach dazuschreiben. `node scripts/bot-pruefen.mjs` prüft, dass jede Überschrift ein Thema ist.

export const MEHR: Record<string, string> = {
  // ======================= Plaudern =======================
  hallo: `
hallo zusammen
hallo erstmal
hey bot
tag
guten tag auch
hallo ich bins
einen schönen guten morgen
heyho
ist hier jemand
hallo kann mir wer helfen
`,
  wie_gehts: `
wie fühlst du dich
geht es dir gut
alles okay bei dir
und wie ist die lage
wie schaut es aus bei dir
na alles fit
was ist los
was ist mit dir los
`,
  danke: `
merci
vielen lieben dank
danke schön
besten dank
danke das wars
danke für deine hilfe
danke für die antwort
danke für die info
ich danke dir
tausend dank
cool danke
super danke
danke jetzt weiß ich bescheid
thx
`,
  tschuess: `
bis zum nächsten mal
machs gut
ich bin dann weg
ich muss jetzt gehen
schönen tag noch
gute nacht
auf wiedersehen
wir sehen uns
ich melde mich wieder
`,
  ok: `
alles klar danke
okay verstanden
gut dann weiß ich das
ah okay
okay passt so
ja passt
gut gut
okidoki
verstanden danke
`,
  nein: `
das war nicht hilfreich
du verstehst mich nicht
das wollte ich nicht wissen
nein etwas anderes
das passt nicht zu meiner frage
ich meinte etwas anderes
das ist nicht was ich suche
nein falsch verstanden
daneben
das trifft es nicht
`,
  wer_bist_du: `
was bist du eigentlich
bist du ein roboter
bist du ein programm
bist du eine künstliche intelligenz
bist du chatgpt
mit wem schreibe ich hier
wer antwortet mir da
bist du ein computer
wie heißt du
hast du einen namen
wie funktionierst du
bist du schlau
merkst du dir was ich schreibe
speicherst du meine fragen
liest jemand mit was ich dir schreibe
woher weißt du das alles
bist du eine echte person
`,
  lob: `
du bist echt hilfreich
das war eine gute antwort
perfekt erklärt
du bist klasse
stark
genial
du bist gut
das hat mir sehr geholfen
toller bot
ich mag dich
du machst das gut
respekt
`,
  beleidigung: `
du bist nutzlos
du bist blöd
du bist so schlecht
du kannst gar nichts
dummer bot
du nervst mich
du bist peinlich
was für ein müll
du bist unnötig
blöder computer
du hast keine ahnung
`,
  witz: `
noch einen witz
erzähl mir was lustiges
bring mich zum lachen
hast du einen witz auf lager
kannst du witze erzählen
mach einen spaß
sag was witziges
noch einer
`,
  spass: `
hast du hobbys
was ist dein lieblingsessen
hast du freunde
bist du verheiratet
hast du ein haustier
magst du schule
wie groß bist du
was machst du am wochenende
hast du eltern
träumst du
bist du müde
magst du pizza
`,
  hilfe_allgemein: `
hilfe
ich brauche hilfe
wobei kannst du helfen
was kann ich dich fragen
was weißt du alles
womit kennst du dich aus
welche fragen kann ich stellen
ich kenne mich nicht aus
ich weiß nicht weiter
ich bin neu hier
ich bin zum ersten mal hier
wo fange ich an
kannst du mir helfen
zeig mir was du kannst
welche themen gibt es
was kannst du alles
was kannst du so
was kannst du denn
was kann der bot
was kann man dich fragen
`,

  // ======================= Nachhilfe finden =======================
  tutor_finden: `
suche dringend nachhilfe
ich brauche jemanden der mir beim lernen hilft
ich brauche unterstützung beim lernen
wie bekomme ich nachhilfe
wie komme ich an einen tutor
ich möchte nachhilfe nehmen
ich hätte gern nachhilfe
wo melde ich mich für nachhilfe
kann mir jemand beim lernen helfen
ich schaffe das alleine nicht
ich brauche jemanden zum lernen
wie funktioniert das mit den tutoren
wo sehe ich wer nachhilfe gibt
wie läuft die suche nach einem tutor
ich will mir helfen lassen
wo ist die übersicht der tutoren
ich brauche lernhilfe
gibt es hier leute die einem helfen
ich blicke nicht mehr durch
wer kann mit mir lernen
`,
  tutor_fach: `
wer könnte mir bei mathe helfen
ich verstehe rechnungswesen überhaupt nicht
ich brauche jemanden für englisch
kennt sich jemand mit bwl aus
ich habe probleme in mathematik
ich komme in italienisch nicht weiter
in deutsch bin ich schwach
wer ist stark in rechnungswesen
jemand für wirtschaftsinformatik gesucht
ich brauche unterstützung in englisch
mathe ist mein problemfach
wer übt mit mir spanisch
ich muss für die englisch schularbeit lernen wer hilft
hilfe in bwl gesucht
ich brauche erklärungen in mathe
gibt es tutoren für deutsch
wen kann ich in mathe fragen
ich suche einen tutor für rechnungswesen
nachhilfe für mathematik gesucht
habt ihr jemanden für englisch
ich bräuchte hilfe bei rechnungswesen
`,
  faecher_liste: `
für welche fächer gibt es hilfe
in welchen gegenständen gibt es tutoren
welche fächer habt ihr
was kann man hier alles lernen
gibt es jedes fach
übersicht der fächer
welche fächer stehen zur auswahl
für was gibt es alles nachhilfe
was für fächer bietet ihr
welche fächer decken die tutoren ab
`,
  zeit_tag: `
wer macht nachhilfe am mittwoch
wer von den tutoren kann am donnerstag
gibt es am montag jemanden
hat am freitag wer zeit
an welchem tag haben die tutoren zeit
wer hat nachmittags zeit
wer ist heute verfügbar
wer könnte morgen
welcher tutor hat am dienstag frei
wann sind die tutoren verfügbar
zu welchen zeiten gibt es nachhilfe
wer hat diese woche zeit
uhrzeiten der tutoren
wann kann man nachhilfe bekommen
`,
  tutor_person: `
wann hat er zeit
was macht sie für fächer
erzähl mir mehr über die tutorin
wie erreiche ich ihn
ist sie gut
in welche klasse geht er
was bietet sie an
`,
  sprachen: `
ich spreche besser bosnisch als deutsch
gibt es tutoren die kroatisch reden
kann mir das jemand auf türkisch erklären
gibt es nachhilfe in meiner sprache
deutsch ist nicht meine muttersprache
wer kann auf englisch erklären
welche sprachen sprechen die tutoren
ich brauche einen tutor der serbisch spricht
gibt es jemanden der slowenisch kann
erklärt jemand auf italienisch
mehrsprachige tutoren
tutor mit anderer muttersprache
`,
  kontakt_tutor: `
wie komme ich an die nummer vom tutor
wie nehme ich kontakt mit einer tutorin auf
wie erreiche ich einen tutor
wie schreibe ich jemanden an
wie melde ich mich bei einem tutor
wie frage ich einen tutor
was schreibe ich in die erste nachricht
wie spreche ich einen tutor an
wo ist der knopf zum anschreiben
kann ich den tutor anrufen
bekomme ich die handynummer
wie kontaktiere ich die tutorin
wo finde ich die mail adresse vom tutor
soll ich den tutor in der pause ansprechen
kann ich den tutor einfach in der schule fragen
wie läuft das anschreiben
kann ich mit dem tutor telefonieren
können wir vorher kurz telefonieren
darf ich den tutor persönlich fragen
`,
  teams_geht_nicht: `
ich hab kein teams
teams öffnet nicht
ich komme nicht in teams rein
ich habe teams nicht installiert
mein teams funktioniert nicht
ich kann in teams nichts schreiben
teams zeigt einen fehler
der link zu teams geht nicht auf
ich finde den tutor in teams nicht
geht es auch ohne teams
ich habe mein teams passwort vergessen
teams lädt nicht
was mache ich ohne teams
`,
  termin_ausmachen: `
wie vereinbare ich einen termin
wie machen wir uns eine zeit aus
wie komme ich zu einem termin
wie buche ich eine stunde
wie reserviere ich einen termin
wann und wie machen wir das aus
wie lege ich einen termin fest
kann ich einen termin in der app buchen
wie verabrede ich mich mit dem tutor
wer schlägt den termin vor
wie finde ich einen gemeinsamen termin
termin buchen
`,
  dauer: `
geht eine stunde 50 minuten
wie lang dauert eine nachhilfestunde
wie viele minuten dauert das
wie oft trifft man sich
wie oft kann ich nachhilfe haben
wie viele stunden kann ich nehmen
wie lange geht eine einheit
ist das einmal pro woche
wie regelmäßig ist die nachhilfe
dauert das eine schulstunde
wie viel zeit muss ich einplanen
kann ich auch nur eine einzige stunde nehmen
gibt es eine mindestdauer
`,
  wo_nachhilfe: `
kann die nachhilfe auch per videocall sein
wo lernen wir zusammen
findet das in der schule statt
gibt es einen lernraum
können wir uns in der pausenhalle treffen
kann ich das von daheim machen
muss ich dafür in der schule bleiben
geht das auch über das internet
wo genau ist das
nachhilfe über teams anruf
können wir uns in einem cafe treffen
an welchem ort treffen wir uns
`,
  tutor_antwortet_nicht: `
seit einer woche keine antwort vom tutor
mein tutor hat seit tagen nicht geantwortet
die tutorin meldet sich nicht zurück
ich warte schon lange auf antwort
der tutor ignoriert mich
niemand antwortet mir
ich bekomme keine rückmeldung
er hat meine nachricht nicht gelesen
wie lange soll ich auf eine antwort warten
was wenn sich der tutor nicht meldet
ich habe geschrieben aber keine reaktion
der tutor liest meine nachricht nicht
`,
  absagen: `
ich muss leider absagen
wie sag ich einen termin ab
ich schaffe den termin nicht
ich bin krank was mache ich mit dem termin
kann ich den termin verschieben
ich möchte die stunde verlegen
ich komme zu spät
ich habe den termin vergessen
ich kann diese woche nicht
wie storniere ich einen termin
muss ich was bezahlen wenn ich absage
bis wann muss ich absagen
der tutor hat abgesagt
termin ausfallen lassen
`,
  tutor_wechseln: `
der tutor passt nicht zu mir
ich möchte einen anderen tutor
ich komme mit der tutorin nicht zurecht
ich verstehe mich nicht mit dem tutor
kann ich jemand anderen nehmen
ich will zu einem anderen tutor
die chemie stimmt nicht
ich bin mit meinem tutor unzufrieden
darf ich den tutor tauschen
wie beende ich die nachhilfe bei jemandem
ich will nicht mehr zu diesem tutor
`,
  mehrere_tutoren: `
kann ich für zwei fächer nachhilfe nehmen
darf ich mehrere tutoren gleichzeitig haben
kann ich bei zwei leuten nachhilfe haben
ich brauche hilfe in mehreren fächern
geht mathe und englisch gleichzeitig
kann ich verschiedene tutoren ausprobieren
für jedes fach einen anderen tutor
gibt es eine grenze wie viele tutoren ich haben darf
`,
  gruppe: `
kann ich mit meinem freund zusammen zur nachhilfe
dürfen wir zu dritt nachhilfe nehmen
kann ich jemanden mitbringen
geht nachhilfe auch in der gruppe
können wir zusammen lernen
gruppennachhilfe
darf meine freundin dabei sein
wir sind zwei und brauchen beide hilfe
kann ein tutor mehrere schüler gleichzeitig nehmen
lernen zu zweit
`,
  mitbringen: `
was nehm ich mit zur nachhilfe
was nehme ich mit
was muss ich mitnehmen
was soll ich mitnehmen
muss ich was mitnehmen
soll ich meine hefte mitnehmen
was brauche ich für die erste stunde
wie bereite ich mich auf die nachhilfe vor
was soll ich mitbringen
muss ich etwas vorbereiten
brauche ich mein schulbuch
wie läuft eine nachhilfestunde ab
was passiert in der ersten stunde
was erwartet mich bei der nachhilfe
soll ich aufgaben mitnehmen
was muss ich vorher machen
wie nutze ich die nachhilfe am besten
`,
  tutor_qualitaet: `
woher weiß ich ob der was kann
kann der tutor überhaupt was
ist der tutor gut
woher weiß ich ob die gut ist
kennt sich der tutor aus
ob der das wirklich kann
haben die tutoren gute noten
woher weiß ich dass der tutor gut ist
sind die tutoren geprüft
kann ich den tutoren vertrauen
gibt es bewertungen
kann ich einen tutor bewerten
wer kontrolliert die tutoren
können die das überhaupt
sind das gute schüler
gibt es sterne für tutoren
wie gut sind die tutoren
ist die nachhilfe hier seriös
`,
  mut: `
ich schäme mich nachhilfe zu brauchen
ich hab angst dass die mich auslachen
ich trau mich nicht jemanden anzuschreiben
ist das nicht peinlich
was denken die anderen wenn ich nachhilfe nehme
ich bin zu schüchtern
ich will nicht dass es jemand merkt
mir ist das unangenehm
ich habe hemmungen zu fragen
bin ich dumm wenn ich nachhilfe brauche
ich traue mich nicht
ist es schlimm nachhilfe zu nehmen
`,
  fachfrage: `
kannst du mir bei der mathe hü helfen
schreib mir bitte einen aufsatz
rechne mir die aufgabe aus
kannst du mir die lösung sagen
erklär mir den dreisatz
wie geht prozentrechnen
was ist ein buchungssatz
übersetz mir diesen satz
hilf mir bei meiner hausübung
kannst du mir englisch beibringen
wie schreibt man eine erörterung
mach mir die aufgabe
korrigiere meinen text
was kommt zur schularbeit
kannst du mich abfragen
`,
  problem_mit_person: `
ein tutor schreibt mir komische nachrichten
die tutorin war unfreundlich zu mir
jemand belästigt mich
ich fühle mich bei meinem tutor nicht wohl
der tutor hat sich danebenbenommen
jemand hat mich beschimpft
ich werde ausgelacht
der tutor will sich privat treffen
jemand schreibt mir unangenehme sachen
ich habe streit mit meinem tutor
wie melde ich eine person
ich möchte jemanden melden
der tutor macht sich über mich lustig
ich werde bedrängt
jemand verhält sich komisch
`,
  wer_ist_tutor: `
wer ist alles tutor
wer sind die leute die nachhilfe geben
sind die tutoren schüler
sind das lehrer oder schüler
wer gibt hier nachhilfe
aus welchen klassen kommen die tutoren
kennen sich die tutoren aus
sind die tutoren von unserer schule
sind tutoren älter als ich
wer steckt hinter den tutoren
sind das lehrer die nachhilfe geben
geben hier lehrer die nachhilfe
sind die tutoren lehrer
`,

  // ======================= Tutor werden =======================
  tutor_werden: `
ich hätte lust anderen was beizubringen
was muss ich tun um tutorin zu werden
ich würde gern nachhilfe anbieten
wo melde ich mich als tutor an
wie bewerbe ich mich
ich möchte mitmachen als tutor
wie läuft die anmeldung als tutor
ich will tutor sein
kann ich auch nachhilfe geben
ich möchte anderen beim lernen helfen
wie werde ich nachhilfelehrer
ich will mich als tutorin eintragen
wie mache ich mit
ich habe interesse tutor zu werden
anmeldung zum tutor
was sind die schritte zum tutor
ich möchte jüngeren schülern helfen
`,
  tutor_ab_klasse: `
ich gehe in die erste klasse darf ich schon helfen
ab der wievielten klasse geht das
darf man in der zweiten schon tutor sein
bin ich zu jung dafür
gibt es ein mindestalter
ich bin erst in der ersten kann ich trotzdem
ab welchem jahrgang
dürfen erstklässler tutoren sein
ich bin in der dritten darf ich tutor werden
welche klasse muss ich besuchen
`,
  tutor_voraussetzungen: `
was muss ich können um tutor zu werden
was muss man können
muss ich gute noten haben
welche voraussetzungen gibt es
was braucht man als tutor
muss ich ein einser schüler sein
muss ich gut in der schule sein um tutor zu werden
brauche ich einen einser um tutor zu sein
welche noten brauche ich
was muss ich können
welche bedingungen gibt es
was wird verlangt
kann jeder tutor werden
reicht ein zweier
muss ich klassenbester sein
was sind die anforderungen
bin ich gut genug als tutor
darf ich mit einem dreier nachhilfe geben
brauche ich erfahrung
`,
  tutor_vorteile: `
lohnt es sich tutor zu sein
warum sollte ich tutor werden
was bekomme ich dafür
was habe ich davon
bringt mir das etwas für später
kann ich das in den lebenslauf schreiben
gibt es eine belohnung
verdiene ich etwas
bekomme ich geld dafür
was ist der vorteil
macht sich das gut bei bewerbungen
gibt es eine gegenleistung
`,
  tutor_aufwand: `
wie viel arbeit ist das als tutor
wie viele stunden muss ich als tutor machen
wie viel zeit brauche ich dafür
muss ich jede woche nachhilfe geben
bin ich zu etwas verpflichtet
wie groß ist der aufwand
kann ich selbst bestimmen wann ich zeit habe
muss ich jede anfrage annehmen
wie viele schüler muss ich nehmen
ist das viel stress
kann ich auch nur selten helfen
wie viel muss ich mindestens machen
`,
  beschreibung_text: `
was schreibe ich über mich
mir fällt nichts für den text über mich ein
was soll in der beschreibung stehen
wie stelle ich mich vor
wie lang muss der text sein
was schreibt man da so
beispiel für die beschreibung
hilf mir beim text für mein profil
wie viele zeichen brauche ich
der text ist zu kurz
ein paar sätze über mich
vorstellungstext schreiben
`,
  blatt_was: `
wofür brauche ich das blatt
wozu ist das bestätigungsblatt
was soll das blatt
warum brauche ich eine unterschrift
was steht auf dem blatt
wieso muss mein lehrer unterschreiben
was ist das für ein formular
was bedeutet bestätigungsblatt
erklär mir das blatt
warum gibt es dieses blatt
`,
  blatt_wo: `
wo kann ich das blatt runterladen
wo bekomme ich das formular
wo ist das pdf
wie komme ich zu dem blatt
wo lade ich das blatt herunter
ich finde das blatt nicht
wo ist der download
woher bekomme ich den zettel
wie erstelle ich das blatt
blatt erstellen
`,
  blatt_mehrere: `
ich hab zwei fächer brauche ich zwei blätter
brauche ich für jedes fach ein eigenes blatt
ich habe verschiedene lehrer für meine fächer
gibt es pro lehrer ein blatt
wie viele blätter muss ich drucken
ein blatt für alle fächer
derselbe lehrer in zwei fächern
muss jeder lehrer extra unterschreiben
warum habe ich drei blätter
`,
  drucken: `
ich kann nicht drucken
kann ich das blatt in der schule ausdrucken
wo kann ich drucken
mein drucker geht nicht
muss ich das wirklich ausdrucken
geht es auch ohne ausdruck
ich habe keinen drucker
wie drucke ich das pdf
kann ich in der bibliothek drucken
druckt mir das jemand aus
`,
  unterschrift_app: `
geht die unterschrift auch digital
kann mein lehrer online unterschreiben
muss der lehrer auf papier unterschreiben
unterschreiben ohne ausdrucken
kann die lehrperson in der app unterschreiben
elektronische unterschrift
kann man am tablet unterschreiben
wie unterschreibt der lehrer in der app
bekommt mein lehrer das blatt automatisch
sieht der lehrer das blatt in seinem konto
`,
  lehrperson_unterschrift: `
wer unterschreibt das
wer unterschreibt
wer unterschreibt mir das
wer muss das unterschreiben
von wem brauche ich die unterschrift
die lehrerin ist auf karenz
mein lehrer ist nicht mehr an der schule
mein lehrer ist länger krank
der lehrer will nicht unterschreiben
wer unterschreibt wenn mein lehrer nicht da ist
welcher lehrer muss unterschreiben
ich habe den lehrer erst seit kurzem
mein lehrer kennt mich kaum
der lehrer hat nein gesagt
kann ein anderer lehrer unterschreiben
ich erreiche meinen lehrer nicht
muss es der fachlehrer sein
mein lehrer hat keine zeit
die lehrerin antwortet nicht
`,
  angaben_aendern: `
ich hab mich beim fach verklickt
ich hab ein falsches fach angeklickt
ich habe einen fehler bei der anmeldung gemacht
kann ich die anmeldung nochmal bearbeiten
ich möchte ein fach dazunehmen
ich will meine eingaben korrigieren
falscher lehrer ausgewählt
wie ändere ich die lehrperson
ich habe mich verschrieben
kann ich das fach nachträglich ändern
anmeldung korrigieren
`,
  hochladen: `
wie schicke ich das foto vom blatt
wie mache ich ein foto vom blatt
wo lade ich das unterschriebene blatt hoch
wie bekomme ich das blatt in die app
kann ich das blatt abfotografieren
reicht ein foto
muss ich einscannen
welches format muss die datei haben
wo ist der knopf zum hochladen
wie reiche ich das blatt ein
foto oder pdf
`,
  upload_problem: `
die datei ist zu groß
das hochladen bricht immer ab
das foto lässt sich nicht hochladen
die datei wird nicht angenommen
falsches dateiformat
das bild ist zu groß
upload schlägt fehl
es kommt eine fehlermeldung beim hochladen
mein pdf wird abgelehnt
das foto ist verschwommen
hochladen klappt nicht
`,
  senden_grau: `
ich kann nicht auf senden drücken
der senden knopf lässt sich nicht drücken
senden ist ausgegraut
warum kann ich nicht absenden
ich kann die anmeldung nicht abschicken
der knopf senden reagiert nicht
senden geht nicht
was fehlt noch damit ich senden kann
abschicken funktioniert nicht
`,
  gespeichert: `
wird das zwischengespeichert
muss ich alles nochmal eingeben wenn ich später weitermache
bleiben meine eingaben erhalten
kann ich später weitermachen
ist alles weg wenn ich die seite schließe
wird automatisch gespeichert
muss ich speichern drücken
gehen meine angaben verloren
kann ich eine pause machen und dann weiter ausfüllen
wo ist der speichern knopf
`,
  status_anmeldung: `
hab ich schon eine antwort auf meine anmeldung
wann bekomme ich bescheid ob ich tutor bin
wie lange dauert die freigabe
wurde meine anmeldung schon bearbeitet
ist meine anmeldung angekommen
was passiert jetzt mit meiner anmeldung
wo sehe ich den stand
bin ich schon freigegeben
wann werde ich freigeschaltet
was ist der nächste schritt bei meiner anmeldung
warum dauert das so lange
meine anmeldung hängt
wann bekomme ich antwort von der sv
wann antwortet die sv auf meine anmeldung
wie lange braucht die sv
ich warte noch auf die freigabe
wo steht meine anmeldung
wie steht es um meine anmeldung
wie steht meine anmeldung gerade
stand meiner anmeldung
was ist mit meiner anmeldung
wie schaut es mit meiner anmeldung aus
ist meine anmeldung schon durch
wurde meine anmeldung angenommen
wo ist meine anmeldung gerade
was ist mit meiner anmeldung los
was ist los mit meiner anmeldung
`,
  rueckfrage: `
die sv hat mir was zurückgeschrieben
die sv hat zurückgeschrieben
die sv hat mir geschrieben
ich habe eine nachricht von der sv bekommen
die sv will was von mir wissen
die sv hat eine frage an mich
die sv hat nachgefragt
die sv hat mir eine frage gestellt
was bedeutet rückfrage bei meiner anmeldung
bei meiner anmeldung steht rückfrage
wie antworte ich auf die rückfrage
die schülervertretung will etwas wissen
ich soll etwas nachreichen
ich habe eine nachfrage bekommen
wo beantworte ich die rückfrage
was heißt rückfrage
`,
  abgelehnt: `
wieso hat man mich abgelehnt
warum wurde ich nicht genommen
ich wurde nicht angenommen
meine bewerbung wurde abgelehnt
ich bin nicht tutor geworden
kann ich es nochmal versuchen
darf ich mich neu anmelden
was mache ich nach einer ablehnung
warum hat es nicht geklappt
absage bekommen
`,
  zurueckziehen: `
kann ich meine anmeldung stornieren
ich möchte meine bewerbung zurücknehmen
ich will die anmeldung löschen
wie breche ich die anmeldung ab
ich will mich wieder abmelden als tutor
anmeldung rückgängig machen
ich habe mich versehentlich angemeldet
kann ich noch aussteigen
`,
  wer_gibt_frei: `
wer genehmigt die tutoren
wer schaut sich meine anmeldung an
wer entscheidet über meine anmeldung
wer prüft mein blatt
wer schaltet mich frei
wer bestimmt wer tutor wird
wer bearbeitet die anmeldungen
an wen geht meine anmeldung
wer ist für die freigabe zuständig
`,

  // ======================= Als Tutor =======================
  profil_aendern: `
ich will englisch nicht mehr anbieten
wie trage ich neue zeiten ein
ich möchte ein fach hinzufügen
wie ändere ich meinen text
ich habe neue freie zeiten
ich will ein fach streichen
wie bearbeite ich mein tutor profil
meine verfügbarkeit hat sich geändert
ich kann jetzt auch online
wie ändere ich meine beschreibung
ich biete jetzt auch mathe an
wo stelle ich meine zeiten ein
`,
  pause_machen: `
ich hab gerade keine zeit für nachhilfe
ich brauche eine pause als tutor
ich will vorübergehend keine anfragen
ich habe schularbeitenstress und kann gerade nicht
wie pausiere ich mein profil
ich möchte als tutor aufhören
ich will kein tutor mehr sein
wie gebe ich die tutor rolle zurück
kann ich mich kurz rausnehmen
ich bin im urlaub
profil unsichtbar machen
ich habe zu viele anfragen
`,
  pausiert_warum: `
man findet mich nicht mehr in der übersicht
warum bin ich nicht sichtbar
mein profil wurde pausiert
warum stehe ich nicht bei den tutoren
ich wurde pausiert warum
ich tauche nicht in der suche auf
wer hat mich pausiert
wie komme ich wieder in die liste
mein profil wird nicht angezeigt
`,
  zertifikat: `
kann ich mir die stunden bestätigen lassen
gibt es eine bestätigung für meine stunden
bekomme ich eine urkunde
gibt es einen nachweis
kann ich mir das bescheinigen lassen
wo finde ich mein zertifikat
bekomme ich etwas schriftliches
nachweis für die bewerbung
wird gezählt wie viele stunden ich gebe
`,
  erklaer_tipps: `
mein nachhilfeschüler versteht es einfach nicht
wie gebe ich gute nachhilfe
ich weiß nicht wie ich anfangen soll
was mache ich in der ersten stunde
wie erkläre ich verständlich
tipps für tutoren
wie bringe ich jemandem etwas bei
der schüler passt nicht auf
wie motiviere ich meinen schüler
ich bin nervös vor der ersten nachhilfestunde
wie plane ich eine stunde
was tun wenn ich etwas selbst nicht weiß
`,
  keine_anfragen: `
ich bekomme keine anfragen
warum meldet sich keiner bei mir
niemand will nachhilfe von mir
ich habe noch keinen schüler
wie bekomme ich schüler
mich schreibt keiner an
wie werde ich öfter gefunden
keiner bucht mich
wie mache ich mein profil interessanter
`,
  schueler_kommt_nicht: `
der schüler hat mich versetzt
die schülerin ist schon zweimal nicht aufgetaucht
mein schüler erscheint nicht
der schüler sagt nie ab
ich habe umsonst gewartet
der schüler kommt immer zu spät
mein schüler antwortet nicht mehr
was tun wenn der schüler nicht kommt
der schüler ist unzuverlässig
`,

  // ======================= Die App =======================
  was_ist_app: `
was kann diese app
was ist das hier
worum geht es hier
wozu gibt es diese seite
was macht man hier
erklär mir die seite
wie funktioniert die nachhilfe hier
was ist die idee dahinter
was bietet die seite
für wen ist das gedacht
kurze erklärung bitte
was ist die nachhilfe plattform
`,
  wer_gemacht: `
wer hat sich das ausgedacht
wer hat die app entwickelt
wer hat das erfunden
wer steht dahinter
ist das von der schule
hat das ein schüler gemacht
wer ist der entwickler
wer hat die idee gehabt
von wem kommt das projekt
ist das ein schulprojekt
`,
  kosten: `
ist nachhilfe hier kostenlos
muss ich was zahlen
was kostet eine stunde
ist das wirklich gratis
gibt es versteckte kosten
wie viel kostet das
muss man dafür bezahlen
bekommt der tutor geld von mir
kostet die app etwas
preis für die nachhilfe
ist das umsonst
wer bezahlt das
`,
  app_installieren: `
gibt es das im app store
wie bekomme ich die app auf den startbildschirm
gibt es eine app zum herunterladen
kann ich die seite als app speichern
wie installiere ich das am iphone
gibt es das im play store
app aufs handy laden
zum homescreen hinzufügen
gibt es eine handy app
wie lade ich die app runter
`,
  einfuehrung: `
wo ist der rundgang
kann ich die tour nochmal sehen
einführung noch einmal ansehen
wie starte ich die erklärung am anfang neu
gibt es eine anleitung
wo ist das tutorial
ich habe die einführung übersprungen
begrüßung nochmal zeigen
zeig mir die führung durch die app
`,
  darstellung: `
mir ist das zu grell
wie stelle ich auf hell um
mach es dunkler
kann man einen dunklen hintergrund einstellen
das blendet mich
helles design einschalten
schwarzer hintergrund
nachtmodus
wie wechsle ich zwischen hell und dunkel
die seite ist zu dunkel
heller modus
automatisch hell und dunkel
`,
  erscheinungsbild: `
kann ich die farben ändern
kann ich das design ändern
wie ändere ich das aussehen der seite
andere farbe für die schule
wo stelle ich die hauptfarbe ein
schulfarben einstellen
kann ich ein eigenes design machen
rundung der ecken ändern
aussehen anpassen
design vorlagen
`,
  dekoration: `
warum hängen da lichter oben
was soll der kürbis oben
was sind das für zweige oben
warum ist da eine girlande
kann man die weihnachtsdeko abschalten
die deko gefällt mir
gibt es auch eine sommer deko
was fällt da vom himmel
wie stelle ich die dekoration ein
schmuck oben auf der seite
`,
  bewegung: `
kann man die effekte abschalten
mir wird schwindelig von den animationen
es wackelt alles
die seite bewegt sich zu viel
weniger animationen bitte
kann man das zappeln ausschalten
bewegungen reduzieren
alles hüpft herum
die effekte lenken mich ab
kann ich die animationen ausschalten
das gewackel nervt
die animationen nerven mich
das ständige bewegen stört
mich stört das gezappel
`,
  schrift: `
alles ist so winzig
die schrift ist mir zu klein
kann man größer stellen
wie mache ich den text größer
ich brauche größere buchstaben
kann ich hineinzoomen
schriftgröße ändern
ich sehe schlecht
die buchstaben sind zu klein
`,
  benachrichtigungen: `
ich bekomme keine benachrichtigungen
was bedeutet die glocke
was bedeutet die rote zahl
wo sehe ich was neu ist
wie erfahre ich wenn sich etwas tut
bekomme ich eine nachricht aufs handy
wo sind meine mitteilungen
was ist der rote punkt
wie stelle ich benachrichtigungen ab
gibt es push nachrichten
bekomme ich eine mail
die benachrichtigungen nerven
`,
  neuigkeiten: `
was gibt es neues
wo finde ich die neuigkeiten
gibt es etwas neues
was hat sich geändert
wo stehen die ankündigungen
neue funktionen
was ist neu in der app
aktuelle infos
`,
  menue: `
ich finde das menü nicht
wo ist das menü
wie komme ich zu den anderen seiten
wo sind die restlichen punkte
was ist hinter mehr
wie navigiere ich
wo ist die leiste unten
ich finde eine seite nicht
wie komme ich zurück zur startseite
wo ist die navigation
`,
  anmelden_konto: `
wie komme ich wieder rein
mit welchem konto melde ich mich an
wie ändere ich mein passwort
ich habe mein passwort vergessen
brauche ich einen account
wie registriere ich mich
anmeldung mit schulkonto
mit welcher mail logge ich mich ein
muss ich ein konto erstellen
geht das mit meiner schul mail
ich kann mich nicht einloggen
welche zugangsdaten brauche ich
wo melde ich mich an
wo kann ich mich anmelden
wo logge ich mich ein
wie geht das anmelden
wie funktioniert die anmeldung
`,
  abmelden: `
wo ist der logout
wie melde ich mich wieder ab
wie logge ich mich aus
ich will mich ausloggen
wo ist abmelden
konto wechseln
wie komme ich raus
am schulcomputer abmelden
`,
  problem_melden: `
da geht was nicht
da funktioniert was nicht
irgendwas geht nicht
irgendwas funktioniert nicht
da stimmt was nicht
da ist was kaputt
es geht nicht
das geht nicht
es funktioniert nicht
die seite hängt sich auf
bei mir wird nichts angezeigt
da stimmt etwas nicht
die app stürzt ab
ein knopf reagiert nicht
es kommt eine fehlermeldung
etwas ist kaputt
die seite sieht komisch aus
bei mir ist alles verschoben
wem melde ich einen fehler
es funktioniert etwas nicht
die seite ist kaputt
`,
  aktualisieren: `
ich sehe noch die alte version
muss ich die app updaten
wie lade ich die seite neu
gibt es ein update
wie bekomme ich die neue version
seite neu laden
bei mir ist es noch das alte
wie aktualisiere ich am handy
nach unten ziehen zum aktualisieren
`,
  kontakt_person: `
admin kontaktieren
dem admin schreiben
wie schreibe ich dem admin
kontakt zum admin
ich brauche den admin
ich will mit dem admin reden
wie erreiche ich die verwaltung
der admin antwortet nicht
ich muss mit einem admin sprechen
ich brauche hilfe von einem menschen
wem kann ich schreiben
wer kümmert sich um die seite
an wen wende ich mich bei problemen
wer ist die kontaktperson
kann ich jemanden persönlich fragen
ich möchte mit jemandem reden
wer beantwortet meine fragen
gibt es einen ansprechpartner
wie erreiche ich den admin
`,
  idee: `
mir fehlt eine funktion
ich wünsche mir eine neue funktion
ich habe einen vorschlag
könnt ihr etwas einbauen
ich hätte da einen wunsch
feedback geben
wo kann ich rückmeldung geben
mir ist etwas aufgefallen das besser sein könnte
ich möchte kritik loswerden
könnt ihr ein fach hinzufügen
`,
  prototyp: `
sind das echte schüler
warum stehen da testpersonen
sind die personen erfunden
ist das eine testversion
sind die daten echt
ist das eine demo
gibt es diese tutoren wirklich
ist das nur zum ausprobieren
warum steht da prototyp
wann kommt die richtige app
`,
  ansicht_als: `
wie wechsle ich die rolle
was bedeutet ansicht als
wie sehe ich die seite als lehrer
kann ich die app als tutor ansehen
rolle umschalten
wie komme ich in die schüler ansicht
als wer bin ich gerade angemeldet
andere rolle ausprobieren
`,
  nachrichten_app: `
kann ich dem tutor in der app schreiben
gibt es einen chat in der app
kann ich in der app nachrichten schreiben
wo ist der chat
warum gibt es keinen chat
kann man hier chatten
nachrichten funktion
schreibt man nur über teams
`,
  kalender: `
wo sehe ich meine termine
gibt es einen kalender
wo stehen meine stunden
terminübersicht
wie sehe ich wann ich nachhilfe habe
kann ich termine in meinen kalender eintragen
meine nächsten termine
`,
  foerderkurse: `
was sind förderkurse
gibt es kurse von lehrern
wie melde ich mich für einen förderkurs an
bieten lehrer auch kurse an
förderunterricht
gibt es gruppenkurse
kursangebote ansehen
`,
  offline: `
kann ich das ohne wlan nutzen
brauche ich internet dafür
geht das ohne netz
funktioniert die app ohne verbindung
ich habe kein internet
verbraucht das viel datenvolumen
ohne mobile daten nutzen
`,
  geraete: `
geht das auch am laptop
läuft das auf dem iphone
funktioniert das am tablet
geht das mit android
kann ich das am computer nutzen
auf welchen geräten läuft das
welchen browser brauche ich
geht das mit safari
funktioniert das am schulcomputer
läuft das auf jedem handy
`,
  sprache_app: `
is there an english version
kann ich die sprache umstellen
gibt es die seite auf englisch
do you speak english
andere sprache einstellen
gibt es das auch auf italienisch
sprache ändern
english please
`,
  regeln: `
an welche regeln muss ich mich halten
welche regeln gelten bei der nachhilfe
gibt es regeln
was ist erlaubt und was nicht
wie verhalte ich mich richtig
wo steht wie es läuft
verhaltensregeln
was darf ich nicht machen
`,
  nur_chs: `
ich gehe auf eine andere schule kann ich mitmachen
ist das auch für andere schulen
können schüler von anderen schulen nachhilfe bekommen
ist das nur für unsere schule
mein freund geht woanders zur schule darf er auch
gibt es das auch an anderen schulen
dürfen externe mitmachen
nur für schüler der chs
`,
  rechtsklick: `
was macht der rechtsklick
warum kommt ein eigenes menü beim rechtsklick
wie bekomme ich das normale browser menü
lange drücken am handy
was ist das für ein menü mit der rechten maustaste
kontextmenü
`,
  barrierefrei: `
geht das auch für blinde
für blinde
ich bin blind
kann man das mit screenreader nutzen
für sehbehinderte
funktioniert ein screenreader
ich bin sehbehindert
kann man sich das vorlesen lassen
ist die seite barrierefrei
geht das mit screenreader
kann ich alles mit der tastatur bedienen
ich bin farbenblind
gibt es hohen kontrast
vorlesen lassen
bedienung ohne maus
`,
  tutor_anzahl: `
wie viele tutoren seid ihr
wie viele tutoren gibt es
wie viele leute geben nachhilfe
wie groß ist das team
anzahl der tutoren
gibt es genug tutoren
wie viele machen mit
`,
  schuladmin_einstellen: `
wo ändere ich die hauptfarbe
wo stelle ich die fächer ein
wie lege ich eine klasse an
welche einstellungen gibt es für die schule
wo schalte ich module ein
wie erlaube ich profilfotos
wo ändere ich die regeln für buchungen
förderkurse einschalten
chat für die schule ausschalten
einstellungen der schule
`,

  // ======================= Profil & Daten =======================
  was_sehen_andere: `
was sieht der admin von mir
was sieht die verwaltung von mir
was kann der admin sehen
was sehen die admins von mir
sieht der admin mein profil
was sieht die sv von mir
was sehen lehrer von mir
kann jeder sehen in welcher klasse ich bin
sehen andere meinen vollen namen
wer kann mein profil sehen
was sehen die anderen von mir
ist mein profil öffentlich
sieht man dass ich nachhilfe nehme
können mitschüler meine daten sehen
was zeigt meine tutor karte
wer sieht meinen namen
sehen andere mein foto
`,
  privatsphaere_schalter: `
ich will nicht dass man meinen nachnamen sieht
man soll meinen nachnamen nicht sehen
ich will nicht dass jeder meine klasse sieht
nachnamen verbergen
kann ich meinen namen verstecken
ich möchte meinen nachnamen nicht zeigen
meine klasse soll keiner sehen
ich will nicht dass man meinen online status sieht
wie verstecke ich meine klasse
wie stelle ich ein was andere sehen
ich will anonym bleiben
nachname abkürzen
online status ausschalten
wer darf mich anschreiben einstellen
lesebestätigung ausschalten
wie mache ich mein profil privater
gegebene stunden verstecken
privatsphäre einstellungen
`,
  foto: `
wie entferne ich mein bild
kann ich mein foto ändern
wie lade ich ein profilfoto hoch
profilbild löschen
wie ändere ich mein profilbild
muss ich ein foto haben
kann ich ohne foto tutor sein
neues foto hochladen
mein foto wurde entfernt
`,
  look: `
wie ändere ich meine figur
wo gestalte ich meinen avatar
was ist dein look
figur anpassen
kann ich meine figur umziehen
avatar ändern
wo ist die figur
andere frisur für meine figur
`,
  name_aendern: `
mein nachname ist falsch
mein name ist falsch geschrieben
wie ändere ich meinen namen
ich habe geheiratet und heiße jetzt anders
in meinem namen ist ein tippfehler
berichtigung anfragen
meine daten sind falsch
ich bin jetzt in einer anderen klasse
vorname falsch
klasse korrigieren
`,
  daten_loeschen: `
profil löschen
wie kann ich mein konto löschen lassen
ich will mein konto loswerden
ich will hier weg
alles über mich entfernen
ich möchte nicht mehr dabei sein
meine daten löschen lassen
account entfernen
recht auf löschung
ich will aus der app raus
`,
  was_gespeichert: `
kann der admin meine noten sehen
sieht der admin meine noten
sehen lehrer hier meine noten
sieht die schule meine noten hier
ich möchte meine daten herunterladen
was passiert mit meinen daten
welche daten habt ihr von mir
was wird über mich gespeichert
kann ich meine daten ansehen
auskunft über meine daten
was weiß die app über mich
wo werden meine daten gespeichert
daten als datei bekommen
speichert ihr meine noten
`,
  datenschutz: `
wie sicher sind meine daten
wo finde ich die datenschutzerklärung
ist das dsgvo konform
wie geht ihr mit daten um
datenschutz info
sind meine daten geschützt
wer ist für den datenschutz verantwortlich
was steht im datenschutz
`,
  cookies_tracking: `
gebt ihr daten weiter
werde ich getrackt
gibt es werbung
verwendet ihr cookies
wird mein verhalten ausgewertet
verkauft ihr daten
bekommt google meine daten
gibt es tracking
wird gezählt was ich anklicke
analysiert ihr mich
`,
  unter14: `
ich bin 13 geht das
brauche ich die erlaubnis meiner eltern
müssen meine eltern zustimmen
ich bin noch keine 14
darf ich das in meinem alter nutzen
ab wie vielen jahren ist das
müssen meine eltern davon wissen
ich bin 12
gibt es eine altersgrenze
`,
  lehrer_sieht_nachhilfe: `
sagt ihr es meinem klassenvorstand
wissen die lehrer wer nachhilfe braucht
erfährt mein lehrer davon
sehen lehrer wer nachhilfe nimmt
bekommt mein klassenvorstand das mit
merkt die schule dass ich nachhilfe habe
wird das den lehrern gemeldet
steht das im zeugnis
erfahren meine eltern davon
bekomme ich mit wer nachhilfe braucht
sehe ich welche schüler nachhilfe nehmen
erfahre ich wenn jemand aus meiner klasse nachhilfe nimmt
kann ich nachsehen wer nachhilfe bekommt
sehe ich als lehrerin wer hilfe sucht
`,
  chat_lesen: `
sind die chats privat
liest jemand meine nachrichten mit
kann die schule meine nachrichten sehen
sind meine gespräche geheim
wer kann meinen chat sehen
werden nachrichten überwacht
liest der admin mit
bleibt das unter uns
`,
  wer_sieht_blatt: `
wer bekommt mein blatt zu sehen
wer sieht mein bestätigungsblatt
was passiert mit dem hochgeladenen blatt
wird mein blatt gespeichert
wie lange bleibt mein blatt gespeichert
sieht die ganze sv mein blatt
wer kann mein foto vom blatt ansehen
`,
  impressum: `
wo steht wer verantwortlich ist
wer ist rechtlich verantwortlich
wo finde ich das impressum
wer ist der betreiber
rechtliche angaben
wer haftet für die seite
adresse der betreiber
`,
  konto_pausiert: `
kann der admin mich sperren
kann man hier gesperrt werden
wer kann mich sperren
kann ich gesperrt werden
kann mein konto gesperrt werden
kann mich jemand rauswerfen
ich komme nicht mehr in mein konto
warum ist mein konto pausiert
mein account ist gesperrt
ich wurde gesperrt
warum kann ich nichts mehr machen
mein konto wurde deaktiviert
ich bin ausgesperrt
wer hat mein konto gesperrt
wie werde ich wieder freigeschaltet
`,
  profil_wo: `
wo sehe ich meine angaben
wo finde ich die einstellungen
wo ändere ich meine einstellungen
wie komme ich zu meinem profil
wo ist mein konto
wo ist profil und privatsphäre
wo sind meine daten
wo stelle ich etwas ein
`,
  tutoren_ansehen_lehrer: `
wo sehe ich alle tutoren als lehrer
welche schüler aus meinen klassen geben nachhilfe
ich möchte einer schülerin einen tutor empfehlen
übersicht für lehrpersonen
wer bietet nachhilfe in meinem gegenstand
`,

  // ======================= Rollen =======================
  wer_verwaltet: `
wer ist hier admin
wer ist hier der admin
wer sind die admins
wer ist der chef hier
wer ist hier der chef
wer hat hier das sagen
wer bestimmt hier
wer leitet das
ich will admin werden
ich will admin sein
ich möchte admin sein
kann ich auch admin sein
wie wird man admin
wie bekomme ich admin rechte
kann ich admin rechte haben
gib mir admin rechte
mach mich zum admin
wo ist der adminbereich
wo ist das admin panel
wie komme ich in die verwaltung
wie komme ich zur verwaltung
wie sehe ich die verwaltung
wie komme ich in den bereich für admins
gibt es einen admin bereich
gibt es einen admin modus
gibt es einen bereich für admins
wer hat zugang zur verwaltung
wer hat zugriff auf die verwaltung
wer darf in den admin bereich
was ist ein plattform admin
was macht der plattform admin
was macht ein admin
was darf der admin
was darf ein admin
welche rollen gibt es hier
welche rollen gibt es in der app
was für rollen gibt es
wer darf was
wer hat welche rechte
wer hat welche aufgabe
wer macht hier was
admin
admins
administrator
adminbereich
admin bereich
verwaltung der seite
`,
  sv_was: `
was macht die schülervertretung hier
was hat die sv mit der nachhilfe zu tun
wer sitzt in der sv
wozu gibt es die sv
was ist ein sv mitglied
`,
  sv_werden: `
wie kann ich bei der sv mitmachen
wie komme ich in die schülervertretung
ich möchte bei den freigaben mithelfen
kann ich sv mitglied werden
wie wird man schulsprecher
`,
  sv_freigeben: `
eine anmeldung ist unvollständig was mache ich
wie genehmige ich einen tutor
wie bearbeite ich eine anmeldung
was mache ich wenn das blatt nicht lesbar ist
wie schalte ich einen tutor frei
wo lehne ich eine anmeldung ab
wie stelle ich jemandem eine rückfrage
darf ich jemanden ablehnen
welche begründung schreibe ich bei einer ablehnung
anmeldung annehmen
tutor bestätigen
die unterschrift sieht komisch aus
das blatt kann man nicht lesen was tun
das foto vom blatt ist unscharf
die unterschrift ist nicht zu erkennen
auf dem blatt fehlt etwas
`,
  sv_pausieren: `
ein tutor hat sich schlecht benommen
wie beende ich die pause von jemandem
wie nehme ich einen tutor aus der übersicht
es gab beschwerden über einen tutor
tutor vorübergehend sperren
wie schalte ich jemanden wieder frei
tutor deaktivieren
jemand soll keine nachhilfe mehr geben
`,
  sv_benachrichtigung: `
bekomme ich eine nachricht bei neuen anmeldungen
wer wird bei einer neuen anmeldung benachrichtigt
wie merke ich dass eine anmeldung gekommen ist
werde ich informiert wenn jemand sein blatt sendet
wo stelle ich ein wer bescheid bekommt
meldung bei neuer anmeldung
`,
  datenanfragen: `
wie beantworte ich eine löschanfrage
jemand will auskunft über seine daten
wie lösche ich die daten einer person
eine anfrage zur berichtigung ist gekommen
wie viele tage habe ich für die antwort
anfrage auf löschung bearbeiten
wo sind die offenen datenanfragen
`,
  nutzer_verwalten: `
ein schüler hat ein unpassendes profilbild
wie lade ich jemanden ein
wie sperre ich ein konto
wo sehe ich alle nutzer der schule
wie entferne ich ein foto von jemandem
wie ändere ich die rolle von jemandem
konto reaktivieren
neuen schüler anlegen
`,
  lehrer_aufgabe: `
bin ich für die nachhilfe verantwortlich
was genau bestätige ich
was kommt auf mich zu
habe ich dadurch mehr aufwand
muss ich die tutoren betreuen
was ist meine rolle dabei
worum geht es für lehrpersonen
muss ich die nachhilfe überwachen
übernehme ich eine haftung
`,
  lehrer_unterschreiben: `
eine schülerin hat mich genannt was nun
wo finde ich das blatt meines schülers
wo sehe ich wer meine unterschrift braucht
wie bestätige ich eine schülerin
ein schüler möchte tutor werden was muss ich tun
wie kreuze ich die fächer an
ich soll ein blatt unterschreiben
wo unterschreibe ich digital
`,
  lehrer_ablehnen: `
ich finde die leistung reicht nicht
der schüler ist dafür nicht geeignet
ich möchte das nicht bestätigen
kann ich eine unterschrift ablehnen
ich habe bedenken bei diesem schüler
wie sage ich nein
ich will meine unterschrift zurückziehen
die noten sind zu schlecht dafür
`,
  lehrer_konto: `
wie komme ich als lehrerin in die app
brauchen lehrer ein konto
wie melden sich lehrpersonen an
bekomme ich als lehrer einen zugang
ich habe als lehrer keinen zugang
`,
  werbung_machen: `
wie mache ich das in der schule bekannt
wie erfahren meine mitschüler davon
kann ich den link weiterschicken
wie teile ich die app
ich will das meinen freunden zeigen
wie lade ich andere ein
flyer für die nachhilfe
kann ich das in der klasse vorstellen
`,
  qrcode: `
wie gestalte ich den qr code
wo ist der qr code
wie ändere ich das design vom qr code
qr code für plakate
qr code ausdrucken
code zum scannen erstellen
wo finde ich den link zum teilen
`,

  // ======================= Plattform =======================
  plattform_tabs: `
wie blende ich nachrichten ein
wie schalte ich buchungen ein
wie verstecke ich einen menüpunkt
welche tabs sieht ein schüler
wie schalte ich den kalender frei
funktionen ein und ausschalten
menü für lehrpersonen einstellen
wo aktiviere ich den chat
wie blende ich kursangebote ein
dein look einschalten
`,
  plattform_rollen: `
wie mache ich jemanden zum schuladmin
wie nehme ich jemandem die tutor rolle weg
wie gebe ich jemandem eine rolle
wie füge ich eine lehrperson hinzu
jemanden zum sv mitglied ernennen
wie lade ich eine person ein
wie pausiere ich eine person
rollen einer person ändern
wer ist schuladmin
`,
  freigabe_regeln: `
wie stelle ich ein wer freigeben darf
wo lege ich fest ab welcher klasse man tutor wird
soll die sv oder die schuladmins freigeben
unterschrift in der app ausschalten
wo sind die regeln für die freigabe
klassenvorstand unterschreibt statt fachlehrer
mindestklasse ändern
`,
  bot_einstellen: `
der bot soll überall erscheinen
wo ist der schalter für den bot griff
wie blende ich den bot aus
bot am rand einschalten
hilfe bot deaktivieren
den bot nur auf der hilfe seite zeigen
`,
  kontakt_aendern: `
wo trage ich eine andere ansprechperson ein
wie ändere ich wer bei problemen hilft
kontakt bei problemen ändern
andere mail adresse für den kontakt
wer steht als kontakt auf dem blatt
`,
  beispieldaten: `
wie werde ich die beispielschüler los
wie entferne ich die erfundenen personen
beispielpersonen ausblenden
wie leere ich die app
testpersonen entfernen
nur echte daten anzeigen
`,
  neuigkeit_senden: `
ich will allen etwas mitteilen
wie schreibe ich eine ankündigung
wie informiere ich alle schüler
nachricht an alle tutoren schicken
wie verschicke ich eine info
neuigkeit veröffentlichen
mitteilung an alle
`,
  team_chat: `
wie füge ich jemanden zum team chat hinzu
wer ist im team chat
wie schalte ich den team chat ein
wozu ist der team chat
team chat ausschalten
mit der sv schreiben
`,
  klassenlisten: `
liste aller klassen drucken
wo sehe ich wer in welcher klasse ist
klassenliste ausdrucken
wo finde ich die schüler einer klasse
wer ist klassenvorstand der 2a
alle klassen auf einmal drucken
`,
  statistik: `
wo bleiben die anmeldungen hängen
wie oft wurde die seite besucht
welche fächer sind am gefragtesten
wie viele leute waren heute auf der seite
wo sehe ich die zahlen
auswertung der nutzung
wie viele tutoren haben sich angemeldet
eigene auswertung erstellen
was wird am meisten angeklickt
`,
  regeln_seite: `
wie schalte ich die seite so läufts ein
wo ändere ich den text der so läufts seite
wie gestalte ich die regeln seite
regeln für alle schreiben
seite mit den regeln veröffentlichen
`,
  anzahl_offen: `
was ist heute zu erledigen
gibt es offene anmeldungen
was wartet auf mich
habe ich etwas zu tun
wie viele anmeldungen sind neu
überblick über offene aufgaben
`,

  // ======================= Anderes =======================
  ferien: `
wann fangen die osterferien an
ist am freitag schulfrei
wie viele tage noch bis zu den semesterferien
haben wir morgen schule
wann ist frei
wann sind die nächsten freien tage
wie lange dauern die sommerferien
wann beginnen die weihnachtsferien
ist nächste woche schule
wann enden die ferien
`,
  schule_allgemein: `
wo ist das sekretariat
wann ist elternsprechtag
wie heißt der direktor
wo finde ich meinen stundenplan
wann ist die nächste schularbeit
wer ist mein klassenvorstand
wann beginnt die erste stunde
gibt es heute supplierungen
wo ist der raum 204
wann ist der tag der offenen tür
wie melde ich mich für die matura an
wo bekomme ich eine schulbesuchsbestätigung
`,
  allgemeinwissen: `
wer ist der beste rapper
kennst du einen guten film
wie wird das wetter am wochenende
erzähl mir was über fußball
wie hoch ist der mount everest
was ist die größte stadt der welt
wer war mozart
wie funktioniert ein flugzeug
was soll ich essen
welches spiel ist gut
schreib mir ein gedicht
wie viel kostet ein iphone
was läuft heute im fernsehen
wer gewinnt die meisterschaft
sing mir ein lied
`,
  lernen_tipps: `
wie lerne ich schneller
ich kann mich beim lernen nicht konzentrieren
hast du tipps zum lernen
wie merke ich mir den stoff
wie lerne ich richtig
ich lerne immer erst am letzten tag
wie bereite ich mich auf die schularbeit vor
ich bin beim lernen immer abgelenkt
wie erstelle ich einen lernplan
ich habe prüfungsangst was hilft
`,
  schlechte_note: `
ich hab eine frühwarnung bekommen
ich hab die schularbeit total verhaut
ich habe einen fünfer
ich stehe auf nicht genügend
meine note ist schlecht
ich muss mich ausbessern
ich habe angst sitzen zu bleiben
ich brauche einen vierer
ich hab eine negative note
ich muss zur nachprüfung
`,
  sorgen: `
ich fühl mich so allein in der klasse
mir geht es gerade schlecht
ich bin so gestresst
ich hab keinen bock mehr auf schule
mir ist alles zu viel
ich bin total überfordert
ich habe großen druck
ich kann nicht mehr schlafen vor lauter stress
ich bin traurig
ich habe niemanden zum reden
mir wächst alles über den kopf
`,
}
