# Hausverwaltung — Kernsystem

Status: ready-for-agent

## Problem Statement

Die verwaltende Person ist Eigentümerin einer von acht Einheiten und übernimmt die Verwaltung der gesamten, verwalterlosen Gemeinschaft ehrenamtlich. Einmal im Jahr muss sie daraus zwei Dinge erzeugen:

1. die **Jahresabrechnung** gegenüber allen Eigentümern — welche Kosten sind angefallen, wie verteilen sie sich auf die Einheiten, wer muss nachzahlen und wer bekommt etwas zurück;
2. die **Betriebskostenabrechnung** jedes vermietenden Eigentümers gegenüber dessen Mieter — welcher Anteil der Kosten ist umlagefähig und wie verhält er sich zu den geleisteten Vorauszahlungen.

Heute entsteht das in Tabellenkalkulationen. Das ist fehleranfällig an genau den Stellen, an denen der Fehler nicht auffällt: Rundungsreste, die die Abrechnung um Cent-Beträge nicht aufgehen lassen; Kosten der Erhaltungsrücklage, die versehentlich ein zweites Mal umgelegt werden; rückwirkend geänderte Umlageschlüssel, die alte Abrechnungen im Nachhinein verändern; und Zeitanteile bei Mieterwechsel, die von Hand berechnet werden. Fehler dieser Art fallen erst Jahre später auf, wenn niemand mehr rekonstruieren kann, welche der kursierenden Fassungen die gültige war.

## Solution

Ein lokal auf dem Rechner der verwaltenden Person laufendes Werkzeug, bedient im Browser, Daten in einer SQLite-Datei daneben (ADR-0004). Kein Server, keine Anmeldung, kein Zugriff für andere.

Es führt die Bankkonten der Gemeinschaft und erfasst jede Buchung nach Zufluss und Abfluss (ADR-0001), ordnet sie einer Kostenart zu und verteilt sie nach einem je Wirtschaftsperiode festgelegten Umlageschlüssel auf die Einheiten. Aus dem Vergleich mit den erfassten Vorschüssen ergibt sich die Abrechnungsspitze je Eigentümer. Der Abschluss einer Wirtschaftsperiode erzeugt eine unveränderliche, nummerierte Fassung; ein Fehler wird nicht überschrieben, sondern führt zum begründeten Öffnen und zu einer neuen Fassung (ADR-0005).

Auf einer davon getrennten Ebene (ADR-0002, ADR-0003) reicht das Werkzeug die auf eine Einheit entfallenden, auf Mieter umlagefähigen Kosten tagesanteilig an die Mieter weiter und erzeugt daraus die Betriebskostenabrechnungen — für alle vermieteten Einheiten, nicht nur für die eigene.

Alle Ergebnisse werden als PDF ausgegeben, sichtbar mit ihrer Fassungsnummer versehen.

## User Stories

### Stammdaten

1. Als verwaltende Person möchte ich die Gemeinschaft mit Name, Adresse und Bankverbindung hinterlegen, damit diese Angaben in jedem erzeugten Dokument erscheinen, ohne dass ich sie jedes Mal eintippe.
2. Als verwaltende Person möchte ich die Einheiten des Hauses mit Bezeichnung, Miteigentumsanteil und Wohnfläche anlegen, damit jede Verteilung eine Bezugsgröße hat.
3. Als verwaltende Person möchte ich sehen, ob die Summe aller Miteigentumsanteile den erwarteten Gesamtwert ergibt, damit ein Tippfehler in den Stammdaten nicht stillschweigend jede spätere Abrechnung verfälscht.
4. Als verwaltende Person möchte ich je Einheit den Eigentümer mit Name und Anschrift hinterlegen, damit die Einzelabrechnung adressiert werden kann.
5. Als verwaltende Person möchte ich einen Eigentümerwechsel mit Stichtag erfassen können, damit historische Abrechnungen weiterhin dem damaligen Eigentümer zugeordnet bleiben.
6. Als verwaltende Person möchte ich den Anschreibentext für Jahresabrechnung und Betriebskostenabrechnung als Stammdatum pflegen, damit ich das begleitende Schreiben ändern kann, ohne das Programm anzufassen.

### Bankkonten und Buchungen

