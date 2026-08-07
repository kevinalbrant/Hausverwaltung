# 11 — Wirtschaftsplan und Soll/Ist

**What to build:** Die verwaltende Person erfasst für eine kommende Wirtschaftsperiode die geplanten Kosten je Kostenart. Daraus berechnet das System die Vorschüsse je Einheit — nach **denselben** Umlageschlüsseln, die später auch die Abrechnung verwendet, damit Planung und Abrechnung vergleichbar bleiben. Sie erzeugt den Wirtschaftsplan je Eigentümer als PDF und verschickt ihn.

Im Lauf des Jahres sieht sie, welcher Eigentümer gemessen am Plan im Rückstand ist — und erfährt es nicht erst am Jahresende. Es entsteht keine Sollstellung als Buchung: der Rückstand ist die Differenz zwischen geplantem Vorschuss und tatsächlich erfasstem Zahlungseingang (ADR-0001).

Kein Mahnwesen — der Rückstand wird angezeigt, nicht verfolgt.

**Blocked by:** 06, 10

**Status:** ready-for-agent

- [ ] Geplante Kosten sind je Kostenart und Wirtschaftsperiode erfass- und änderbar
- [ ] Der Vorschuss je Einheit wird aus den geplanten Kosten nach den Umlageschlüsseln derselben Periode berechnet
- [ ] Der Wirtschaftsplan ist je Eigentümer als PDF erzeugbar
- [ ] Eine Übersicht zeigt je Eigentümer den geplanten Vorschuss, die tatsächlich geleisteten Zahlungen und die Differenz
- [ ] Die Rückstandsanzeige ist jederzeit während der laufenden Periode abrufbar
- [ ] Die Summe der Vorschüsse aller Einheiten entspricht exakt der Summe der geplanten Kosten
