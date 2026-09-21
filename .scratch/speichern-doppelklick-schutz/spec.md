# Speichern-Doppelklick-Schutz

Status: ready-for-agent

Entstanden aus einer manuellen QA-Sitzung
(`.scratch/qa-testauftrag/2026-09-20-abendtest-ungeschickte-nutzung.md`) und einer anschließenden
`/grill-with-docs`-Runde. Die Grundsatzentscheidung dieser Runde — Sperre als geteilter Hook statt
in der Dialog-Komponente verankert — steht als
`docs/adr/0016-speichern-sperre-als-geteilter-hook-nicht-in-dialog.md`.

## Problem Statement

Ein Doppelklick (oder zweimal Enter) auf „Speichern" erzeugt zwei identische Datensätze, weil der
Speichern-Knopf ausschließlich an die Feldvollständigkeit gekoppelt ist, nicht an eine laufende
Anfrage. Reproduziert im Buchungsformular: ein Doppelklick auf „Speichern" bei sonst gültigen
Feldern erzeugt zwei Buchungen mit identischem Datum, Betrag und Text — ein Unterschied wird der
verwaltenden Person erst bei der nächsten Kostenverteilung oder Kontostandsprüfung auffallen,
wenn überhaupt.

Dasselbe Muster (Speichern-Knopf ohne „läuft gerade"-Zustand, Promise-basiertes Speichern über
`fetch`) liegt in allen 17 Speicherorten der Oberfläche vor: den 16 Bearbeitungsfenstern (für
Einheit, Eigentümer, Eigentümerwechsel, Kostenart, Bankkonto, Buchung, Umbuchung, Mietverhältnis,
Vorschuss, geplante Kosten, Umlagegewichte, Periode-Öffnen sowie die drei inline in ihrer
Übersichtsseite eingebetteten Formulare für Heizkosten, Mietverhältnisse und Betriebskosten) sowie
im Gemeinschaft-Formular — dem einzigen Ganzseiten-Formular ohne Bearbeitungsfenster.

Separat, aber mit verwandter Ursache: Die Löschen-Aktionen (native Browser-Bestätigung gefolgt von
derselben Art Anfrage) haben überhaupt keinen Sperr-Zustand und sind ebenso ungeschützt — siehe
`issues/02-loeschen-knoepfe-doppelklick.md`. Dieses Spec deckt nur die Speichern-Seite ab.

## Solution

Ein geteilter Zustand kapselt, ob gerade eine Speichern-Anfrage läuft. Jedes der 17 betroffenen
Formulare verwendet ihn:

- Der Speichern-Knopf ist gesperrt, solange die Anfrage läuft — zusätzlich zur bestehenden
  Vollständigkeitsprüfung — und zeigt währenddessen „Speichert …" statt „Speichern".
- In den 16 Bearbeitungsfenstern erscheint zusätzlich ein drehendes Ladezeichen über dem
  (bereits durch das Fenster abgedunkelten) Inhalt; „Abbrechen" und „Schließen" sind während der
  Anfrage ebenfalls gesperrt, damit niemand ein Fenster wegklickt, dessen Antwort noch aussteht.
- Im Gemeinschaft-Formular (kein Bearbeitungsfenster, kein Abdunkeln durch ein Fenster) erscheint
  stattdessen ein Ladezeichen-Overlay über die komplette sichtbare Seite inklusive Seitenleiste,
  aus demselben Grund.

Nach Abschluss der Anfrage — ob erfolgreich oder mit einer Ablehnung — wird die Sperre wieder
aufgehoben: ein abgelehnter Speicherversuch lässt sich sofort erneut versuchen, ohne dass die
Anwendung hängen bleibt. Die Dialog-Komponente selbst bleibt unverändert — sie bekommt nie den
Speichern-Zustand übergeben (siehe ADR-0016).

## User Stories

