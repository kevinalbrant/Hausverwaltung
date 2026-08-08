# 04 — Bankkonten und Buchungen

**What to build:** Die verwaltende Person legt die Bankkonten der Gemeinschaft an und gibt jedem einen Zweck — Bewirtschaftung oder Erhaltungsrücklage. Anschließend erfasst sie Buchungen: Datum, Betrag, Bankkonto, Kostenart, Text. Sie kann Buchungen korrigieren und löschen, und sie kann sich alle Buchungen einer Zeitspanne nach Kostenart oder Bankkonto gefiltert ansehen, um vor einer Abrechnung zu prüfen, ob etwas fehlt.

Jede Buchung trägt ein Merkmal, ob sie in die Verteilung auf die Einheiten eingeht. Der Zweck des Bankkontos **belegt es vor** — eine Buchung auf dem Rücklagenkonto ist standardmäßig nicht umlagerelevant — aber das Merkmal ist am Buchungsdatensatz gespeichert und dort frei überschreibbar. Die Vorbelegung wirkt beim Erfassen, nicht als dauerhafte Ableitung.

Alle Beträge sind Ganzzahlen in Cent; Gleitkommazahlen kommen weder in der Speicherung noch in der Rechnung vor.

**Blocked by:** 03

**Status:** ready-for-human

- [x] Bankkonten sind mit Bezeichnung und Zweck anleg- und auflistbar; mehrere Konten sind möglich
- [x] Buchungen sind mit Datum, Betrag, Bankkonto, Kostenart und Text erfass-, änder- und löschbar
- [x] Das Umlage-Merkmal einer neuen Buchung ist aus dem Zweck des gewählten Bankkontos vorbelegt
- [x] Das Umlage-Merkmal ist je Buchung überschreibbar und bleibt beim späteren Ändern des Kontozwecks unverändert
- [x] Buchungen sind nach Zeitraum, Kostenart und Bankkonto filterbar
- [x] Beträge werden durchgängig als Ganzzahlen in Cent gespeichert und verarbeitet
- [x] Der Kontostand je Bankkonto ergibt sich aus den Buchungen und ist abfragbar
