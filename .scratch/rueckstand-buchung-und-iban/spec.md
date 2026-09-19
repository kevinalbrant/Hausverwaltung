# Rückstandsmeldung, Buchungspflichtfelder und IBAN-Format

Status: ready-for-agent

Drei Befunde einer QA-Sitzung (manuelles Durchklicken der Anwendung im Browser plus Codelesen),
unabhängig voneinander und in einem gemeinsamen Ordner, weil sie aus derselben Sitzung stammen —
nicht, weil sie dieselbe Stelle im Code berühren. Die Grilling-Runde dazu lief nicht mit dem
tatsächlichen Nutzer, sondern über `SendMessage` mit einer koordinierenden Sitzung, die die
Entscheidungen des Nutzers eingeholt hat; alle vier Fragen der einzigen Runde wurden mit der
empfohlenen Antwort bestätigt.

## Problem Statement

**Der Wirtschaftsplan behauptet fälschlich „keine Einheit".** Auf der Wirtschaftsplan-Seite zeigt
die Rückstandstabelle neben einem Eigentümer den Hinweis „Ihm gehört keine Einheit — dieser Zahlung
steht kein Plan gegenüber.", sobald sein geplanter Vorschuss 0 € beträgt und er trotzdem etwas
gezahlt hat. Das soll den echten Fehlerfall treffen — jemand hat gezahlt, besitzt aber gar keine
Einheit —, trifft aber genauso zu, wenn der Wirtschaftsplan der Periode schlicht noch nicht befüllt
wurde: geplante Kosten 0 € für alle Kostenarten heißt für jeden Eigentümer geplanter Vorschuss 0 €,
egal ob er eine Einheit besitzt oder nicht. Beobachtet mit zwei Eigentümern, beide mit Einheit,
Wirtschaftsplan 2025 noch nicht befüllt: beiden wird der Hinweis fälschlich angezeigt.

**Eine Buchung lässt sich ohne Text und mit 0,00 € speichern.** Im Dialog „Neue Buchung" ist das
Textfeld nicht als Pflichtfeld durchgesetzt, und ein Betrag von 0,00 € wird angenommen — negative
Beträge weist die vorhandene Prüfung dagegen korrekt ab, sie lässt nur die Null durch. Eine Buchung
mit leerem Text und 0,00 € ließ sich speichern und erschien kommentarlos in der Liste: eine Zeile,
die nichts über einen Geldfluss sagt und nichts, worüber er entstand.

**Die IBAN im Gemeinschaft-Formular nimmt beliebigen Text an.** Das Feld „IBAN" bei der
Bankverbindung hat keine Formatprüfung. Die Angabe erscheint als Absenderkonto auf jedem erzeugten
Dokument für echte Empfänger — ein offensichtlicher Tippfehler (zu kurz, kein Ländercode, nur
Ziffern) fällt der verwaltenden Person nicht auf, bevor das Dokument gedruckt ist.

## Solution

**Rückstandsmeldung**: Der Hinweis „keine Einheit" wird direkt danach entschieden, ob der
Eigentümer zum Ende der gezeigten Periode überhaupt eine Einheit hat — nicht mehr danach, ob sein
geplanter Vorschuss zufällig 0 Cent beträgt.

**Buchungspflichtfelder**: Der Buchungstext wird ein Pflichtfeld wie der Name eines Stammdatums,
und ein Betrag von exakt 0 wird wie ein negativer oder nicht-ganzzahliger Betrag abgewiesen. Beides
gilt serverseitig (dieselbe Prüfung, die auch beim Ändern einer Buchung läuft) und clientseitig
(der „Speichern"-Knopf bleibt gesperrt, bis beides erfüllt ist — derselbe Mechanismus, der heute
schon Datum und Bankkonto verlangt).

