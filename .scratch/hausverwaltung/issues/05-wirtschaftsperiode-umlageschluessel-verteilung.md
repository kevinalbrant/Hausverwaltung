# 05 — Wirtschaftsperiode, Umlageschlüssel und Verteilung

**What to build:** Das rechnende Herz des Systems. Die verwaltende Person legt eine Wirtschaftsperiode an (das Kalenderjahr), bestimmt je Kostenart, nach welchem Schlüssel deren Kosten auf die Einheiten verteilt werden, und sieht das Ergebnis der Verteilung.

Zur Auswahl stehen Miteigentumsanteil (vorbelegt), Wohnfläche, Einheitenzahl, Personenzahl und feste Anteile je Einheit für Fälle, für die es keine berechenbare Regel gibt.

Der Umlageschlüssel ist ein Datensatz je Kostenart **und** Wirtschaftsperiode — kein Feld an der Kostenart. Das ist die Voraussetzung dafür, dass eine spätere Schlüsseländerung abgeschlossene Perioden nicht rückwirkend verändert.

Die Verteilung ist **eine** Funktion: Gesamtbetrag und Gewichte je Einheit hinein, Beträge je Einheit heraus. Die Zusicherung, dass die Summe der Ergebnisse exakt dem Eingangsbetrag entspricht, gehört in diese Funktion, nicht in ihre Aufrufer — spätere Tickets (tagesanteilige Mieteraufteilung) benutzen dieselbe Funktion und erben die Zusicherung damit.

**Blocked by:** 02, 04

**Status:** ready-for-agent

- [ ] Wirtschaftsperioden sind anleg- und auflistbar; eine Periode ist ein Kalenderjahr
- [ ] Je Kostenart und Periode ist ein Umlageschlüssel festlegbar, mit Miteigentumsanteil als Vorbelegung
- [ ] Die Schlüsseltypen Miteigentumsanteil, Wohnfläche, Einheitenzahl, Personenzahl und feste Anteile funktionieren
- [ ] Die Verteilung einer Periode ist je Kostenart und je Einheit einsehbar
- [ ] Die Summe der Einzelanteile entspricht exakt dem verteilten Gesamtbetrag — als Zusicherung in der Verteilungsfunktion, abgesichert durch Tests mit Beträgen, die nicht glatt aufgehen
- [ ] Rundungsreste werden nach dem Verfahren des größten Rests zugeteilt
- [ ] Bei Gleichstand der Reste entscheidet eine stabile Reihenfolge der Einheiten, sodass dasselbe Ergebnis reproduzierbar ist
- [ ] Buchungen ohne Umlage-Merkmal gehen nicht in die Verteilung ein
