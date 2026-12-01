# 11: Verbrauch auf Mieterzeiträume aufteilen

**What to build:** Für Verbrauchskosten werden Mengen je Nutzung einschließlich der Zeiten ohne Mietverhältnis eingegeben. Der eingefrorene Einheitsbetrag wird nach diesen Mengen weiterverteilt.

**Blocked by:** 05: Allgemein nach Verbrauch verteilen.

**Status:** ready-for-agent

- [ ] Für jede betroffene Verbrauchskostenposition sind direkt verbrauchte Mengen je Nutzungszeitraum einer Einheit erfassbar und erneut abrufbar.
- [ ] Zeiten ohne Mietverhältnis sind als Nutzung der Einheit berücksichtigt und tragen ihren eigenen Anteil.
- [ ] Bei einem einzigen unveränderten Nutzungszeitraum für das ganze Jahr darf die Jahresmenge erkennbar übernommen werden; bei mehreren Nutzungen werden keine Verbrauchsmengen aus Tagesanteilen erfunden.
- [ ] Die Summe aller Nutzungsmengen wird gegen den aus der Gemeinschaftsfassung stammenden Jahresverbrauch der Einheit geprüft.
- [ ] 100 m³ Einheitsverbrauch und Mengen 30/70 verteilen den eingefrorenen Einheitsbetrag im Verhältnis 30/70 mit exakter Cent-Gesamtsumme.
- [ ] Die Vermietung rechnet den Einheitsbetrag nicht erneut aus den Hausgesamtkosten aus und verändert die Gemeinschaftsfassung nicht.
- [ ] Fehlende, abweichende oder widersprüchlich zugeordnete Nutzungsmengen ergeben einen sichtbaren Entwurf und sperren nur die betroffene Betriebskostenabrechnung.
- [ ] Fehlende Mietermengen verhindern nicht den Abschluss einer sonst vollständigen Gemeinschaftsabrechnung.
- [ ] Nicht verbrauchsabhängige Positionen bleiben zeitanteilig verteilbar; Speicherung, Anwendung, API und Nutzungsformular bilden beide Wege eindeutig ab.
- [ ] Die verwendeten Mengen, Einheit, Jahresgrundlage und Verteilungsergebnisse stehen für einen späteren nachweisbaren Dokumentausgabestand zur Verfügung.

## Abgrenzung

Die Leseschnittstelle aus 05 und die bestehende Nutzungsaufteilung verwenden. Kein Rückgriff auf Hausgesamtkosten für eine neue zweite Verteilung; keine Abhängigkeit von der rein optionalen Navigation aus 10.

Die erforderlichen Änderungen werden über alle jeweils betroffenen
Schichten vollständig integriert und geprüft. Soweit Schemaänderungen
nötig sind, erfolgen sie additiv; bereits veröffentlichte Migrationen und
alte Fassungen werden nicht verändert. Bestehende Dokumentausgaben dürfen
während der Umstellung keinen falschen Rechenweg oder unzutreffenden
Maßstab behaupten.

## Prüfung

VermietungAnwendung mit echter abgeschlossener Gemeinschaftsfassung verwenden. 30/70-Aufteilung, Eigentümernutzung, Ganzjahresübernahme, fehlende/abweichende Mengen und die Unabhängigkeit des Gemeinschaftsabschlusses prüfen.

## Bezug zur Spezifikation

User Stories: 34, 35, 36, 37.

Maßgeblich ist die bestätigte Spezifikation „Jahreserfassung, vollständige
Verteilung und nachvollziehbare Abrechnungen“. Die fachlichen Grenzen und
bestehenden öffentlichen Testzugänge bleiben erhalten.