1. Als verwaltende Person möchte ich, dass ein hastiger Doppelklick auf „Speichern" im
   Buchungsformular nur eine Buchung erzeugt, nicht zwei.
2. Als verwaltende Person möchte ich dieselbe Sicherheit gegen Doppelklick beim Speichern einer
   Einheit.
3. Als verwaltende Person möchte ich dieselbe Sicherheit gegen Doppelklick beim Speichern eines
   Eigentümers.
4. Als verwaltende Person möchte ich dieselbe Sicherheit gegen Doppelklick beim Erfassen eines
   Eigentümerwechsels.
5. Als verwaltende Person möchte ich dieselbe Sicherheit gegen Doppelklick beim Speichern einer
   Kostenart.
6. Als verwaltende Person möchte ich dieselbe Sicherheit gegen Doppelklick beim Speichern eines
   Bankkontos.
7. Als verwaltende Person möchte ich dieselbe Sicherheit gegen Doppelklick beim Speichern einer
   Umbuchung.
8. Als verwaltende Person möchte ich dieselbe Sicherheit gegen Doppelklick beim Speichern eines
   Mietverhältnisses.
9. Als verwaltende Person möchte ich dieselbe Sicherheit gegen Doppelklick beim Speichern eines
   Vorschusses.
10. Als verwaltende Person möchte ich dieselbe Sicherheit gegen Doppelklick beim Speichern
    geplanter Kosten im Wirtschaftsplan.
11. Als verwaltende Person möchte ich dieselbe Sicherheit gegen Doppelklick beim Speichern von
    Umlagegewichten in der Verteilung.
12. Als verwaltende Person möchte ich dieselbe Sicherheit gegen Doppelklick beim Öffnen einer
    abgeschlossenen Wirtschaftsperiode — sonst könnte ein Doppelklick zwei Fassungen
    hintereinander erzeugen, statt nur die Periode einmal zu öffnen.
13. Als verwaltende Person möchte ich dieselbe Sicherheit gegen Doppelklick beim Speichern der
    Heizkosten-Angaben.
14. Als verwaltende Person möchte ich dieselbe Sicherheit gegen Doppelklick beim Speichern der
    Betriebskosten-Angaben.
15. Als verwaltende Person möchte ich dieselbe Sicherheit gegen Doppelklick beim Speichern der
    Gemeinschafts-Stammdaten — auch ohne Bearbeitungsfenster.
16. Als verwaltende Person möchte ich während einer laufenden Speichern-Anfrage in einem
    Bearbeitungsfenster ein deutliches, drehendes Ladezeichen sehen, damit ich weiß, dass mein
    Klick angekommen ist, statt aus Unsicherheit erneut zu klicken.
17. Als verwaltende Person möchte ich, dass der Speichern-Knopf während der Anfrage seinen Text
    auf „Speichert …" ändert, als zusätzliche, sofort lesbare Bestätigung.
18. Als verwaltende Person möchte ich, dass ich ein Bearbeitungsfenster während einer laufenden
    Speichern-Anfrage nicht per „Abbrechen" oder „Schließen" wegklicken kann, damit ich nicht
    versehentlich auf einen bereits verworfenen Zustand treffe, wenn die Antwort eintrifft.
19. Als verwaltende Person möchte ich im Gemeinschaft-Formular während des Speicherns ein
    Ladezeichen über die gesamte sichtbare Seite sehen (inklusive Seitenleiste), weil es dort kein
    Bearbeitungsfenster gibt, das die Sperre sonst anzeigen könnte.
20. Als verwaltende Person möchte ich, dass ich nach einer abgelehnten Speicherung (z. B.
    abgeschlossene Wirtschaftsperiode, doppelter Kostenart-Name) sofort erneut speichern kann,
    ohne dass das Fenster in einem gesperrten Zustand hängen bleibt.