7. Als verwaltende Person möchte ich mehrere Bankkonten der Gemeinschaft anlegen und jedem einen Zweck geben (Bewirtschaftung, Erhaltungsrücklage), damit ich Rücklagenvermögen getrennt führen kann.
8. Als verwaltende Person möchte ich jede Buchung mit Datum, Betrag, Bankkonto, Kostenart und einem Text erfassen, damit die Abrechnung auf tatsächlichen Zahlungsvorgängen beruht.
9. Als verwaltende Person möchte ich, dass eine Buchung auf einem Rücklagenkonto standardmäßig **nicht** in die Umlage eingeht, damit eine aus der Rücklage bezahlte Dachsanierung nicht ein zweites Mal auf die Eigentümer verteilt wird.
10. Als verwaltende Person möchte ich diese Vorbelegung je Buchung überschreiben können, damit ich Ausnahmefälle abbilden kann, ohne gegen das System zu arbeiten.
11. Als verwaltende Person möchte ich Umbuchungen zwischen zwei eigenen Bankkonten erfassen können, damit die Zuführung zur Erhaltungsrücklage als Vorgang sichtbar ist und nicht als Kosten aus dem Nichts erscheint.
12. Als verwaltende Person möchte ich eine Buchung korrigieren oder löschen können, solange die Wirtschaftsperiode nicht abgeschlossen ist, damit Tippfehler kein Ereignis sind.
13. Als verwaltende Person möchte ich alle Buchungen einer Periode nach Kostenart, Bankkonto oder Zeitraum gefiltert sehen, damit ich vor dem Abschluss prüfen kann, ob etwas fehlt.

### Kostenarten und Umlageschlüssel

14. Als verwaltende Person möchte ich Kostenarten anlegen und benennen, damit ich Ausgaben inhaltlich einordnen kann.
15. Als verwaltende Person möchte ich je Kostenart hinterlegen, ob sie auf Mieter umlagefähig ist, damit die Betriebskostenabrechnung nicht von Hand entsteht.
16. Als verwaltende Person möchte ich, dass die Umlagefähigkeit nach dem Betriebskostenkatalog vorbelegt ist und ich sie überschreiben kann, damit ich vom Regelfall abweichen kann, ohne ihn selbst kennen zu müssen.
17. Als verwaltende Person möchte ich je Kostenart und Wirtschaftsperiode einen Umlageschlüssel festlegen (Miteigentumsanteil, Wohnfläche, Einheitenzahl, Personenzahl, feste Anteile), damit unterschiedliche Kosten unterschiedlich verteilt werden.
18. Als verwaltende Person möchte ich, dass der Miteigentumsanteil als Schlüssel vorbelegt ist, damit ich nur die Abweichungen pflegen muss.
19. Als verwaltende Person möchte ich, dass eine Änderung des Umlageschlüssels sich **nicht** auf abgeschlossene Wirtschaftsperioden auswirkt, damit bereits herausgegebene Abrechnungen stabil bleiben.
20. Als verwaltende Person möchte ich einen Umlageschlüssel als feste Anteile je Einheit hinterlegen können, damit ich Sonderfälle abbilden kann, für die es keine berechenbare Regel gibt.

### Wirtschaftsplan und Vorschüsse

21. Als verwaltende Person möchte ich für eine kommende Wirtschaftsperiode geplante Kosten je Kostenart erfassen, damit daraus die Vorschüsse abgeleitet werden.
22. Als verwaltende Person möchte ich, dass der Wirtschaftsplan die Vorschüsse je Einheit nach denselben Umlageschlüsseln berechnet wie die spätere Abrechnung, damit Planung und Abrechnung vergleichbar sind.
23. Als verwaltende Person möchte ich den Wirtschaftsplan als PDF je Eigentümer erzeugen, damit ich ihn versenden kann.
24. Als verwaltende Person möchte ich die tatsächlich eingegangenen Vorschüsse je Eigentümer mit Datum und Betrag erfassen, damit die Abrechnungsspitze berechnet werden kann.
25. Als verwaltende Person möchte ich zu jedem Zeitpunkt sehen, welcher Eigentümer gemessen am Wirtschaftsplan im Rückstand ist, damit ich nicht erst am Jahresende davon erfahre.

### Jahresabrechnung

