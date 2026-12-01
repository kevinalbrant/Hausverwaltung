# 06: Personenzahlen mit Gültigkeitszeiträumen erfassen

**What to build:** Personenzahlen werden ohne Mietverhältnis direkt je Einheit mit „gültig ab“ gepflegt; die Verteilung berücksichtigt Personentage.

**Blocked by:** 04: Feste Eurobeträge und vollständige Entwürfe.

**Status:** ready-for-agent

- [ ] Personenzahlen sind unmittelbar je Einheit ohne Mietverhältnis oder aktivierten Vermietungsbereich erfassbar.
- [ ] Änderungen tragen ein Gültigkeitsdatum; ein unveränderter Zeitraum benötigt nur eine Angabe. Eine bewusste Berichtigung am selben Gültigkeitstag erzeugt keine doppelte Belegung.
- [ ] Der Schlüssel Personenzahl verwendet Personentage innerhalb der Wirtschaftsperiode einschließlich ihrer Grenztage.
- [ ] Zwei Personen vom 1. Januar bis 30. Juni und drei ab 1. Juli 2026 ergeben 914 Personentage.
- [ ] Schaltjahr, Jahresgrenzen, ausdrücklich null Personen und ein fehlender Anfangszeitraum werden korrekt berücksichtigt; eine spätere Zahl wird nicht rückwärts für einen unbekannten Zeitraum geraten.
- [ ] Fehlende für die Verteilung nötige Angaben ergänzen die Gründe aus 04 und sperren den betroffenen Abschluss beziehungsweise Export.
- [ ] Die Oberfläche zeigt den zeitlichen Verlauf und den daraus abgeleiteten Maßstab verständlich. Mieterdaten überschreiben keine manuell erfassten Personenangaben.
- [ ] Neue Fassungen enthalten die verwendeten Maßstäbe und Nachweise. Alte Jahreswerte und abgeschlossene Fassungen bleiben nachvollziehbar und unverändert.
- [ ] Der Ablauf von Eingabe über Anwendung und API bis zur sichtbaren Verteilung wird vollständig geprüft.

## Abgrenzung

Den Vollständigkeitsstatus aus 04 ergänzen; keine Abhängigkeit von Vermietungsdaten oder dem Verbrauchsschlüssel einführen.

Die erforderlichen Änderungen werden über alle jeweils betroffenen
Schichten vollständig integriert und geprüft. Soweit Schemaänderungen
nötig sind, erfolgen sie additiv; bereits veröffentlichte Migrationen und
alte Fassungen werden nicht verändert. Bestehende Dokumentausgaben dürfen
während der Umstellung keinen falschen Rechenweg oder unzutreffenden
Maßstab behaupten.

## Prüfung

GemeinschaftAnwendung ohne jedes Mietverhältnis verwenden. Datumsgrenzen, Schaltjahr, 914-Personentage-Beispiel, echte Null, fehlende Ausgangsangabe und Nachdruck einer alten Fassung prüfen.

## Bezug zur Spezifikation

User Stories: 26, 27, 28, 29, 30.

Maßgeblich ist die bestätigte Spezifikation „Jahreserfassung, vollständige
Verteilung und nachvollziehbare Abrechnungen“. Die fachlichen Grenzen und
bestehenden öffentlichen Testzugänge bleiben erhalten.