21. Als verwaltende Person möchte ich weiterhin sehen können, welches Feld oder welche
    Formularangabe eine Ablehnung verursacht hat — die neue Sperre darf die bestehende sichtbare
    Fehlermeldung (siehe `sichtbare-feldfehler`) nicht verdecken oder verzögern.
22. Als Entwickler möchte ich die Sperr-Logik nur einmal schreiben und in allen 17 Formularen
    wiederverwenden, damit künftige neue Formulare sie ohne eigene Nacharbeit übernehmen können.
23. Als Entwickler möchte ich, dass die Dialog-Komponente von dieser Änderung unberührt bleibt,
    weil sie laut ADR-0016 bewusst reine Fenster-Mechanik ist und nichts über eine laufende
    Anfrage wissen soll.
24. Als Entwickler möchte ich, dass ein einzelner, normaler Klick auf „Speichern" sich in keinem
    der 17 Formulare anders verhält als heute — das Fenster schließt nach erfolgreichem Speichern
    wie gewohnt.

## Implementation Decisions

- **Geteilte Sperr-Logik**: Ein wiederverwendbares Stück Zustand (Hook), das ein Formular beim
  Speichern-Versuch verwendet: es hält fest, ob gerade eine Anfrage läuft, verhindert einen
  zweiten gleichzeitigen Start und gibt den Zustand nach Abschluss (Erfolg oder Ablehnung) wieder
  frei. Jedes der 17 Formulare bindet dieses eine Stück Logik ein, statt es zu kopieren.
- **Speichern-Knopf**: bleibt zusätzlich zur bestehenden Vollständigkeitsprüfung gesperrt, solange
  die Anfrage läuft; Beschriftung wechselt für diese Zeit auf „Speichert …".
- **Bearbeitungsfenster (16 Fälle)**: Ein drehendes Ladezeichen legt sich über den Fensterinhalt,
  solange die Sperre aktiv ist. „Abbrechen" und „Schließen" (auch das Escape-Verhalten des
  Fensters) sind für diese Zeit ebenfalls gesperrt. Die Fenster-Komponente selbst bekommt dafür
  keine neue Zuständigkeit — die Sperre und ihre Anzeige liegen im jeweiligen Formular, das bereits
  heute den Speichern-Knopf und den Fensterinhalt kontrolliert.
- **Gemeinschaft-Formular (1 Fall)**: Da es kein Bearbeitungsfenster mit eigenem Abdunkeln gibt,
  bekommt dieser eine Fall ein eigenes Overlay über die komplette sichtbare Seite inklusive
  Seitenleiste, solange die Sperre aktiv ist.
- **Reihenfolge der Änderungen an bestehender Anzeige**: Die neue Sperre darf die bestehende,
  sichtbare Fehlermeldung eines abgelehnten Speicherversuchs (siehe Spec `sichtbare-feldfehler`,
  ADR-0015) nicht verzögern oder verdecken — die Sperre wird nach Erhalt der Antwort (egal ob
  Erfolg oder Ablehnung) sofort wieder aufgehoben, bevor bzw. während die Fehlermeldung erscheint.
- **Löschen-Aktionen ausdrücklich ausgeklammert**: Sie laufen nicht über dasselbe
  Formular-Vollständigkeits-Muster (kein Speichern-Knopf mit Vollständigkeitsprüfung, stattdessen
  eine native Bestätigung vor der Anfrage) und werden in einem eigenen Ticket behandelt
  (`issues/02-loeschen-knoepfe-doppelklick.md`), das offen lässt, ob dieselbe Sperr-Logik dafür
  passt oder ein eigenes Muster nötig ist.

## Testing Decisions

- Ein guter Test hier prüft eine reine, von der Oberfläche unabhängige Regel — nicht, ob eine
  Komponente ein Ladezeichen rendert oder ein Knopf im DOM deaktiviert ist.