26. Als verwaltende Person möchte ich die Jahresabrechnung einer Wirtschaftsperiode erzeugen, damit ich meiner Pflicht gegenüber den Eigentümern nachkomme.
27. Als verwaltende Person möchte ich, dass die Abrechnung ausschließlich auf tatsächlichen Zu- und Abflüssen des Zeitraums beruht, damit sie der gesetzlichen Form einer Einnahmen-/Ausgabenrechnung entspricht.
28. Als verwaltende Person möchte ich eine Gesamtaufstellung sehen: Kosten je Kostenart, verwendeter Umlageschlüssel, Gesamtsumme, damit ich das Ergebnis prüfen kann, bevor ich es versende.
29. Als verwaltende Person möchte ich je Einheit eine Einzelabrechnung mit ihren Anteilen, den geleisteten Vorschüssen und der resultierenden Abrechnungsspitze, damit jeder Eigentümer weiß, was er schuldet oder zurückbekommt.
30. Als verwaltende Person möchte ich, dass die Summe aller Einzelanteile exakt der verteilten Gesamtsumme entspricht, damit die Abrechnung auf den Cent aufgeht.
31. Als verwaltende Person möchte ich, dass verbleibende Rundungsreste nach dem Verfahren des größten Rests zugeteilt werden, damit die Zuteilung nachvollziehbar und nicht systematisch benachteiligend ist.
32. Als verwaltende Person möchte ich eine Vermögensübersicht mit den Ständen aller Bankkonten und dem gesondert ausgewiesenen Stand der Erhaltungsrücklage, damit die Eigentümer das Vermögen der Gemeinschaft sehen.
33. Als verwaltende Person möchte ich, dass die Zuführung zur Erhaltungsrücklage als Kostenposten und ihre Entnahme nicht erneut als Kosten erscheint, damit niemand doppelt zahlt.
34. Als Eigentümer möchte ich meine Einzelabrechnung als eigenständiges PDF erhalten, damit ich sie ablegen kann, ohne die Zahlen der anderen Eigentümer zu sehen.

### Abschluss, Fassungen und Korrektur

35. Als verwaltende Person möchte ich eine Wirtschaftsperiode abschließen, damit ihre Zahlen und Umlageschlüssel unveränderlich werden.
36. Als verwaltende Person möchte ich, dass der Abschluss eine fortlaufend nummerierte Fassung erzeugt, damit sich Dokumente im Umlauf eindeutig zuordnen lassen.
37. Als verwaltende Person möchte ich, dass jedes erzeugte PDF seine Fassungsnummer sichtbar trägt, damit ein Empfänger erkennt, welchen Stand er in der Hand hält.
38. Als verwaltende Person möchte ich eine abgeschlossene Periode mit einem begründenden Kommentar wieder öffnen können, damit ein entdeckter Fehler korrigierbar ist.
39. Als verwaltende Person möchte ich, dass der erneute Abschluss eine neue Fassung mit der nächsten Nummer erzeugt und die vorherige lesbar bleibt, damit ich beide Stände nebeneinanderlegen kann.
40. Als verwaltende Person möchte ich die Kommentare zu jedem Öffnen einer Periode später nachlesen können, damit der Grund einer Korrektur dokumentiert ist.
41. Als verwaltende Person möchte ich, dass Buchungen einer abgeschlossenen Periode nicht veränderbar sind, damit eine Fassung tatsächlich einen Stand darstellt.

### Vermietung

42. Als verwaltende Person möchte ich je Einheit Mietverhältnisse mit Mieter, Beginn, Ende, Personenzahl und Vorauszahlungen erfassen, damit für vermietete Einheiten abgerechnet werden kann.
43. Als verwaltende Person möchte ich die Betriebskosten- und Heizkostenvorauszahlung getrennt erfassen, damit die Abrechnung beide Bereiche getrennt ausweist.
44. Als verwaltende Person möchte ich mehrere aufeinanderfolgende Mietverhältnisse einer Einheit innerhalb einer Wirtschaftsperiode abbilden, damit ein Mieterwechsel im laufenden Jahr korrekt abgerechnet wird.
45. Als verwaltende Person möchte ich, dass sich der Anteil eines Mieters aus dem auf seine Einheit verteilten Betrag ableitet und nicht direkt aus der Gesamtsumme, damit sich Jahresabrechnung und Betriebskostenabrechnung gegeneinander prüfen lassen.
46. Als verwaltende Person möchte ich, dass bei mehreren Mietverhältnissen in einer Periode der Einheitsbetrag tagesanteilig auf die Nutzungszeiträume aufgeteilt wird, damit ich das nicht von Hand rechne.
47. Als verwaltende Person möchte ich Heizkostenbeträge je Einheit und Nutzungszeitraum händisch erfassen, damit ich die Abrechnung des Ablesedienstes übernehmen kann, unabhängig davon, wie sie zustande kam.
48. Als verwaltende Person möchte ich, dass ausschließlich als umlagefähig markierte Kostenarten in die Betriebskostenabrechnung eingehen, damit Erhaltungsaufwand und Verwaltungskosten nicht beim Mieter landen.
49. Als verwaltende Person möchte ich die Betriebskostenabrechnung erst nach Abschluss der Wirtschaftsperiode erzeugen können, damit sie nicht auf vorläufigen Zahlen beruht.
50. Als verwaltende Person möchte ich die Betriebskostenabrechnung je Mietverhältnis als PDF erzeugen, mit Aufstellung der umlagefähigen Kosten, dem verwendeten Maßstab, den geleisteten Vorauszahlungen und dem sich ergebenden Saldo.
51. Als Mieter möchte ich in der Abrechnung sehen, nach welchem Maßstab mein Anteil ermittelt wurde, damit ich sie nachvollziehen kann.
52. Als vermietender Eigentümer möchte ich eine Abrechnung erhalten, die ich unverändert an meinen Mieter weitergeben kann, damit ich sie nicht selbst erstellen muss.