**IBAN-Format**: Eine leichte Formatprüfung (Grundform, keine Mod-97-Prüfsumme) weist eine IBAN ab,
die offensichtlich keine ist. Sie liegt an derselben Stelle wie die übrigen Formprüfungen der
Gemeinschaft-Stammdaten und meldet sich über denselben Weg, über den heute schon jeder andere
Speicherfehler des Formulars erscheint.

## User Stories

1. Als verwaltende Person möchte ich beim Wirtschaftsplan einer noch nicht befüllten Periode keinen
   Hinweis sehen, der behauptet, ein Eigentümer besäße keine Einheit, obwohl er eine besitzt.
2. Als verwaltende Person möchte ich den Hinweis „Ihm gehört keine Einheit" weiterhin sehen, wenn
   tatsächlich Geld von jemandem einging, dem am Ende der Periode keine Einheit gehört — das ist
   ein Fehler in den Stammdaten und soll auffallen.
3. Als verwaltende Person möchte ich diesen Hinweis auch dann weiterhin sehen, wenn ein Eigentümer
   seine Einheit im Lauf des Jahres verkauft hat und danach noch etwas zahlt — der Plan der Periode
   gehört dann dem neuen Eigentümer, nicht ihm.
4. Als verwaltende Person möchte ich im Dialog „Neue Buchung" keinen Text leer lassen können, damit
   jede Buchung sagt, wofür sie steht.
5. Als verwaltende Person möchte ich denselben Zwang beim Ändern einer bestehenden Buchung haben,
   damit ein leerer Text nicht über eine Änderung nachträglich entsteht.
6. Als verwaltende Person möchte ich einen Betrag von 0,00 € nicht speichern können, weil er keinen
   Geldfluss beschreibt.
7. Als verwaltende Person möchte ich diese beiden Regeln schon am „Speichern"-Knopf erkennen —
   gesperrt, solange sie nicht erfüllt sind —, statt erst nach dem Absenden eine Fehlermeldung zu
   sehen.
8. Als verwaltende Person möchte ich weiterhin einen negativen Betrag (einen Abfluss) erfassen
   können — diese Berichtigung schränkt nur die Null ein, nichts sonst.
9. Als verwaltende Person möchte ich bei der Bankverbindung der Gemeinschaft eine offensichtlich
   falsche IBAN (zu kurz, kein Ländercode, nur Ziffern) mit einer Fehlermeldung abgewiesen
   bekommen, statt sie unbemerkt auf einem erzeugten Dokument wiederzufinden.
10. Als verwaltende Person möchte ich eine IBAN mit Leerzeichen eintragen dürfen — so, wie sie auf
    jedem Kontoauszug gedruckt ist —, ohne dass die Formatprüfung das als Fehler wertet.
11. Als Entwickler möchte ich, dass die IBAN-Prüfung eine formal falsch aufgebaute IBAN abweist,
    aber keine Prüfsumme berechnet — eine falsche, aber formal gültige IBAN bleibt unentdeckt, das
    ist eine bewusste Grenze und kein Versehen.

## Implementation Decisions

**Rückstandsmeldung (`src/gemeinschaft/wirtschaftsplan.ts`, Funktion `rueckstaende`)**: Die Funktion
bekommt bereits `jeEinheit: readonly Planvorschuss[]` übergeben — eine Zeile je Einheit, die zum
letzten Tag der gezeigten Periode existiert (derselbe Maßstab wie beim Eigentümerwechsel, siehe
Kontextkarte der Gemeinschaft). Der Typ `Rueckstandszeile` bekommt ein zusätzliches Feld
`hatEinheit: boolean`, gesetzt danach, ob der Eigentümer in `jeEinheit` überhaupt vorkommt
(unabhängig von den Cent-Beträgen darin). Die Oberfläche (`WirtschaftsplanSeite.tsx`) prüft künftig
`!zeile.hatEinheit && zeile.gezahltCent !== 0` statt `zeile.geplantCent === 0 && zeile.gezahltCent
!== 0`. Der Anzeigetext bleibt unverändert. _Verworfen_: den Test weiterhin aus vorhandenen Zahlen
ableiten (z. B. `geplantCent === 0` durch eine andere Kombination ersetzen) — jede aus Beträgen
abgeleitete Bedingung bleibt ein Proxy und kann erneut zufällig zutreffen; ein eigenes Feld benennt
die tatsächliche Aussage.

