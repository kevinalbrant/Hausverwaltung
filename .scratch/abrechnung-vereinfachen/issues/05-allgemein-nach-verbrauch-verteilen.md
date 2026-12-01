# 05: Allgemein nach Verbrauch verteilen

**What to build:** Für jede Kostenart werden eine Maßeinheit und direkt verbrauchte Mengen je Einheit erfasst. Daraus entstehen centgenaue Anteile mit Gesamtverbrauch und nachvollziehbarem Maßstab.

**Blocked by:** 04: Feste Eurobeträge und vollständige Entwürfe.

**Status:** ready-for-agent

- [ ] Verbrauch ist je Kostenart und Wirtschaftsperiode für frei benannte Kostenarten auswählbar und nicht an Wasser oder Heizung gebunden.
- [ ] Eine gemeinsame, verständlich benannte Maßeinheit und direkt verbrauchte Mengen je Einheit sind über die Oberfläche erfassbar, persistent und erneut lesbar.
- [ ] Die Mengen erlauben Nachkommastellen; die einheitlich gewählte Dezimalgenauigkeit wird geprüft und im Formular erkennbar gemacht. Geldrechnung und Rundung bleiben exakt.
- [ ] Bei 8.000 Euro und Mengen 50/75/75 ergeben sich Gesamtverbrauch 200 und Anteile 2.000/3.000/3.000 Euro; derselbe Fall funktioniert mit unterschiedlichen Kostenarten und passenden Einheiten.
- [ ] Fehlende Mengen sind von ausdrücklich null unterscheidbar. Negative Mengen und widersprüchliche Einheiten werden abgewiesen.
- [ ] Kosten ungleich null bei Gesamtverbrauch null bleiben unvollständig; es erfolgt kein Rückfall auf MEA oder Gleichverteilung. Nullkosten erzeugen keinen künstlichen Bedarf nach positiven Mengen.
- [ ] Nicht glatt teilbare Beträge und Gutschriften werden deterministisch mit exakter Cent-Gesamtsumme verteilt.
- [ ] Entwurf, konkreter Vollständigkeitsgrund, Abschluss-/PDF-Sperre und deren Aufhebung nutzen den Weg aus 04.
- [ ] Gemeinschaftsfassungen frieren Kosten, Mengen, Einheit und Verteilungsmaßstab ein. Die vorhandene Leseschnittstelle stellt die nötigen unveränderlichen Einheits- und Herkunftsangaben für die Vermietung bereit.
- [ ] Die erste Ausgabe ist semantisch korrekt beschriftet; eine reine Menge wird weder als Zählerstand noch als vollständige externe Heizkostenberechnung dargestellt.

## Abgrenzung

Kein Zählerstandmodell und kein kombinierter Flächen-/Verbrauchsschlüssel. Mengen und Maßstäbe werden mit der Gemeinschaftsfassung eingefroren und der Vermietung über die Leseschnittstelle bereitgestellt.

Die erforderlichen Änderungen werden über alle jeweils betroffenen
Schichten vollständig integriert und geprüft. Soweit Schemaänderungen
nötig sind, erfolgen sie additiv; bereits veröffentlichte Migrationen und
alte Fassungen werden nicht verändert. Bestehende Dokumentausgaben dürfen
während der Umstellung keinen falschen Rechenweg oder unzutreffenden
Maßstab behaupten.

## Prüfung

Über GemeinschaftAnwendung unterschiedliche Bezeichnungen, Dezimalmengen, Rundungsreste, Gutschriften, fehlend/null, Änderungen nach Abschluss und Weitergabe über die Kontextgrenze prüfen. Keine privaten Rechenhelfer nachbauen.

## Bezug zur Spezifikation

User Stories: 16, 17, 18, 19, 20, 21, 22, 23, 24, 25.

Maßgeblich ist die bestätigte Spezifikation „Jahreserfassung, vollständige
Verteilung und nachvollziehbare Abrechnungen“. Die fachlichen Grenzen und
bestehenden öffentlichen Testzugänge bleiben erhalten.