### Nachvollziehbarkeit

53. Als verwaltende Person möchte ich von jedem Betrag in der Abrechnung zu den zugrundeliegenden Buchungen navigieren können, damit ich eine Rückfrage sofort beantworten kann.
54. Als verwaltende Person möchte ich sehen, welcher Umlageschlüssel in einer abgeschlossenen Periode für welche Kostenart galt, damit ich eine alte Abrechnung erklären kann.
55. Als verwaltende Person möchte ich meine Daten sichern können, indem ich eine einzelne Datei kopiere, damit Sicherung kein Projekt ist.

## Implementation Decisions

### Aufteilung

- Zwei Kontexte gemäß ADR-0002, jeweils mit eigener Anwendungsschnittstelle: **Gemeinschaft** und **Vermietung**. Die Abhängigkeit ist einseitig — Vermietung liest von Gemeinschaft, nie umgekehrt.
- Die Gemeinschaft stellt der Vermietung genau eine Leseschnittstelle bereit: die auf eine Einheit entfallenden Kostenanteile einer abgeschlossenen Wirtschaftsperiode, aufgeschlüsselt nach Kostenart, mit deren Umlagefähigkeit. Mehr fließt nicht über die Grenze. Insbesondere kennt die Gemeinschaft weder Mieter noch Mietverhältnisse.
- Die Vermietung fragt diese Schnittstelle nur für **abgeschlossene** Perioden ab. Ein Aufruf für eine offene Periode ist ein Fehler, kein leeres Ergebnis.

### Anwendungsschnittstelle Gemeinschaft

Befehle: Stammdaten pflegen (Gemeinschaft, Einheit, Eigentümer, Bankkonto, Kostenart), Buchung erfassen/ändern/löschen, Vorschuss erfassen, Umlageschlüssel je Kostenart und Periode festlegen, Wirtschaftsplan erfassen, Periode abschließen, Periode mit Kommentar öffnen.

Abfragen: Buchungen gefiltert, Rückstände gegen Wirtschaftsplan, Wirtschaftsplan je Einheit, Jahresabrechnung (Gesamt und je Einheit), Vermögensübersicht, Fassungshistorie einer Periode, Kostenanteile je Einheit (die Schnittstelle zur Vermietung).

### Anwendungsschnittstelle Vermietung

Befehle: Mietverhältnis anlegen/ändern/beenden, Heizkostenbetrag je Einheit und Nutzungszeitraum erfassen.

Abfragen: Betriebskostenabrechnung je Mietverhältnis, Übersicht der Mietverhältnisse je Einheit und Periode.

### Rechenregeln

- **Alle Geldbeträge sind Ganzzahlen in Cent.** Keine Gleitkommazahlen in Speicherung oder Rechnung.
- **Verteilung** erfolgt in einem Schritt: Gesamtbetrag und Gewichte je Einheit hinein, Beträge je Einheit heraus. Die Zusicherung, dass die Summe der Ergebnisse exakt dem Eingangsbetrag entspricht, gehört in diese Funktion, nicht in die Aufrufer.
- **Rundungsreste** werden nach dem Verfahren des größten Rests zugeteilt; bei Gleichstand entscheidet eine stabile Reihenfolge der Einheiten, damit das Ergebnis reproduzierbar ist.
- **Tagesanteilige Aufteilung** auf Nutzungszeiträume verwendet dieselbe Verteilungsfunktion mit Tagen als Gewichten und erbt damit dieselbe Zusicherung.
- **Umbuchungen** zwischen eigenen Bankkonten sind je ein Ab- und ein Zufluss und gehen nie in die Kostenverteilung ein.

