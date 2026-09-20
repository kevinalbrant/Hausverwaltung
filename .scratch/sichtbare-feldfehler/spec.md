# Sichtbare Feldfehler

Status: ready-for-agent

Entstanden aus einer manuellen QA-Sitzung (Durchklicken der Anwendung im Browser) und einer
anschließenden `/grill-with-docs`-Runde. Die Grundsatzentscheidung dieser Runde — clientseitig zu
verdoppeln statt den geteilten Fehlertyp der Anwendung umzubauen — steht als
`docs/adr/0015-feldfehler-werden-clientseitig-verdoppelt-nicht-durchgereicht.md`.

## Problem Statement

Wird eine Eingabe beim Speichern abgewiesen, erfährt die verwaltende Person das nur als
Fließtext irgendwo am Rand des Formulars — nie am Feld selbst, das den Fehler verursacht hat.
Drei Ausprägungen wurden beim Testen beobachtet:

1. In einem Bearbeitungsfenster (z. B. „Neue Buchung") erscheint die Meldung unterhalb der
   Speichern/Abbrechen-Knöpfe. Bei einem kurzen Fenster ist sie noch sichtbar; bei einem längeren
   reicht der sichtbare Ausschnitt des Fensters nicht aus — nach dem Klick auf „Speichern"
   passiert optisch nichts, ohne manuelles Scrollen im Fenster bleibt die Ablehnung unbemerkt.
2. Auf einer Übersichtsseite (z. B. Buchungen-, Einheiten-, Kostenarten-Liste) erscheint eine
   fehlgeschlagene Aktion nur als gewöhnliche graue Zeile, nicht anders eingefärbt als ein
   Ladehinweis — leicht zu übersehen.
3. Im Gemeinschaft-Formular (dem einzigen Ganzseiten-Formular ohne Bearbeitungsfenster) steht der
   Hinweis ganz am Ende eines langen Formulars mit mehreren großen Textfeldern, ebenfalls
   unfarbig — der ungünstigste der drei Fälle.

In keinem der drei Fälle wird das betroffene Eingabefeld selbst optisch hervorgehoben. Zusätzlich
lassen mehrere Bearbeitungsfenster (Kostenart, Bankkonto, Eigentümer) einen leeren Pflichtnamen
anstandslos anklicken, obwohl der Speicherversuch ohnehin serverseitig scheitert — ein
vermeidbarer Rundweg. Ein Fenster (für Buchungen) verhindert das zwar schon durch einen
deaktivierten Speichern-Knopf, ohne aber zu zeigen, welches Feld dafür verantwortlich ist.

## Solution

Bearbeitungsfenster zeigen eine abgewiesene, das ganze Fenster betreffende Aktion künftig direkt
unter dem Fenstertitel statt unter den Knöpfen — immer ohne Scrollen sichtbar. Meldungen auf
Übersichtsseiten und im Gemeinschaft-Formular bekommen dieselbe auffällige Warnfärbung, die im
Programm für Abweichungen bereits existiert (dieselbe, die z. B. das Umbuchungsformular schon
heute für „Herkunft und Ziel sind dasselbe Bankkonto" verwendet).

Für die drei Regeln, die sich rein aus der Eingabe selbst beurteilen lassen — ein Pflichtname ist
nicht leer, eine IBAN hat die richtige Grundform, ein Buchungsbetrag ist nicht 0,00 € — reagiert
jetzt das betroffene Feld selbst: roter Rahmen, eine kurze Meldung direkt darunter, und der
Speichern-Knopf bleibt gesperrt, bis die Eingabe passt. Das ist dasselbe Verhalten, das die
Anwendung für eine unlesbare Zahl (z. B. eine negative Wohnfläche) bereits zeigt — es wird jetzt
auf Pflichtnamen, die IBAN und den Buchungsbetrag ausgeweitet.

Fehler, die erst ein Blick in die Datenbank erkennen kann (eine abgeschlossene
Wirtschaftsperiode, ein bereits vergebener Kostenart-Name, eine Umbuchung auf dasselbe Konto,
eine Datumsüberschneidung bei Mietverhältnissen) bleiben bewusst eine Meldung fürs ganze Fenster,
keine Feldmarkierung — sie sitzt aber jetzt an der sichtbaren Stelle von oben.

## User Stories

1. Als verwaltende Person möchte ich sofort sehen, dass mein Speicherversuch abgelehnt wurde,
   ohne im Bearbeitungsfenster nach unten scrollen zu müssen.
2. Als verwaltende Person möchte ich, dass eine abgelehnte Aktion auf einer Übersichtsseite
   farblich auffällt, damit ich sie nicht mit einem gewöhnlichen Ladehinweis verwechsle.
3. Als verwaltende Person möchte ich im Gemeinschaft-Formular eine abgelehnte Eingabe farblich
   erkennen, auch wenn sie am Ende eines langen Formulars steht.
4. Als verwaltende Person möchte ich, wenn ich den Namen einer Kostenart leer lasse, das direkt
   am Feld sehen, statt erst nach dem Speichern-Klick eine Meldung am Fensterrand zu finden.
5. Als verwaltende Person möchte ich dieselbe sofortige Rückmeldung, wenn ich die Bezeichnung
   eines Bankkontos leer lasse.
6. Als verwaltende Person möchte ich dieselbe sofortige Rückmeldung, wenn ich den Namen eines
   Eigentümers leer lasse.
7. Als verwaltende Person möchte ich dieselbe sofortige Rückmeldung, wenn ich die Bezeichnung
   einer Einheit leer lasse.
8. Als verwaltende Person möchte ich dieselbe sofortige Rückmeldung, wenn ich den Namen der
   Gemeinschaft leer lasse.
9. Als verwaltende Person möchte ich dieselbe sofortige Rückmeldung, wenn ich den Namen eines
   Mieters leer lasse.
10. Als verwaltende Person möchte ich, wenn ich eine Buchung ohne Text erfassen will, sehen,
    welches Feld fehlt, statt nur einen grau deaktivierten Speichern-Knopf ohne Erklärung
    vorzufinden.
11. Als verwaltende Person möchte ich, dass der Speichern-Knopf für Kostenart, Bankkonto und
    Eigentümer erst dann klickbar wird, wenn ein Name eingetragen ist — genau wie es für
    Buchungen (nach dieser Änderung: mit sichtbarer Begründung) bereits gilt.
12. Als verwaltende Person möchte ich, wenn ich eine offensichtlich falsch aufgebaute IBAN
    eintrage, das direkt am Feld sehen, nicht erst nach dem Speichern-Klick.
13. Als verwaltende Person möchte ich, dass eine formal gültige IBAN mit oder ohne
    Gruppierungs-Leerzeichen weiterhin klaglos angenommen wird — die neue sofortige Prüfung darf
    nicht strenger sein als die bestehende serverseitige.
14. Als verwaltende Person möchte ich, wenn ich einen Buchungsbetrag von genau 0,00 € eintrage,
    direkt am Betragsfeld sehen, warum ich nicht speichern kann.
15. Als verwaltende Person möchte ich weiterhin einen negativen Betrag als Abfluss eintragen
    können — die neue Prüfung betrifft nur den Fall „genau null", nicht die bestehende
    Vorzeichenbehandlung.
16. Als verwaltende Person möchte ich, wenn ich eine Buchung in eine bereits abgeschlossene
    Wirtschaftsperiode datiere, weiterhin eine klare Meldung sehen — jetzt oben im Fenster statt
    unten, aber weiterhin ohne dass das Datumsfeld selbst rot markiert wird, denn das Datum ist
    für sich genommen nicht falsch.
17. Als verwaltende Person möchte ich, wenn ich versuche, eine bereits vergebene
    Kostenart-Bezeichnung erneut zu benutzen, weiterhin eine klare, jetzt gut sichtbare Meldung
    fürs ganze Fenster sehen, keine Feldmarkierung.
18. Als verwaltende Person möchte ich, dass das Umbuchungsformular sich nicht ändert — es zeigt
    „Herkunft und Ziel sind dasselbe Bankkonto" bereits heute richtig direkt bei den beiden
    Auswahlfeldern und dient als Vorbild für diese Änderung.
19. Als verwaltende Person möchte ich, dass die neuen Meldungstexte kurz und in Gegenwartsform
    formuliert sind (wie „Bitte einen Namen eintragen.“), nicht die technische Formulierung der
    serverseitigen Ablehnung.
20. Als verwaltende Person möchte ich, dass ein reiner Ladehinweis („Wird geladen …“) auf einer
    Übersichtsseite weiterhin unauffällig grau bleibt und nicht fälschlich als Fehler eingefärbt
    wird, nur weil er dieselbe Zeile wie eine echte Fehlermeldung teilt.
21. Als Entwickler möchte ich, dass die IBAN-Grundform-Prüfung und die Prüfung auf einen gültigen
    Pflichtnamen nur je einmal im Code stehen und sowohl von der serverseitigen als auch von der
    clientseitigen Prüfung verwendet werden, damit beide niemals auseinanderlaufen können.
22. Als Entwickler möchte ich, dass diese Änderung keine neue Testinfrastruktur für die
    Oberfläche einführt, sondern sich an das bestehende Muster hält, nach dem nur reine
    Prüf-Funktionen automatisiert getestet werden, nicht das Rendering selbst.

## Implementation Decisions

- **Bearbeitungsfenster (Dialog-Komponente)**: Die für das ganze Fenster geltende Fehlermeldung
  wird direkt unter dem Titel angezeigt statt unter den Knöpfen — keine Scroll-Logik nötig, die
  Position allein löst das Sichtbarkeitsproblem.
- **Übersichtsseiten**: Jede Stelle, an der außerhalb eines Bearbeitungsfensters eine
  fehlgeschlagene Aktion als einfacher Text erscheint, bekommt dieselbe Warnfärbung, die im
  Programm für Abweichungen bereits existiert (dieselbe Klasse, die die Dialog-Meldung und
  `Zahlenfeld`s eigene Meldung schon nutzen). Wo dieselbe Textzeile auch als Ladehinweis dient
  (`Wird geladen …`), wird die Färbung **nur** angewendet, wenn tatsächlich eine Fehlermeldung
  ansteht — der Ladehinweis selbst bleibt unauffällig.
- **Gemeinschaft-Formular**: bleibt ein Ganzseiten-Formular (kein Bearbeitungsfenster), bekommt
  aber dieselbe Warnfärbung für seinen Hinweis.
- **Neue Feld-Art „Pflichtname"**: Das einzeilige Textfeld, das heute schon „Text“ und „Datum“
  unterscheidet, bekommt eine dritte Art für einen Pflichtnamen. Sie funktioniert wie die
  bestehende Selbstprüfung des Zahlenfelds: Ist der eingegebene Wert nach dem Trimmen leer, färbt
  sich das Feld rot, zeigt direkt darunter eine kurze Meldung und lässt sich als „nicht
  vollständig“ erkennen, worauf das umgebende Formular seinen Speichern-Knopf sperrt — ohne dass
  jedes Formular die Trimm-Prüfung selbst nachbaut.
- **Umstellung aller Pflichtnamen-Felder**: Jedes Feld, das serverseitig als Pflichtname geprüft
  wird — die Bezeichnung eines Bankkontos, der Text einer Buchung, der Name eines Eigentümers,
  die Bezeichnung einer Einheit, die Bezeichnung einer Kostenart, der Name der Gemeinschaft, der
  Name eines Mieters — verwendet ab jetzt diese neue Feld-Art. Das schließt die drei Fenster ein,
  die einen leeren Namen bisher anstandslos anklicken ließen, und ersetzt im Buchungsfenster die
  bisherige, unsichtbare Sperre durch dieselbe sichtbare Feldmarkierung wie überall sonst.
- **Buchungsbetrag ≠ 0**: Diese Regel bleibt eine lokale Prüfung nur im Buchungsformular, mit
  derselben optischen Sprache wie das Zahlenfeld selbst (roter Rahmen, Meldung darunter), aber
  ohne eine neue, allgemein wiederverwendbare Feld-Art — es gibt aktuell keinen zweiten
  Aufrufer, der sie bräuchte.
- **IBAN-Grundform clientseitig**: Diese Prüfung läuft jetzt zusätzlich beim Verlassen des Feldes
  im Gemeinschaft-Formular, mit derselben optischen Sprache, ebenfalls ohne neue allgemeine
  Feld-Art — aus demselben Grund wie beim Buchungsbetrag.
- **Geteilte Prüf-Regeln statt Duplikat**: Die IBAN-Grundform (das bestehende Muster: zwei
  Buchstaben Ländercode, zwei Ziffern Prüfsumme, 11 bis 30 alphanumerische Zeichen) und die
  Definition eines gültigen Pflichtnamens (nach dem Trimmen nicht leer) werden als kleine, von
  Node unabhängige Funktionen in das bereits bestehende, kontextfreie Modul für Eingabeprüfungen
  gelegt — dasselbe Modul, das schon heute den geteilten Fehlertyp der Anwendung trägt und
  sowohl von der Gemeinschafts- als auch von der Vermietungsseite verwendet wird. Server und
  Client rufen exakt dieselbe Funktion auf; es entsteht keine zweite, unabhängig gepflegte
  Kopie der Regel.
- **Zustandsabhängige Ablehnungen unverändert in der Aussage**: Eine abgeschlossene
  Wirtschaftsperiode, ein doppelt vergebener Kostenart-Name, eine Umbuchung auf dasselbe Konto
  und ähnliche Ablehnungen, die einen Datenbankzugriff brauchen, bleiben inhaltlich unverändert
  eine Meldung fürs ganze Fenster bzw. für die ganze Aktion — nur ihre Position ändert sich
  (siehe oben), keine Feldmarkierung entsteht für sie.
- **Der geteilte Fehlertyp der Anwendung ändert sich nicht**: Er bleibt eine reine Fehlermeldung
  ohne strukturierten Feldbezug, unverändert auf beiden Seiten der Grenze zwischen Gemeinschaft
  und Vermietung. Diese Entscheidung steht in ADR-0015.

## Testing Decisions

- Ein guter Test hier prüft eine reine, von der Oberfläche unabhängige Regel — nicht, ob eine
  Komponente rot gerendert wird oder ein Knopf im DOM deaktiviert ist.
- Die beiden neu ins Eingabeprüfungs-Modul gelegten Funktionen (IBAN-Grundform, gültiger
  Pflichtname) bekommen eine neue Testdatei nach demselben Muster, mit dem jede andere
  Domänenregel in diesem Projekt getestet wird: reiner `node:test`, ohne zusätzliche
  Testbibliothek. Es ist der erste Test für dieses Modul.
- Die Regel „Buchungsbetrag ≠ 0“ bleibt ohne eigenen Test — ein Einzeiler, der nicht
  auseinanderlaufen kann, weil er nirgends dupliziert wird.
- Alles, was tatsächliches Rendering betrifft (roter Rahmen, deaktivierter Knopf, Position der
  Meldung im Fenster), wird wie jedes andere interaktive Formularverhalten in diesem Projekt
  manuell verifiziert — für keine bestehende Oberflächen-Komponente (auch nicht für das bereits
  vorbildliche Umbuchungsformular) existiert dafür heute ein automatisierter Test, und diese
  Änderung führt keine neue Testinfrastruktur nur für sich ein.
- Es wird keine neue Testabhängigkeit (z. B. eine Rendering- oder DOM-Bibliothek) eingeführt.

## Out of Scope

- Ein strukturierter, maschinenlesbarer Feldbezug am geteilten Fehlertyp der Anwendung — bewusst
  geprüft und verworfen, festgehalten in ADR-0015.
- Jede Feldmarkierung für zustandsabhängige (datenbankgeprüfte) Ablehnungen.
- Jede inhaltliche Änderung daran, was geprüft wird — ausschließlich, wie eine bestehende
  Ablehnung sichtbar gemacht wird.
- Eine Änderung am Wortlaut der zustandsabhängigen Meldungen selbst — nur ihre Position ändert
  sich.
- Automatisierte Tests des tatsächlichen Renderings (Farbe, Sperrzustand, Position) — bewusst
  weiterhin manuell, konsistent mit dem Rest der Oberfläche.
- Mehrzeilige Freitextfelder (Anschreiben, Fußzeile, Anschrift) — sie dürfen laut Domäne leer
  bleiben und brauchen deshalb keine Pflichtname-Prüfung.
- Das offene Ticket zur IBAN-Formatprüfung
  (`.scratch/rueckstand-buchung-und-iban/issues/36-...md`) — es scheint im Code bereits
  umgesetzt, sein Status-Feld ist nur nicht aktualisiert. Das ist unabhängig von diesem Spec und
  sollte separat korrigiert werden.

## Further Notes

- Referenz-ADR: `docs/adr/0015-feldfehler-werden-clientseitig-verdoppelt-nicht-durchgereicht.md`.
- Referenzbeispiel für das gewünschte Verhalten: Das Umbuchungsformular zeigt „Herkunft und Ziel
  sind dasselbe Bankkonto“ bereits heute korrekt lokal, mit Sperrung des Speichern-Knopfs und
  ohne Feldmarkierung — dieses Muster (nicht das des geteilten Fehlertyps) ist die Vorlage für
  alle neuen zustandsabhängigen Fälle, falls je einer hinzukommt.
- Die sieben betroffenen Pflichtnamen-Felder sind: Bankkonto-Bezeichnung, Buchungstext,
  Eigentümername, Einheit-Bezeichnung, Kostenart-Bezeichnung, Gemeinschaftsname,
  Mietername — alle nutzen bereits heute dieselbe geteilte Texteingabe-Komponente.
