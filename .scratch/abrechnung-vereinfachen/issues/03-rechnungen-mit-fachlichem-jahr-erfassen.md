# 03: Rechnungen mit fachlichem Jahr erfassen

**What to build:** Rechnungen werden mit Jahr, Kostenart und Betrag erfasst, geändert und gefiltert; genauer Zahlungstag und Beschreibung sind keine Pflichtangaben. Eine Rechnung für 2025 bleibt auch bei Zahlung 2026 in 2025.

**Blocked by:** 02: Jahreskontostände unabhängig erfassen.

**Status:** ready-for-agent

- [ ] Neue Rechnungen lassen sich mit Zuordnungsjahr, Kostenart und Betrag erfassen und ändern; genauer Zahlungstag und freier Beschreibungstext sind keine Pflichtangaben.
- [ ] Eine Rechnung für 2025 geht auch bei bekannter Zahlung 2026 genau einmal in die Kostenabrechnung 2025 und nicht in die Kostenabrechnung 2026 ein.
- [ ] Jahresfilter, Kostenaggregation, Verteilung, Nachweise und Sperrprüfung abgeschlossener Perioden verwenden dieselbe explizite Jahreszuordnung.
- [ ] Ein Jahr im Beschreibungstext ändert keine Zuordnung; ohne freien Text bleibt die Anzeige anhand Kostenart und Jahr verständlich.
- [ ] Unzulässige Jahre, unbekannte Referenzen und ein normaler Buchungsbetrag von null werden abgewiesen; Gutschriften bleiben mit ihrem Vorzeichen erfassbar.
- [ ] Die Oberfläche verlangt oder erfindet für eine neue reine Jahresangabe keinen Zahlungstag. Bereits bekannte historische Tagesangaben bleiben erhalten.
- [ ] Bei der Übernahme offener Altbuchungen kann das bisherige Jahr nachvollziehbar vorbelegt werden; ein anderes Rechnungsjahr wird nicht aus Freitext geraten.
- [ ] Erfassung, Jahreswechsel und Korrektur verändern keine manuell übernommenen Bankbestände; abgeschlossene Fassungen bleiben bis zu begründeter Öffnung unverändert.
- [ ] Der vollständige neue Eingabe-/Filterablauf ist über öffentliche Anwendungsschnittstelle, API und Oberfläche nutzbar und durch fachliche Regressionstests abgesichert.

## Abgrenzung

Die Trennung von Bankbeständen aus 02 muss bereits bestehen, damit die Jahreskosten keinen falschen tatsächlichen Geldfluss erzeugen.

Die erforderlichen Änderungen werden über alle jeweils betroffenen
Schichten vollständig integriert und geprüft. Soweit Schemaänderungen
nötig sind, erfolgen sie additiv; bereits veröffentlichte Migrationen und
alte Fassungen werden nicht verändert. Bestehende Dokumentausgaben dürfen
während der Umstellung keinen falschen Rechenweg oder unzutreffenden
Maßstab behaupten.

## Prüfung

Die Fälle Rechnung für 2025 mit Zahlung 2026, leere Beschreibung, mehrere Rechnungen derselben Kostenart, Berichtigung des Jahres und geschlossene Ziel-/Quellperiode über GemeinschaftAnwendung prüfen. Historische Nachweise mit bekannten Tagen als Regression erhalten.

## Bezug zur Spezifikation

User Stories: 1, 2, 3, 4, 5, 6.

Maßgeblich ist die bestätigte Spezifikation „Jahreserfassung, vollständige
Verteilung und nachvollziehbare Abrechnungen“. Die fachlichen Grenzen und
bestehenden öffentlichen Testzugänge bleiben erhalten.