- Die Sperr-Logik selbst ist jedoch reine UI-Verdrahtung (ein Zustands-Flag: „läuft schon eine
  Anfrage? Dann ignorieren, sonst starten und danach zurücksetzen"), kein Domänenwissen. In diesem
  Projekt existiert bislang **kein einziger** automatisierter Test unter der Oberflächenschicht —
  alle bestehenden Tests (`test/gemeinschaft/`, `test/vermietung/`, `test/eingaben/`,
  `test/datenbank/`) prüfen reine Domänenregeln. Diese Änderung führt daher **keine neue
  Testinfrastruktur** für die Oberfläche ein, konsistent mit der Entscheidung im Spec
  `sichtbare-feldfehler`.
- Verifikation erfolgt manuell, wie jedes andere interaktive Formularverhalten in diesem Projekt:
  Doppelklick auf „Speichern" erzeugt nur einen Datensatz (stichprobenhaft für das Buchungsformular
  und mindestens zwei weitere Formulare sowie das Gemeinschaft-Formular geprüft), Ladezeichen
  erscheint und verschwindet zum richtigen Zeitpunkt, „Abbrechen"/„Schließen" sind währenddessen
  wirkungslos.
- Es wird keine neue Testabhängigkeit (z. B. eine Rendering- oder DOM-Bibliothek) eingeführt.

## Out of Scope

- Löschen-Aktionen (`confirm()`-basiert) — eigenes Ticket
  (`issues/02-loeschen-knoepfe-doppelklick.md`), andere Ursache, nicht Teil dieser Umsetzung.
- Jede Änderung an der Dialog-Komponente selbst — sie bleibt laut ADR-0016 unangetastet.
- Jede Änderung an der bestehenden Feldvalidierung oder den bestehenden Fehlermeldungstexten
  (siehe Spec `sichtbare-feldfehler`) — diese Änderung betrifft ausschließlich, was während einer
  bereits laufenden Anfrage passiert, nicht was vor oder nach ihr angezeigt wird.
- Eine serverseitige Absicherung gegen doppelte Anfragen (z. B. eine Idempotenz-Prüfung in der
  Datenbank). Bei einem einzigen lokalen Nutzer ohne parallele Browser-Fenster auf demselben
  Formular reicht die clientseitige Sperre; eine serverseitige Zweitsicherung wäre für diesen
  Anwendungsfall unverhältnismäßig.
- Automatisierte Tests des tatsächlichen Renderings (Ladezeichen, Sperrzustand, Knopftext) —
  bewusst weiterhin manuell, konsistent mit dem Rest der Oberfläche.

## Further Notes

- Referenz-ADR: `docs/adr/0016-speichern-sperre-als-geteilter-hook-nicht-in-dialog.md`.
- Referenz-Spec (verwandtes, aber unabhängiges Thema, dieselbe Dialog-Komponente betreffend):
  `.scratch/sichtbare-feldfehler/spec.md` mit `docs/adr/0015-feldfehler-werden-clientseitig-verdoppelt-nicht-durchgereicht.md`.
- Auslöser: `.scratch/qa-testauftrag/2026-09-20-abendtest-ungeschickte-nutzung.md`, Abschnitt 3
  („Buchungen — Doppelklick erzeugt doppelte Buchung").
- Die 17 betroffenen Speicherorte im Einzelnen: Einheit, Eigentümer, Eigentümerwechsel, Kostenart,
  Bankkonto, Buchung, Umbuchung, Mietverhältnis, Vorschuss, geplante Kosten, Umlagegewichte,
  Periode-Öffnen, Heizkosten (inline), Mietverhältnisse-Übersicht (inline),
  Betriebskosten-Übersicht (inline), Gemeinschaft-Formular.
- Umsetzung als ein Ticket (`issues/01-useSpeichernSperre-hook-und-rollout.md`), da es sich um eine
  einzige zusammenhängende Änderung handelt (eine Logik, 17-facher Rollout), nicht um 17 separate
  Merkmale.