**Buchungspflichtfelder (`src/gemeinschaft/buchungen.ts`, Funktion `pruefeBuchung`)**: Die
Formprüfung des Buchungstexts wechselt von der Feldart `'text'` (darf leer sein) zu `'name'` (muss
nach dem Beschneiden Zeichen enthalten) — dieselbe Feldart, mit der auch andere Pflichtnamen geprüft
werden, keine neue Feldart für denselben Zweck. Zusätzlich bekommt `pruefeBuchung` einen dedizierten
Zusatzcheck, der `betragCent === 0` mit einem eigenen `Eingabefehler` abweist; kein neuer
allgemeiner Baustein in `pruefeForm`/`Feldart`, weil kein zweiter Aufrufer diese Regel braucht.
Beide Prüfungen laufen sowohl beim Erfassen (`erfassen`) als auch beim Ändern (`aendern`), weil
beide über `pruefeBuchung` gehen.

Clientseitig (`src/ui/BuchungFormular.tsx`) wird die vorhandene Variable `vollstaendig` (heute:
Betrag gesetzt, Datum gesetzt, Bankkonto gewählt) um `text.trim() !== ''` und `betragCent !== 0`
erweitert — derselbe Mechanismus, der den „Speichern"-Knopf schon heute sperrt, keine neue
Validierungsschicht in der Oberfläche.

Ausdrücklich außerhalb dieses Tickets: Die `Umbuchung` hat denselben Text-Mechanismus
(`umbuchungen.ts`, Feldart `'text'`) und denselben `'ganzzahl'`-Betragscheck ohne Nullausschluss.
Das ist dieselbe Lücke, aber kein gemeldeter Befund dieser Sitzung — sie wird hier notiert, aber
nicht mit behoben.

