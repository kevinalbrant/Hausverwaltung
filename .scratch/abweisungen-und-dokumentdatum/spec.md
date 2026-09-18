# Abweisungen und Dokumentdatum — Nacharbeit aus dem Durchspielen

Status: ready-for-agent

Fortsetzung von `.scratch/vertagte-entscheidungen/spec.md`. Das Kernsystem und die vertagten
Entscheidungen sind gebaut (Tickets 01–23, 288 Tests). Diese Spezifikation räumt auf, was ein
vollständiges Durchspielen der laufenden Anwendung zutage gefördert hat. Die Ticketnummern laufen
weiter bei 24, damit sie in Commit-Nachrichten eindeutig bleiben.

## Problem Statement

Die Anwendung rechnet richtig. Geprüft wurden Rundung auf den Cent, die tagesanteilige Aufteilung
auf den Nutzungszeitraum, die Abrechnungsspitze und der Umgang mit einer Verteilung ohne Gewicht —
nichts davon weicht ab. Was sie an drei Stellen nicht tut: sagen, was sie tut.

**Kein Dokument trägt einen Tag.** Weder Jahresabrechnung noch Wirtschaftsplan noch
Betriebskostenabrechnung nennen, wann sie erstellt wurden. Der Empfänger hält ein undatiertes Blatt
in der Hand; beim Mieter hängt an dieser Frage die Abrechnungsfrist des § 556 Abs. 3 BGB, und der
vermietende Eigentümer kann mit dem Blatt allein nicht zeigen, wann er abgerechnet hat.

**Eine abgewiesene Änderung ist unsichtbar.** In einer abgeschlossenen Wirtschaftsperiode sind die
Umlageschlüssel weiterhin bedienbar. Die Anwendung weist die Änderung richtig ab — die Fassung ist
unveränderlich —, aber die Auswahl springt wortlos zurück, und der Hinweis dazu erscheint am Ende
der Seite, unterhalb dessen, was zu sehen ist. Dasselbe gilt für das Erfassen der Personenzahl und
für die Übernahme eines Personenzahlvorschlags. Der Wirtschaftsplan macht es an derselben Stelle
anders und sagt „nur noch lesbar".

**Der Abschluss schweigt über das, was er festschreibt.** Eine Wirtschaftsperiode, in der ein Posten
mangels Gewicht unverteilt bleibt, ließ sich ohne ein Wort abschließen. Der Schritt ist nur noch
mit begründender Öffnung zurückzunehmen und erzeugt sofort versandfertige Dokumente, in denen jede
Einheit null trägt, während die Gesamtsumme einen Betrag ausweist.

Dazu drei kleinere Löcher gleicher Art. Ein Name darf leer sein: eine Kostenart ohne Bezeichnung
wird angelegt, erscheint namenlos in jeder Aufstellung, und eine zweite aus Leerzeichen daneben.
Eine versehentlich angelegte Einheit ist durch die Anwendung nicht mehr fortzuschaffen — Löschen
gibt es für Kostenart, Buchung, Umbuchung, Vorschuss, Heizkostenbetrag und Vorauszahlung, nicht für
Einheit, Eigentümer, Mietverhältnis und Bankkonto. Und der Heizkostenzeitraum einer Nutzung ohne
Mietverhältnis wird wie ein Nutzungszeitraum geschrieben, obwohl er bewusst keiner ist: „01.01.2025
bis 31.12.2025 · 182 Tage" widerspricht sich für jeden, der die Unterscheidung nicht kennt.

## Solution

Sieben Tickets. Zwei Grundsätze tragen sie, und beide sind schon die des Kernsystems:

**Was das System nicht kann, soll es nicht anbieten.** Die Bedienelemente einer abgeschlossenen
Periode werden gesperrt, statt eine Eingabe entgegenzunehmen und stumm zurückzudrehen. Ein Feld,
das sich bedienen lässt und dann zurückspringt, behauptet eine Möglichkeit, die es nicht gibt.

**Was das System weiß, soll es sagen.** Das Dokument trägt seinen Drucktag. Der Abschluss nennt den
unverteilten Betrag, bevor er ihn festschreibt. Der Heizkostenzeitraum sagt, dass er unterbrochen
ist — die Vermietung weiß es, sie hat die Lücken selbst gezählt.

