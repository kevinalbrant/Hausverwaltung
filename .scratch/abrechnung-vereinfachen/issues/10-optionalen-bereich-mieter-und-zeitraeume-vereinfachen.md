# 10: Optionalen Bereich „Mieter & Zeiträume“ vereinfachen

**What to build:** Die Vermietung lässt sich als optionaler Bereich nutzen. Die Oberfläche beschränkt sich auf Mieter, Zeiträume und benötigte Vorauszahlungen; Kaltmiete entfällt aus der Eingabe, vorhandene Angaben bleiben erhalten.

**Blocked by:** 01: Bestandsdaten vor Migrationen sichern.

**Status:** ready-for-agent

- [ ] Der Vermietungsbereich ist optional nutzbar und unter „Mieter & Zeiträume“ verständlich erreichbar; die Gemeinschaftsverwaltung benötigt keine Mietverhältnisse.
- [ ] Die vereinfachte Eingabe enthält Mieter mit benötigten Dokumentangaben, Beginn, gegebenenfalls Ende und Vorauszahlungen.
- [ ] Ein laufendes Mietverhältnis kann ohne Enddatum erfasst werden; mehrere aufeinanderfolgende Mietverhältnisse derselben Einheit bleiben möglich.
- [ ] Kaltmiete ist keine Pflichtangabe der vereinfachten Oberfläche. Vorhandene Kaltmietwerte werden weder gelöscht noch durch eine neue leere Eingabe überschrieben.
- [ ] Optionale Nutzung beziehungsweise Ausblenden des Bereichs löscht keine vorhandenen Mieterdaten und verändert keine Gemeinschaftsabrechnung.
- [ ] Überschneidungen bleiben sichtbar und korrigierbar; aus widersprüchlichen Nutzungen darf keine endgültige doppelte Abrechnung entstehen.
- [ ] Nicht verbrauchsabhängige Kosten bleiben über die bisherigen Nutzungszeiträume zeitanteilig aufteilbar, einschließlich Zeiten ohne Mietverhältnis.
- [ ] Die öffentlichen Eingabeverträge, nötige persistente Einstellungen, API und Navigation werden kompatibel eingeführt und über den Bestandsschutz aus 01 abgesichert.
- [ ] Die Gemeinschaft importiert keine Vermietungslogik, und die Vermietung schreibt nicht in die Gemeinschaft zurück.

## Abgrenzung

Keine Verbrauchsweiterverteilung vorwegnehmen. Der optionale Zustand und etwaige neue Eingabeverträge werden kompatibel eingeführt und erhalten vorhandene Daten.

Die erforderlichen Änderungen werden über alle jeweils betroffenen
Schichten vollständig integriert und geprüft. Soweit Schemaänderungen
nötig sind, erfolgen sie additiv; bereits veröffentlichte Migrationen und
alte Fassungen werden nicht verändert. Bestehende Dokumentausgaben dürfen
während der Umstellung keinen falschen Rechenweg oder unzutreffenden
Maßstab behaupten.

## Prüfung

Beide vorhandenen Anwendungsschnittstellen auf derselben temporären Datenbank verwenden. Den Gemeinschaftsablauf ohne Mieter, das Vereinfachen vorhandener Mietdaten, laufende/aufeinanderfolgende Nutzungen und den optionalen Oberflächenweg prüfen.

## Bezug zur Spezifikation

User Stories: 31, 32, 33, 37.

Maßgeblich ist die bestätigte Spezifikation „Jahreserfassung, vollständige
Verteilung und nachvollziehbare Abrechnungen“. Die fachlichen Grenzen und
bestehenden öffentlichen Testzugänge bleiben erhalten.

