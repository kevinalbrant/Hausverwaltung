# Umsetzungstickets: Jahreserfassung und Verteilung

Die Aufteilung in 15 Tickets wurde vom Nutzer mit „passt so“ bestätigt.
Alle Einzeltickets sind im lokalen Issue-Tracker veröffentlicht und initial
mit `ready-for-agent` markiert. Verbindliche Grundlage ist die
[Spezifikation](../spec.md); sie wurde beim Anlegen der Tickets nicht verändert.

Die Statusangabe im jeweiligen Ticket ist maßgeblich. Eine noch nicht
erledigte Abhängigkeit verhindert den Start, auch wenn ein Ticket bereits
als vollständig spezifiziert markiert ist. Die Tickets liefern jeweils
einen vollständigen prüfbaren Ablauf; Migrationen und fachliche Tests gehören
zum jeweiligen Ticket, nicht erst zum abschließenden Integrationstest.

## Übersicht

| Nr. | Ticket | Blockiert durch | User Stories |
| --- | --- | --- | --- |
| 01 | [Bestandsdaten vor Migrationen sichern](./01-bestandsdaten-vor-migrationen-sichern.md) | Keine | 61, 62, 63 |
| 02 | [Jahreskontostände unabhängig erfassen](./02-jahreskontostaende-unabhaengig-erfassen.md) | 01 | 48, 49, 50 |
| 03 | [Rechnungen mit fachlichem Jahr erfassen](./03-rechnungen-mit-fachlichem-jahr-erfassen.md) | 02 | 1, 2, 3, 4, 5, 6 |
| 04 | [Feste Eurobeträge und vollständige Entwürfe](./04-feste-eurobetraege-und-vollstaendige-entwuerfe.md) | 01 | 7, 8, 9, 10, 11, 12, 13, 14, 15, 23, 24, 25, 62 |
| 05 | [Allgemein nach Verbrauch verteilen](./05-allgemein-nach-verbrauch-verteilen.md) | 04 | 16, 17, 18, 19, 20, 21, 22, 23, 24, 25 |
| 06 | [Personenzahlen mit Gültigkeitszeiträumen erfassen](./06-personenzahlen-mit-gueltigkeitszeitraeumen-erfassen.md) | 04 | 26, 27, 28, 29, 30 |
| 07 | [Vorschüsse dem zugehörigen Jahr zuordnen](./07-vorschuesse-dem-zugehoerigen-jahr-zuordnen.md) | 02 | 46, 47, 58 |
| 08 | [Zwölf Vorschüsse gemeinsam erfassen](./08-zwoelf-vorschuesse-gemeinsam-erfassen.md) | 07 | 41, 42, 43, 44, 45 |
| 09 | [Rücklagenzuführung als Jahresbetrag verteilen](./09-ruecklagenzufuehrung-als-jahresbetrag-verteilen.md) | 04 | 51, 52, 53 |
| 10 | [Optionalen Bereich „Mieter & Zeiträume“ vereinfachen](./10-optionalen-bereich-mieter-und-zeitraeume-vereinfachen.md) | 01 | 31, 32, 33, 37 |
| 11 | [Verbrauch auf Mieterzeiträume aufteilen](./11-verbrauch-auf-mieterzeitraeume-aufteilen.md) | 05 | 34, 35, 36, 37 |
| 12 | [Externe Beträge integrieren und Heizkostenbereich ablösen](./12-externe-betraege-integrieren-und-heizkostenbereich-abloesen.md) | 10, 11 | 38, 39, 40, 64 |
| 13 | [Eigentümerdokumente mit vollständigen Rechenwegen ausgeben](./13-eigentuemer-dokumente-mit-rechenwegen-ausgeben.md) | 03, 05, 06, 07, 09 | 54, 56, 57, 58, 59, 63 |
| 14 | [Betriebskostenabrechnung nachvollziehbar und unveränderlich ausgeben](./14-betriebskostenabrechnung-nachvollziehbar-und-unveraenderlich-ausgeben.md) | 12 | 55, 56, 58, 59, 63 |
| 15 | [Windows-Updatepaket und Gesamtablauf prüfen](./15-windows-updatepaket-und-gesamtablauf-pruefen.md) | 08, 13, 14 | 60, 61, 62, 63, 64, 65 |

## Start und Arbeitsreihenfolge

- Zuerst 01 abschließen: Bestandsschutz vor fachlichen Migrationen.
- Danach können 02, 04 und 10 unabhängig begonnen werden.
- Weitere Tickets werden startbar, sobald ihre ausdrücklich genannten Blocker erledigt sind. Die Nummerierung ist keine zusätzliche lineare Abhängigkeit.
- 15 integriert die übrigen Ergebnisse, prüft das Windows-Update und liefert Installationspaket und Anleitung.
- Alle 65 User Stories sind mindestens einem Ticket zugeordnet. Die Abhängigkeiten enthalten keine Zyklen und keine redundanten direkten Kanten.
- Die Tickets wurden angelegt, nicht implementiert. Die übergeordnete Spezifikation bleibt offen und unverändert.

