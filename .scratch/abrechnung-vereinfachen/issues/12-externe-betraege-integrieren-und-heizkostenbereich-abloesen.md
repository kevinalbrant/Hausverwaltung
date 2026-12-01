# 12: Externe Beträge integrieren und Heizkostenbereich ablösen

**What to build:** Fertige externe Beträge werden in der gemeinsamen Kostenerfassung je Einheit und bei Bedarf je Nutzung übernommen. Der eigene Heizkostenbereich wird durch diesen Ablauf ersetzt.

**Blocked by:** 10: Optionalen Bereich „Mieter & Zeiträume“ vereinfachen; 11: Verbrauch auf Mieterzeiträume aufteilen.

**Status:** ready-for-agent

- [ ] Fertige externe Kostenbeträge sind im gemeinsamen Erfassungsweg je Einheit und bei Bedarf je Nutzung übernehmbar, ohne eine komplette eigene Heizkostenberechnung einzuführen.
- [ ] Quelle beziehungsweise zugehörige externe Abrechnung und die konkrete Zuordnung sind für die verwaltende Person sichtbar.
- [ ] Explizite Eurobeträge je Nutzung werden unverändert übernommen und einschließlich der Eigentümernutzung gegen den Einheitsbetrag geprüft.
- [ ] Ein übernommener externer Betrag und die entsprechende allgemeine Kostenposition gehen nicht zweimal in den Mieteranteil oder Saldo ein.
- [ ] Der eigenständige Heizkosten-Menüpunkt entfällt erst, wenn der neue vollständige Eingabe-, Korrektur- und Prüfweg die nötigen Angaben zugänglich macht.
- [ ] Vorhandene Heizkostenbeträge und ihre ursprünglichen Bezüge bleiben nach Migration erhalten und über den neuen Ablauf prüfbar.
- [ ] Bei nicht eindeutiger Übernahme wird nichts gelöscht, geraten oder zusätzlich belastet; die Oberfläche nennt den Klärungsbedarf und verhindert die betroffene endgültige Ausgabe.
- [ ] Verbrauch, externe feste Eurobeträge und zeitanteilige übrige Kosten haben unterscheidbare fachliche Wege und nutzen die gemeinsame Nutzungsprüfung aus 11.
- [ ] Die vereinfachte Navigation aus 10, öffentliche Anwendungsschnittstellen und API bilden den vollständigen Ersatz des bisherigen Bereichs ab.

## Abgrenzung

Die vereinfachte Navigation aus 10 und den gemeinsamen Weiterverteilungs-/Validierungsweg für Nutzungen aus 11 erweitern. Der neue Verbrauchsschlüssel bleibt allgemein; keine vollständige eigene Heizkostenberechnung.

Die erforderlichen Änderungen werden über alle jeweils betroffenen
Schichten vollständig integriert und geprüft. Soweit Schemaänderungen
nötig sind, erfolgen sie additiv; bereits veröffentlichte Migrationen und
alte Fassungen werden nicht verändert. Bestehende Dokumentausgaben dürfen
während der Umstellung keinen falschen Rechenweg oder unzutreffenden
Maßstab behaupten.

## Prüfung

Historische externe Heizkosten zusammen mit einer allgemeinen umlagefähigen Heizkostenposition aufbauen und die einmalige Belastung prüfen. Zusätzlich eindeutige/unklare Übernahme, externe Beträge je Nutzung, Eigentümeranteil und den Ersatz des Menüablaufs testen.

## Bezug zur Spezifikation

User Stories: 38, 39, 40, 64.

Maßgeblich ist die bestätigte Spezifikation „Jahreserfassung, vollständige
Verteilung und nachvollziehbare Abrechnungen“. Die fachlichen Grenzen und
bestehenden öffentlichen Testzugänge bleiben erhalten.

