# 13: Eigentümerdokumente mit vollständigen Rechenwegen ausgeben

**What to build:** Gesamtabrechnung, Einzelabrechnung und Wirtschaftsplan zeigen die passenden Ausgangsbeträge, Schlüsselwerte, Einheiten, Jahreskontostände und Zahlungssalden; der Plan enthält Jahresvorschuss und Monatsrate.

**Blocked by:** 03: Rechnungen mit fachlichem Jahr erfassen; 05: Allgemein nach Verbrauch verteilen; 06: Personenzahlen mit Gültigkeitszeiträumen erfassen; 07: Vorschüsse dem zugehörigen Jahr zuordnen; 09: Rücklagenzuführung als Jahresbetrag verteilen.

**Status:** ready-for-agent

- [ ] Gesamtabrechnung, Einzelabrechnung und Wirtschaftsplan verwenden die bereits fachlich ermittelten Ergebnisse und führen keine eigene zweite Verteilungsrechnung ein.
- [ ] Die relevanten Zeilen zeigen Kostenart, Ausgangsbetrag, tatsächlichen Schlüssel mit Zahlenwerten und Maßeinheit sowie den eigenen Euroanteil.
- [ ] Bei Verbrauch sind eigener Verbrauch und Gesamtverbrauch sichtbar; bei festen Eurobeträgen wird der Betrag als feste Zuordnung bezeichnet und nicht als relatives Gewicht.
- [ ] MEA erscheint nur an Positionen, deren tatsächlicher Schlüssel MEA ist. Gemischte Dokumente erhalten keine pauschale MEA-Spalte für andere Positionen.
- [ ] Historische Fassungen werden nach ihren damaligen Schlüsseln und Zahlen ausgegeben; fehlende neue historische Informationen werden nicht aus heutigen Angaben nachgefüllt.
- [ ] Die Gesamtabrechnung trennt Kostenaufstellung und übernommene Jahreskontostände; historische berechnete Bestände erhalten keine falsche Herkunftsbezeichnung.
- [ ] Die Einzelabrechnung enthält die eigenen Einheiten und keine fremden personenbezogenen Einzelabrechnungsdaten; Absender und Eigentümeradressat bleiben korrekt.
- [ ] Der Wirtschaftsplan zeigt Jahresvorschuss und abgeleitete Monatsrate und trägt keine künstliche Fassungsnummer oder einen erfundenen Fälligkeitstag.
- [ ] Vereinbarte beziehungsweise geleistete Zahlungen und der daraus berechnete Zahlungssaldo sind zutreffend bezeichnet; ein Ist-Zahlungssaldo wird nicht ohne Grundlage als beschlossene Abrechnungsspitze ausgegeben.
- [ ] Vollständigkeitssperren sind auch bei direktem Dokumentaufruf wirksam. Tatsächlich erzeugte mehrseitige PDFs mit langen Bezeichnungen werden auf Tabellenumbrüche, Lesbarkeit und Abschlusszeilen visuell geprüft.

## Abgrenzung

Die jeweiligen früheren Tickets liefern bereits gültige Rechenergebnisse und minimale Dokumentverträglichkeit. Dieses Ticket macht die drei Eigentümerdokumente als vollständige Ausgabe konsistent und prüfbar, statt Rechenlogik erst hier nachzuholen.

Die erforderlichen Änderungen werden über alle jeweils betroffenen
Schichten vollständig integriert und geprüft. Soweit Schemaänderungen
nötig sind, erfolgen sie additiv; bereits veröffentlichte Migrationen und
alte Fassungen werden nicht verändert. Bestehende Dokumentausgaben dürfen
während der Umstellung keinen falschen Rechenweg oder unzutreffenden
Maßstab behaupten.

## Prüfung

Die vorhandenen öffentlichen Dokumentmethoden über GemeinschaftAnwendung verwenden, konkrete Inhalte und passende HTML-Schnappschüsse prüfen. Abschließend echte PDFs für alle drei Eigentümerdokumente rendern; auch alte Fassungen und ein Dokument mit gemischten Schlüsseln prüfen.

## Bezug zur Spezifikation

User Stories: 54, 56, 57, 58, 59, 63.

Maßgeblich ist die bestätigte Spezifikation „Jahreserfassung, vollständige
Verteilung und nachvollziehbare Abrechnungen“. Die fachlichen Grenzen und
bestehenden öffentlichen Testzugänge bleiben erhalten.

## Comments

**01.12.2026 – Sichtprüfung des Bestands:** Gesamt- und Einzelabrechnung
wurden jeweils mit einer Seite, der Wirtschaftsplan mit zwei Seiten aus
den gespeicherten HTML-Beispielen als PDFs gedruckt und vollständig
gerendert geprüft. Keine sichtbaren Überlagerungen oder abgeschnittenen
Beträge in diesen Beispielen. Die konkreten Schlüsselverhältnisse fehlen
weiterhin. Der Wirtschaftsplan zeigt keine Monatsrate und verschiebt nur
die kurze Einheitenzusammenfassung auf die zweite Seite. Bei der
Überarbeitung Seitenzahlen, Zuordnung der Folgeseite und eine kompaktere
Aufteilung prüfen. Dies ist kein Test der neuen Implementierung oder des
Windows-Drucks; die Akzeptanzkriterien bleiben offen.