### Schema-Entscheidungen

- Der **Umlageschlüssel** ist ein Datensatz je Kostenart *und* Wirtschaftsperiode, nicht ein Feld an der Kostenart. Das ist die Voraussetzung dafür, dass ein Schlüsselwechsel nicht rückwirkt.
- Eine **Fassung** speichert das berechnete Ergebnis einer Jahresabrechnung, nicht nur einen Zeitstempel. Ein Nachdruck rechnet nicht neu, sondern liest die gespeicherte Fassung.
- Die Fassung friert die **Zahlen** ein, nicht das Layout (ADR-0005). Kopfdaten, Fußdaten und Anschreibentext sind Stammdaten und werden beim Druck aktuell gelesen.
- Ein **Eigentümerwechsel** wird als datierte Zuordnung Einheit↔Eigentümer geführt, damit alte Fassungen ihren damaligen Adressaten behalten.
- Der Zweck eines **Bankkontos** ist ein Aufzählungswert; die Vorbelegung des Umlage-Merkmals einer Buchung leitet sich daraus ab, ist aber am Buchungsdatensatz gespeichert und dort überschreibbar.

### Technik

- TypeScript durchgängig, Node und React, lokal laufend, Bedienung im Browser (ADR-0004).
- SQLite als einzelne Datei. Migrationen versioniert, damit ein Schema-Wechsel bestehende Daten nicht entwertet.
- Die HTTP-Schicht ist ein dünner Adapter ohne eigene Entscheidungen: sie nimmt entgegen, ruft die Anwendungsschnittstelle auf, gibt zurück.
- PDFs entstehen aus HTML und CSS, gedruckt durch einen Headless-Browser. Die Fassungsnummer steht in Kopf- oder Fußzeile jedes erzeugten Dokuments.

## Testing Decisions

### Was ein guter Test hier ist

Ein Test erteilt dem System fachliche Aufträge und prüft das fachliche Ergebnis. Er kennt weder Tabellennamen noch interne Funktionen. Beispiel: „erfasse diese sieben Buchungen, erfasse diese Vorschüsse, schließe 2026 ab" — und dann eine Zusicherung über die Abrechnungsspitze einer Einheit. Wird die interne Aufteilung der Module später umgebaut, muss der Test unverändert grün bleiben.

Tests laufen gegen eine **echte SQLite-Datenbank** (im Speicher oder als temporäre Datei), nicht gegen Attrappen. Die Rechenregeln hängen an SQL-Aggregation und Sortierung; eine Attrappe würde genau das wegtesten, was schiefgehen kann.

### Die beiden Seams

**Seam A — Anwendungsschnittstelle Gemeinschaft.** Abgedeckt: Zufluss-/Abfluss-Verhalten über Periodengrenzen, Verteilung nach jedem Schlüsseltyp, Restcent-Zuteilung und die Summenzusicherung, Abrechnungsspitze aus Vorschüssen, Ausschluss von Rücklagenbuchungen und dessen Übersteuerung, Umbuchungen, Einfrieren der Umlageschlüssel beim Abschluss, Unveränderlichkeit abgeschlossener Perioden, Fassungsnummerierung beim erneuten Abschluss, Vermögensübersicht.

**Seam B — Anwendungsschnittstelle Vermietung.** Abgedeckt: Kaskadierung vom Einheitsbetrag zum Mieteranteil, tagesanteilige Aufteilung bei Mieterwechsel einschließlich Jahresgrenzen und Schaltjahr, Ausschluss nicht umlagefähiger Kostenarten, Verrechnung der Vorauszahlungen, Verweigerung der Abrechnung für eine offene Periode, Zusammenspiel mit händisch erfassten Heizkostenbeträgen.

Seam B läuft gegen die **echte** Gemeinschaft, nicht gegen eine Attrappe: beide arbeiten auf einer Datenbank in einem Prozess, und die Kaskadierung ist genau das, was geprüft werden soll.

### Nicht getestet

