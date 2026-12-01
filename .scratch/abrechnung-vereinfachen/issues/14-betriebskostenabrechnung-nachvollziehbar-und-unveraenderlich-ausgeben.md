# 14: Betriebskostenabrechnung nachvollziehbar und unveränderlich ausgeben

**What to build:** Das Mieter-PDF zeigt Hausgrundlage, Einheitsbetrag, verwendete Mengen oder Nutzungstage, externe Quellen, Vorauszahlungen und den Mieteranteil. Der verwendete Ausgabestand bleibt für Nachdrucke nachvollziehbar.

**Blocked by:** 12: Externe Beträge integrieren und Heizkostenbereich ablösen.

**Status:** ready-for-agent

- [ ] Das Betriebskosten-PDF zeigt die Haus-/Abrechnungseinheitsgrundlage, den eingefrorenen Einheitsbetrag und den tatsächlichen weiteren Maßstab zum Mieter.
- [ ] Verbrauchsmengen und Einheiten, Nutzungstage anderer Positionen sowie feste externe Eurobeträge und ihre Quellen werden jeweils passend ausgegeben.
- [ ] Das Dokument verwendet die Ergebnisse der vorhandenen Verteilungswege und berechnet den Mieteranteil nicht noch einmal aus dem Hausgesamtbetrag.
- [ ] Ein zusätzlicher Nutzungs-/Ausgabestand hält die verwendeten Mengen beziehungsweise externen Beträge zusammen mit der Gemeinschaftsfassung nachvollziehbar fest.
- [ ] Ein Nachdruck eines bestehenden Ausgabestands erklärt dessen alte Zahlen nicht mit heute geänderten Mengen; eine Berichtigung erzeugt einen nachvollziehbaren neuen Stand.
- [ ] MEA erscheint ausschließlich bei tatsächlich so verteilten Positionen; frühere tatsächliche MEA-Grundlagen werden nicht versteckt.
- [ ] Vereinbarte und tatsächlich geleistete Vorauszahlungen sind unterscheidbar; der Saldo stimmt mit den ausgewiesenen Positionen überein, ohne doppelte Heizkosten.
- [ ] Absender ist der vermietende Eigentümer, Empfänger der Mieter des Nutzungszeitraums; es erscheinen keine fremden persönlichen Nutzungsangaben.
- [ ] Fehlende oder widersprüchliche Nutzungsmengen sowie unklare externe Beträge verhindern die endgültige Ausgabe auch bei direktem Aufruf.
- [ ] Die Umsetzung nutzt das vorhandene Fassungs-/Nachweisprinzip statt einer unabhängigen Dokumentplattform; tatsächliche mehrseitige PDFs mit langen Angaben werden visuell geprüft.

## Abgrenzung

Gemeinschaftsfassung und zusätzliche Nutzungsangaben gemeinsam nachweisen. Keine zweite umfangreiche Dokumentplattform und keine neue PDF-Art; das Eigentümerlayout aus 13 ist kein funktionaler Blocker.

Die erforderlichen Änderungen werden über alle jeweils betroffenen
Schichten vollständig integriert und geprüft. Soweit Schemaänderungen
nötig sind, erfolgen sie additiv; bereits veröffentlichte Migrationen und
alte Fassungen werden nicht verändert. Bestehende Dokumentausgaben dürfen
während der Umstellung keinen falschen Rechenweg oder unzutreffenden
Maßstab behaupten.

## Prüfung

VermietungAnwendung mit echter Gemeinschaftsfassung verwenden. Verbrauch, externe Beträge, Vorauszahlungsart, Adressaten, unvollständige Entwürfe und Nachdruck nach einer späteren Mengenänderung prüfen; anschließend echte PDFs rendern.

## Bezug zur Spezifikation

User Stories: 55, 56, 58, 59, 63.

Maßgeblich ist die bestätigte Spezifikation „Jahreserfassung, vollständige
Verteilung und nachvollziehbare Abrechnungen“. Die fachlichen Grenzen und
bestehenden öffentlichen Testzugänge bleiben erhalten.

## Comments

**01.12.2026 – Sichtprüfung des Bestands:** Beide gespeicherten
Betriebskosten-Beispiele wurden als je zweiseitiges PDF vollständig
gerendert geprüft. Keine sichtbaren Überlagerungen oder abgeschnittenen
Abschlussbeträge. Die Salden 805 Euro beziehungsweise 1.165 Euro
Nachzahlung stimmen mit den gedruckten Zahlen überein. Die Art der
Vorauszahlung ist tatsächlich unterscheidbar. Hausgesamtkosten und das
numerische Verhältnis Haus zu Einheit fehlen; Seitenzahlen fehlen
ebenfalls. Die mögliche doppelte Heizkostenübernahme wird durch diese
Beispiele nicht ausgelöst und benötigt den eigenen Regressionstest.
Neue Ausgaben und unveränderliche Nachdrucke sind damit noch nicht geprüft.

