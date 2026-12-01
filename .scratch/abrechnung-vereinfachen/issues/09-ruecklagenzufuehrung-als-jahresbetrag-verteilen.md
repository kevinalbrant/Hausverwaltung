# 09: Rücklagenzuführung als Jahresbetrag verteilen

**What to build:** Die tatsächliche Jahreszuführung zur Erhaltungsrücklage wird separat eingegeben und nach einem ausdrücklich gewählten Schlüssel verteilt.

**Blocked by:** 04: Feste Eurobeträge und vollständige Entwürfe.

**Status:** ready-for-agent

- [ ] Die tatsächlich zugeführte Rücklage ist separat je Wirtschaftsperiode erfassbar, korrigierbar und sichtbar; sie wird wie im bisherigen Modell netto nach Rückübertragungen verstanden.
- [ ] Der Jahresbetrag wird nicht aus der Differenz von Anfangs- und Endbestand eines Rücklagenkontos abgeleitet.
- [ ] Für diesen Posten ist der Umlageschlüssel ausdrücklich wählbar; es gibt keine erzwungene neue MEA-Verteilung.
- [ ] Feste Eurobeträge und berechnete Schlüssel verwenden denselben Vollständigkeits- und Verteilungsweg aus 04 und den jeweils bereits verfügbaren Schlüsseln.
- [ ] Eine neue manuelle Jahreszuführung wird nicht zusätzlich aus historischen Umbuchungen ein zweites Mal angesetzt; ihr Ursprung bleibt im Nachweis verständlich.
- [ ] Zinsen und Entnahmen verändern den erfassten Jahreszuführungsbetrag nicht automatisch.
- [ ] Aus der Rücklage finanzierte Kosten bleiben erkennbar und werden nicht nochmals als von den Eigentümern aufzubringende Kosten belastet.
- [ ] Unvollständige Zuordnungen bleiben Entwurf und sperren den betroffenen Abschluss-/Exportweg; neue Abschlüsse frieren Betrag, Schlüssel und Nachweis ein.
- [ ] Alte Umbuchungen und abgeschlossene Rücklagendarstellungen bleiben unverändert lesbar; Speicherung, öffentliche Schnittstelle und Oberfläche ergeben einen vollständigen Jahresablauf.

## Abgrenzung

Den gemeinsamen Schlüssel- und Vollständigkeitsweg aus 04 verwenden. Kein künstlicher Blocker durch die reine Jahreskontostandsanzeige aus 02.

Die erforderlichen Änderungen werden über alle jeweils betroffenen
Schichten vollständig integriert und geprüft. Soweit Schemaänderungen
nötig sind, erfolgen sie additiv; bereits veröffentlichte Migrationen und
alte Fassungen werden nicht verändert. Bestehende Dokumentausgaben dürfen
während der Umstellung keinen falschen Rechenweg oder unzutreffenden
Maßstab behaupten.

## Prüfung

GemeinschaftAnwendung mit Rücklagenkonto, historischen Umbuchungen, Zins-/Entnahmefall und einer manuellen Jahreszuführung verwenden. Bewusst gewählten Schlüssel, exakte Verteilung, fehlende Auswahl und Nachdruck alter Fassungen prüfen.

## Bezug zur Spezifikation

User Stories: 51, 52, 53.

Maßgeblich ist die bestätigte Spezifikation „Jahreserfassung, vollständige
Verteilung und nachvollziehbare Abrechnungen“. Die fachlichen Grenzen und
bestehenden öffentlichen Testzugänge bleiben erhalten.