Die HTTP-Schicht und die React-Oberfläche bekommen keine automatisierten Tests — sie enthalten keine Entscheidungen. PDFs werden nicht als Bytes geprüft; stattdessen sichert je ein Snapshot des erzeugten HTML pro Dokumenttyp an Seam A bzw. B ab, dass Beträge, Adressat und Fassungsnummer enthalten sind.

### Prior Art

Keine — der Codebase ist leer. Das erste Ticket etabliert die Testeinrichtung (Datenbank je Test frisch, Aufbau der Stammdaten als wiederverwendbarer Baustein) und ist damit die Vorlage für alle weiteren.

## Out of Scope

- **Eigentümerversammlung, Protokolle, Beschluss-Sammlung.** Findet außerhalb der Software statt. Eine Abweichung vom Standardschlüssel wird nicht begründet gespeichert.
- **Dokumentenablage.** Keine Rechnungen, Verträge oder Belege in der Anwendung. Erzeugte PDFs werden neben die Daten gelegt, nicht verwaltet.
- **Bankanbindung.** Kein Kontoauszugsimport, kein SEPA-Lastschrifteinzug, kein Abgleich. Vorschüsse werden von Hand erfasst.
- **Mahnwesen.** Rückstände werden angezeigt, nicht verfolgt.
- **Heizkostenverordnung.** Das System rechnet keine Verbrauchsverteilung; Beträge kommen fertig herein. Keine Zähler, keine Ablesungen, keine Gradtagszahlen.
- **Mietverwaltung über die Abrechnung hinaus.** Keine Mietzahlungen, keine Forderungsverfolgung, keine Kaution, keine Mieterhöhungen, keine Kündigungen, keine Staffel- oder Indexmiete. Die Kaltmiete existiert nur als Stammdatum. **Eine Ausnahme:** die in einer Periode geleistete Vorauszahlung ist je Mietverhältnis als Jahressumme erfassbar — eine Angabe von außen wie der Heizkostenbetrag, kein Zahlungsjournal. Ohne sie behauptete die Betriebskostenabrechnung geleistete Zahlungen, die das System nicht kennt.
- **Zugang für Eigentümer oder Mieter.** Ein Nutzer, keine Anmeldung, keine Rollen.
- **Hosting.** Ausdrücklich ausgeschlossen, siehe ADR-0004.
- **Mehrere Gemeinschaften.** Genau eine, im System als Stammdatensatz.
- **Datenübergabe an einen Nachfolger.** Kein Export in ein Austauschformat.
- **Freies PDF-Layout.** Variabel sind Kopfdaten, Fußdaten und Anschreibentext; die Tabellenstruktur steht im Programm.
- **Mehrsprachigkeit.** Deutsch.

## Further Notes

- **Fehlende Vorlage.** Es gibt ein bestehendes Abrechnungsdokument, das als Vorbild dienen sollte, das aber derzeit nicht vorliegt. Das Layout entsteht deshalb zunächst aus den inhaltlichen Pflichtangaben. Sobald das Dokument auftaucht, wird verglichen und angepasst — je früher, desto billiger. Ein eigenes Ticket kann das per `/prototype` vorziehen: eine Wegwerf-Abrechnung mit Beispielzahlen rendern und ansehen.
- **Die stillste Fehlerquelle** ist das Umlage-Merkmal einer Buchung (Story 9 und 10). Die verwaltende Person hat sich bewusst für ein je Buchung setzbares Merkmal statt einer harten Regel entschieden; die Vorbelegung aus dem Kontozweck entschärft das, beseitigt es aber nicht. Die Summenzusicherung der Verteilung fängt diesen Fehler **nicht** — er erzeugt eine in sich stimmige, aber sachlich falsche Abrechnung.
- **Personenbezogene Daten Dritter.** Nach ADR-0003 enthält das System Mieterdaten fremder Eigentümer. Das ist der tragende Grund für den lokalen Betrieb; jede spätere Überlegung Richtung Hosting muss diese Entscheidung neu bewerten, nicht umgehen.
- **Reihenfolge der Umsetzung.** Der erste sinnvolle Durchstich ist schmal, geht aber durch alle Schichten: Stammdaten, ein Bankkonto, ein paar Buchungen, ein Umlageschlüssel, eine Jahresabrechnung auf dem Bildschirm. Vorschüsse, Fassungen, PDF und die gesamte Vermietung bauen darauf auf.