Die Kontextgrenze aus ADR-0002 bleibt unangetastet. Der Drucktag kommt von außen wie der
Anfragekörper und wird nicht von der Uhr im Fachcode gelesen: nur so bleiben die Schnappschüsse der
Dokumente prüfbar.

## User Stories

1. Als Eigentümer möchte ich auf meiner Jahresabrechnung sehen, wann sie erstellt wurde, damit ich
   sie in meinen Unterlagen einordnen kann.
2. Als Mieter möchte ich auf meiner Betriebskostenabrechnung ein Datum finden, damit ich erkennen
   kann, ob mein Vermieter innerhalb der Abrechnungsfrist abgerechnet hat.
3. Als vermietender Eigentümer möchte ich, dass das Blatt meinen Ort und Tag nennt, damit es aussieht
   wie ein Brief von mir und nicht wie ein Datenbankauszug.
4. Als verwaltende Person möchte ich, dass der Drucktag den Absenderort des jeweiligen Dokuments
   trägt — die Gemeinschaft bei Jahresabrechnung und Wirtschaftsplan, den vermietenden Eigentümer
   bei der Betriebskostenabrechnung —, damit ADR-0010 auch in dieser Zeile gilt.
5. Als verwaltende Person möchte ich den Drucktag ausgeschrieben lesen („Berlin, 18. September
   2026"), damit er sich nicht mit den Tagesangaben in den Tabellen verwechselt.
6. Als verwaltende Person möchte ich, dass ein Nachdruck den heutigen Tag trägt, damit das Blatt
   nicht behauptet, es sei an einem Tag gedruckt worden, an dem es niemand in der Hand hatte.
7. Als verwaltende Person möchte ich weiterhin über die Fassungshistorie erfahren, wann eine Fassung
   abgeschlossen wurde, damit ich den Abrechnungszeitpunkt belegen kann, obwohl das Blatt ihn nicht
   trägt.
8. Als verwaltende Person möchte ich, dass eine Kostenart ohne Bezeichnung abgewiesen wird, damit
   keine namenlose Zeile in Gesamtaufstellung und Einzelabrechnung steht.
9. Als verwaltende Person möchte ich, dass ein Name aus lauter Leerzeichen dasselbe Schicksal
   erleidet, damit nicht zwei Kostenarten entstehen, die auf dem Blatt gleich aussehen.
10. Als verwaltende Person möchte ich, dass führende und folgende Leerzeichen eines Namens
    verschwinden, bevor er gespeichert wird, damit die Eindeutigkeit des Namens hält, was sie
    verspricht.
11. Als verwaltende Person möchte ich, dass Einheit, Eigentümer, Bankkonto, Gemeinschaft und Mieter
    dieselbe Regel erfahren wie die Kostenart, damit ich sie mir nicht je Formular merken muss.
12. Als verwaltende Person möchte ich weiterhin ein Anschreiben, eine Kopf- und eine Fußzeile leer
    lassen können, damit ich nicht Text erfinden muss, den ich nicht brauche.
13. Als verwaltende Person möchte ich einen Eigentümer anlegen können, dessen Anschrift ich noch
    nicht habe, damit ich ihn schon einer Einheit zuordnen kann.
14. Als verwaltende Person möchte ich, dass eine unvollständige Anschrift ohne übriggebliebene
    Trennzeichen angezeigt wird, damit in der Einheitenliste kein einzelnes Komma steht.
15. Als verwaltende Person möchte ich eine versehentlich angelegte Einheit wieder löschen können,
    solange keine Buchung, kein Vorschuss, keine Personenzahl, kein fester Anteil, kein
    Mietverhältnis und kein Heizkostenbetrag auf sie verweist, damit ein Vertipper nicht dauerhaft
    in der Liste steht.
16. Als verwaltende Person möchte ich, dass die Eigentumszuordnungen einer Einheit mit ihr
    verschwinden, damit sie nicht als Verweis gelten und jede Einheit unlöschbar machen.
17. Als verwaltende Person möchte ich einen Eigentümer löschen können, solange ihm keine Einheit
    gehört und kein Vorschuss von ihm erfasst ist, damit eine doppelt angelegte Person wieder
    weggeht.
18. Als verwaltende Person möchte ich ein Mietverhältnis löschen können, solange kein
    Heizkostenbetrag und keine geleistete Vorauszahlung daran hängt, damit ich eine Fehleingabe
    nicht durch Umdatieren verstecken muss.
19. Als verwaltende Person möchte ich ein Bankkonto löschen können, solange keine Buchung, keine
    Umbuchung und kein Vorschuss darauf liegt, damit ein versehentlich angelegtes Konto nicht in
    jeder Vermögensübersicht auftaucht.
20. Als verwaltende Person möchte ich vor jedem dieser Löschvorgänge gefragt werden, damit ich nicht
    mit einem Fehlklick eine Einheit verliere.
21. Als verwaltende Person möchte ich, dass mir ein Löschversuch, auf dessen Gegenstand etwas
    verweist, sagt, dass etwas verweist, damit ich weiß, dass die Anwendung nicht klemmt.
22. Als verwaltende Person möchte ich, dass die Umlageschlüssel einer abgeschlossenen
    Wirtschaftsperiode nicht mehr bedienbar sind, damit ich nicht eine Änderung versuche, die es
    nicht geben kann.
23. Als verwaltende Person möchte ich, dass dasselbe für das Erfassen der Personenzahl und für die
    Übernahme eines Personenzahlvorschlags gilt, damit die Sperre nicht bei der Hälfte der Seite
    aufhört — die Personenzahl ist ein Gewicht und mit dem Abschluss eingefroren wie der
    Umlageschlüssel.
24. Als verwaltende Person möchte ich den Personenzahlvorschlag einer abgeschlossenen Periode
    trotzdem sehen, damit ich erkenne, ob es sich lohnt, die Periode zu öffnen.
25. Als verwaltende Person möchte ich über der gesperrten Karte lesen, dass die Periode
    abgeschlossen ist, damit ich den Grund der Sperre nicht raten muss.
26. Als verwaltende Person möchte ich, dass eine abgewiesene Änderung dort gemeldet wird, wo ich sie
    versucht habe, damit ich die Meldung nicht am Seitenende suche — für den Fall, dass die Periode
    in einem anderen Fenster abgeschlossen wurde, während ich hier arbeitete.
27. Als verwaltende Person möchte ich vor dem Abschluss einer Periode erfahren, welcher Betrag
    unverteilt bleibt, damit ich nicht versehentlich eine Abrechnung festschreibe, in der ein Posten
    auf keiner Einheit landet.
28. Als verwaltende Person möchte ich den Abschluss trotzdem durchführen können, damit ich einen
    bewusst unverteilten Posten nicht gegen die Anwendung durchsetzen muss — die gesetzlichen Regeln
    sind hier Voreinstellungen und keine Invarianten.
29. Als verwaltende Person möchte ich, dass der Abschluss ohne unverteilten Betrag weiterhin
    unmittelbar geschieht, damit die Rückfrage eine Nachricht bleibt und keine Gewohnheit.
30. Als verwaltende Person möchte ich am Heizkostenzeitraum einer Nutzung ohne Mietverhältnis sehen,
    dass er unterbrochen ist, damit ich Spanne und Tageszahl nicht für widersprüchlich halte.
31. Als verwaltende Person möchte ich, dass dieser Zeitraum weiterhin **eine** Nutzung mit **einem**
    Betrag bleibt, damit das Blatt dem entspricht, was der Ablesedienst dem Eigentümer ausweist.
32. Als verwaltende Person möchte ich, dass `0001-01-01` nicht als Tag einer Buchung, einer
    Umbuchung oder eines Vorschusses angenommen wird, damit der Ausdruck für „seit jeher" der
    Eigentumszuordnung nicht nebenbei eine Geldbewegung datiert.

## Implementation Decisions

**Der Drucktag ist ein Parameter, keine Uhrabfrage.** Die vier Dokumentbefehle der beiden
Anwendungsschnittstellen — Gesamtabrechnung, Einzelabrechnung, Wirtschaftsplan,
Betriebskostenabrechnung — nehmen einen zusätzlichen, optionalen Drucktag entgegen. Ohne Angabe gilt
der heutige Tag, gelesen in der Zeitzone des Rechners wie beim Stichtag der Einheitenübersicht. Die
HTTP-Schicht füllt ihn; das ist keine fachliche Entscheidung, sondern dieselbe Sorte Eingabe wie der
Anfragekörper. Der Fachcode der Dokumente liest keine Uhr — sonst wären die Schnappschüsse ab dem
Folgetag rot.

**Der Drucktag gehört nicht zur Fassung.** Er reiht sich in das ein, was die Stammdatenseite bereits
als „beim Druck aktuell gelesen" ankündigt: Kopfzeile, Fußzeile, Anschreiben. Ein Nachdruck trägt
deshalb den Tag des Nachdrucks. Die Auskunft, wann abgerechnet wurde, bleibt bei der
Fassungshistorie, die sie ohnehin führt. Das ist die Gegenposition zu einem eingefrorenen
Abschlussdatum und wird als **ADR-0013** festgehalten.

**Gestalt und Platz des Drucktags.** Ausgeschrieben mit Ort — „Berlin, 18. September 2026" —,
rechtsbündig unter der Fassungsmarke, oberhalb der Empfängeranschrift. Der Ort stammt aus der
Anschrift des Absenders des jeweiligen Dokuments und folgt damit ohne Sonderregel der Unterscheidung
aus ADR-0010. Fehlt der Ort, steht der Tag allein.

**Benennende Felder und freie Felder sind zweierlei.** Die Formprüfung verlangt bei einem Namen
einen nach dem Beschneiden nicht leeren Text; bei Fließtext verlangt sie nichts. Benennend sind:
Bezeichnung der Kostenart, der Einheit, des Bankkontos, Name des Eigentümers, Name der Gemeinschaft,
Name des Mieters. Frei bleiben: Anschreiben, Kopfzeile, Fußzeile und die Bestandteile jeder
Anschrift. Der Name wird beschnitten gespeichert, damit die Eindeutigkeit der Kostenartenbezeichnung
nicht an einem Leerzeichen scheitert. Die Unterscheidung kommt in die Kontextkarte, weil sie beide
Kontexte betrifft und im Code dort wohnt, was keinem von beiden gehört; der Kommentar der
Formprüfung, der heute das Gegenteil behauptet, wird dabei berichtigt.

**Eine unvollständige Anschrift wird lückenlos angezeigt.** Die einzeilige Darstellung in der
Einheitenliste lässt leere Bestandteile samt ihrer Trennzeichen weg, wie der Anschriftenblock des
Dokuments es bereits tut. Keine gemeinsame Funktion für beide: es sind zwei verschiedene
Darstellungen derselben Angabe.

**Löschen folgt der Regel der Kostenart.** Vier neue Befehle — Einheit, Eigentümer, Mietverhältnis,
Bankkonto — löschen, solange nichts verweist. Die Prüfung bleibt bei der Datenbank, deren
Fremdschlüssel jeden Verweis kennen, auch die späterer Migrationen; ein Anstoß wird in einen
Eingabefehler übersetzt, wie bei der Kostenart. Die Oberfläche fragt vorher, wie sie es bei Buchung,
Kostenart und Vorschuss schon tut.

**Die Eigentumszuordnung stirbt mit ihrer Einheit.** Sie wird datiert und nicht als Angabe an der
Einheit geführt, weil sie sich ändert — nicht, weil sie ohne die Einheit bestünde. Jede Einheit
trägt seit ihrem Anlegen mindestens eine; als Verweis gezählt machte sie jede Einheit unlöschbar,
auch die eben erst entstandene. Sie wird deshalb mitgelöscht und gilt nicht als Verweis. Das ist
**ADR-0014**.

**Die abgeschlossene Periode sperrt ihre Bedienelemente.** Auf der Verteilungsseite betrifft das die
Auswahl des Umlageschlüssels, die Übernahme eines Personenzahlvorschlags und das Erfassen der
Personenzahlen; über der Karte steht der Grund. Die Spalte mit dem Vorschlag bleibt sichtbar: sie
sagt, was die Mietverhältnisse für dieses Jahr hergeben, und das stimmt auch nach dem Abschluss —
sie ist der Anlass, aus dem jemand die Periode öffnet. Die Abweisung durch die Anwendung bleibt
unverändert bestehen und wird künftig im Fenster der Eingabe gemeldet statt am Seitenende.

**Der Abschluss bestätigt, wenn etwas unverteilt bleibt.** Verglichen werden die beiden Zahlen, die
die Jahresabrechnung ohnehin führt: die Gesamtsumme der umlagerelevanten Kosten und das, was davon
auf die Einheiten verteilt wurde. Weichen sie ab, nennt die Rückfrage den Unterschied und lässt
abschließen. Stimmen sie überein, geschieht der Abschluss unmittelbar. Keine weitere Prüfliste: die
Abweichung bei den Miteigentumsanteilen und die bei der Personenzahl werden dort angezeigt, wo sie
entstehen, und eine zweite Stelle mit Regeln über die Richtigkeit einer Periode liefe der ersten
davon.

**Die Vermietung sagt, ob ein Heizkostenzeitraum unterbrochen ist.** Sie hat die Lücken gezählt und
ist die einzige Stelle, die es weiß; die Oberfläche druckt die Auskunft nur noch. Die Alternative —
die Oberfläche rechnet aus Spanne und Tageszahl zurück — wäre eine zweite, ungeprüfte Fassung
derselben Rechnung. Der Zusatz an der Spanne nennt die Unterbrechung, ohne die Lücken aufzuzählen:
eine Aufzählung lüde dazu ein, je Lücke einen Betrag zu erwarten, und die Nutzung hat genau einen.

**`0001-01-01` ist reserviert.** Der Tag bedeutet in der Eigentumszuordnung „seit jeher". Als Datum
einer Buchung, einer Umbuchung oder eines Vorschusses wird er abgewiesen — eine Geldbewegung an
diesem Tag hat es nicht gegeben, und ein Betrag, der in keine Wirtschaftsperiode fällt, aber auf dem
Kontostand steht, ist genau die stumme Abweichung, gegen die dieses System gebaut ist.

## Testing Decisions

Ein guter Test spricht über die Anwendungsschnittstelle und über nichts sonst. Er prüft, was die
verwaltende Person erlebt — dass ein Name ohne Buchstaben abgewiesen wird, dass eine Einheit mit
Buchung nicht verschwindet, dass ein Blatt einen Tag trägt —, und nicht, wie es zustande kommt. Die
beiden Nähte bleiben, wie sie sind; es entsteht keine dritte.

**Seam A, die Anwendungsschnittstelle der Gemeinschaft**, trägt: den Drucktag der drei Dokumente der
Gemeinschaft, die Namensprüfung beim Anlegen und beim Ändern aller benennenden Gegenstände, die vier
neuen Löschbefehle samt ihrer Abweisungen, die Abweisung von `0001-01-01` bei Buchung, Umbuchung und
Vorschuss, und die beiden Zahlen, aus denen die Abschlussbestätigung folgt — Gesamtsumme und
verteilter Anteil liegen dort bereits an.

**Seam B, die Anwendungsschnittstelle der Vermietung**, trägt: den Drucktag der
Betriebskostenabrechnung und die Auskunft, ob ein Heizkostenzeitraum unterbrochen ist. Für die
zweite ist der aussagekräftige Fall die Einheit mit einem Mietverhältnis in der Jahresmitte: eine
Nutzung, zwei Lücken, ein Betrag.

**Die Schnappschüsse der fünf Dokumente** bleiben die Naht für alles, was auf dem Blatt steht. Alle
fünf werden erneuert; sie bekommen einen festen Drucktag mitgegeben, damit sie nicht am Folgetag
scheitern. Prior art ist ihre heutige Verwendung: vollständiges HTML gegen eine Datei, mit dem
bereits gesetzten Serialisierer.

**Ohne Naht bleiben** die gesperrten Bedienelemente, die Rückfrage vor dem Abschluss und die
einzeilige Anschrift: sie liegen ganz in der Oberfläche, die keine Tests hat. Dafür eine Naht zu
erfinden, wäre teurer als die drei Stellen wert sind; sie werden von Hand durchgespielt.

## Out of Scope

- **Ein Abrechnungsdatum in der Fassung.** Es wäre der bessere Nachweis der Frist, aber es ist eine
  andere Entscheidung als die hier getroffene; ADR-0013 hält beide Seiten fest.
- **Eine Prüfliste vor dem Abschluss.** Nur der unverteilte Betrag löst eine Rückfrage aus.
- **Adressen als Pflichtangabe.** Eine Anschrift darf fehlen, solange niemand schreibt.
- **Ein Titel je Bereich und eine Adresszeile je Seite.** Die Anwendung läuft auf einem Schreibtisch
  und hat keine Verweise nach innen; Routing nachzurüsten ist ein Umbau, kein Fehler.
- **Die Abweisung einer Buchung über null.** Ein Betrag von null ist eine Nachricht und keine
  Fehleingabe.
- **Plausibilitätsgrenzen für Buchungsdaten** über `0001-01-01` hinaus. Ein Tag weit in der
  Vergangenheit oder Zukunft bleibt erfassbar; wer sich vertippt, sieht es in der Liste.
- **Eine Bereinigung bestehender Fassungen.** Eine Fassung, die vor Ticket 19 abgeschlossen wurde,
  weist das Vermögen ohne Vorschüsse aus. Das ist eingefroren und richtig so; wer die Zahl von heute
  will, öffnet die Periode und schließt sie erneut ab.
- **Mahnwesen, Zahlungsjournal, Belegarchiv.** Unverändert außerhalb dieses Systems.

## Further Notes

Zwei Befunde des Durchspielens sind **keine** Fehler und stehen hier, damit sie nicht ein zweites
Mal gemeldet werden:

Die Fassungsnummer auf der Betriebskostenabrechnung ist gewollt — die Kontextbeschreibung der
Vermietung sagt es ausdrücklich, weil das Blatt die Einheitsbeträge aus genau dieser Fassung trägt.

Der Unterschied zwischen dem Kontostand auf der Buchungsseite und dem Vermögen in der
Jahresabrechnung 2025 ist ein Datenbestand, kein Rechenfehler: die Fassung entstand, bevor der
Vorschuss mit Ticket 19 auf den Kontostand zählte. Der heutige Code rechnet beide Zahlen gleich.

**Ohne Ticket, weil es je zwei bis fünf Zeilen sind**, sollten gleich mitlaufen: die Regel, die der
Knopfspalte einer Tabelle den Zeilenumbruch nimmt, greift auch auf eine Fußzeile mit ganzem Satz und
schiebt die Tabelle aus ihrer Karte — sie wird auf die Spalte mit Knöpfen eingegrenzt; die
Filterreihe über den Buchungen stellt Datums- und Auswahlfelder auf zwei Höhen und lässt sie
überlappen; der Verteilungsseite fehlt die Zeile „davon auf die Einheiten verteilt", die die
Jahresabrechnung führt; und der Serverstart bricht bei belegtem Port mit einem Stapelauszug ab
statt mit einem Satz.

**Nachtrag:** Von den vieren ist nur die Abgleichzeile auf der Verteilungsseite ohne Ticket gebaut
worden; sie ist beim erneuten Durchspielen bestätigt. Die übrigen drei sind liegen geblieben und
haben eine eigene Spec bekommen: `.scratch/anzeigefehler-und-startmeldung/`, Tickets 31–33. Der
Satz oben beschreibt also die Absicht und nicht den Verlauf.

**Zuschnitt der Tickets**, sieben Stück ab Nummer 24: Drucktag auf allen vier Dokumenten · Namen
sind Pflicht, Fließtext nicht · Löschen für Einheit, Eigentümer, Mietverhältnis und Bankkonto · die
abgeschlossene Periode sperrt ihre Bedienelemente · der Abschluss sagt, was er festschreibt · der
Heizkostenzeitraum nennt seine Unterbrechung · `0001-01-01` ist reserviert.