**IBAN-Format (`src/gemeinschaft/stammdaten.ts`, Funktion `pflegen`)**: Ein dedizierter Zusatzcheck
neben dem vorhandenen `pruefeForm`-Aufruf prüft `bankverbindung.iban` gegen ein einfaches
Grundmuster — zwei Buchstaben Ländercode, zwei Ziffern Prüfsumme, gefolgt von 11 bis 30
alphanumerischen Zeichen (Länge insgesamt 15 bis 34), Leerzeichen vor der Prüfung entfernt, damit
eine wie auf dem Kontoauszug gruppierte Eingabe („DE12 3456 7890 1234 5678 90") nicht als Fehler
gilt. Gespeichert wird der Wert unverändert, so wie eingegeben — die Prüfung normalisiert nichts,
sie liest nur probeweise ohne Leerzeichen. Keine Mod-97-Prüfsummenvalidierung: das erkennt jeden
Tippfehler, kostet aber einen eigenen Algorithmus für ein Feld, das nie in eine Rechenoperation
geht und nur auf gedruckten Dokumenten erscheint. Keine neue Feldart in `pruefeForm`, aus demselben
Grund wie beim Betragscheck der Buchung: ein einziger Aufrufer.

**Kein ADR für alle drei.** Gemessen an den drei Bedingungen: Alle drei sind Berichtigungen
bestehender Prüfungen bzw. eine zusätzliche, in einer Minute umkehrbare Formatregel — keine ist das
Ergebnis eines echten Zielkonflikts, und keine wird einen späteren Leser überraschen.

**Kein neuer Glossareintrag.** `hatEinheit` ist ein Feld einer Auskunft, kein Fachbegriff, der an
anderer Stelle vorkäme; die IBAN-Formatprüfung führt keinen neuen Begriff ein, sie schärft nur die
Prüfung eines bereits benannten Felds (**Bankverbindung**, siehe Kontextkarte der Gemeinschaft).

## Testing Decisions

Ein guter Test prüft, was über die Anwendungsschnittstelle bzw. über die exportierte Funktion
sichtbar ist, nicht ihre Innereien — Vorbild sind die vorhandenen Tests von `wirtschaftsplan.ts`
und `buchungen.ts` (falls vorhanden; sonst die Tests, die dieselbe Domäne prüfen).

- **`rueckstaende`**: ein Testfall mit zwei Eigentümern, je einer Einheit, geplante Kosten 0 € für
  alle Kostenarten, mindestens einer davon mit einer erfassten Zahlung — erwartet wird `hatEinheit:
  true` für beide und kein Hinweis. Ein zweiter Fall mit einer Zahlung von einem Eigentümer ohne
  Einheit in der Periode — erwartet wird `hatEinheit: false` und der Hinweis bleibt bestehen. Ein
  dritter Fall mit einem Eigentümer, der die Einheit im Lauf der Periode verkauft hat und vor dem
  Verkauf gezahlt hat — erwartet wird ebenfalls `hatEinheit: false` für die Periode, in der er am
  Ende keine Einheit mehr hat.
- **`pruefeBuchung`/`erfassen`/`aendern`**: ein Testfall mit leerem Text wird abgewiesen, einer mit
  `betragCent: 0` wird abgewiesen, einer mit negativem Betrag bleibt weiterhin angenommen (bestehende
  Gegenprobe, damit die Berichtigung die vorhandene Regel nicht mit verschärft).
- **IBAN-Formatprüfung in `pflegen`**: eine zu kurze Angabe, eine ohne Ländercode und eine nur aus
  Ziffern werden abgewiesen; eine formal gültige IBAN mit und eine ohne Gruppierungs-Leerzeichen
  werden beide angenommen.
- Die Oberflächenänderungen (`vollstaendig` in `BuchungFormular.tsx`) bleiben ohne eigene Naht — die
  Oberfläche hat im Projekt keine Tests, und ein gesperrter Knopf ist keine Aussage über eine
  gerechnete Zahl. Geprüft wird von Hand: Text leer lassen oder Betrag auf 0 setzen sperrt den
  Knopf; beide gesetzt entsperrt ihn wieder.

## Out of Scope

- **Umbuchungen.** Dieselbe Text- und Nullbetrags-Lücke besteht dort, ist aber kein gemeldeter
  Befund dieser Sitzung.
- **IBAN-Prüfsumme (Mod-97).** Bewusst nicht gebaut, siehe Implementation Decisions.
- **Ein Ändern der IBAN-Prüfung rückwirkend auf bereits gespeicherte Bankverbindungen.** Eine
  bestehende, ungültige Angabe bleibt stehen, bis sie erneut gespeichert wird — kein Migrations-
  oder Bereinigungsschritt.
- **Ein Mahnwesen oder eine Verfolgung des Rückstands über die Zeit.** Unverändert: der Rückstand
  ist nichts Gebuchtes und wird nicht verfolgt (ADR-0001).

## Further Notes

Die Grilling-Runde (vier Fragen, eine Runde, alle mit der empfohlenen Antwort bestätigt) lief über
eine koordinierende Sitzung, die die Entscheidungen des tatsächlichen Nutzers eingeholt hat — nicht
im direkten Gespräch mit ihm. Jede Entscheidung steht oben mit ihrer verworfenen Alternative, damit
sie sich nachträglich prüfen lässt.

**Zuschnitt der Tickets**, drei Stück ab Nummer 34, unabhängig voneinander und ohne Blockierung:
die Rückstandsmeldung prüft die richtige Bedingung · der Buchungsdialog erzwingt Text und einen von
Null verschiedenen Betrag · die IBAN der Gemeinschaft bekommt eine Formatprüfung.
