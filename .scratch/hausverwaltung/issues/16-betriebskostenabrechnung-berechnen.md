# 16 — Betriebskostenabrechnung berechnen

**What to build:** Das rechnende Herz der Vermieterseite. Für ein Mietverhältnis einer abgeschlossenen Wirtschaftsperiode ermittelt das System, was der Mieter schuldet oder zurückbekommt.

Der Weg ist **kaskadiert** (ADR-0002): Die Gemeinschaft hat die Kosten bereits auf die Einheit verteilt; die Vermietung reicht diesen Einheitsbetrag weiter. Sie berechnet den Mieteranteil nie direkt aus der Gesamtsumme — nur so lassen sich Jahresabrechnung und Betriebskostenabrechnung gegeneinander prüfen.

Dieses Ticket baut die eine Leseschnittstelle von der Gemeinschaft zur Vermietung: die Kostenanteile einer Einheit für eine **abgeschlossene** Periode, aufgeschlüsselt nach Kostenart, mit deren Umlagefähigkeit. Mehr fließt nicht über die Grenze.

Bestanden in der Periode mehrere Mietverhältnisse, wird der Einheitsbetrag **tagesanteilig** auf die Nutzungszeiträume aufgeteilt — mit derselben Verteilungsfunktion wie in Ticket 05, mit Tagen als Gewichten, und damit mit derselben Zusicherung, dass die Summe exakt aufgeht.

**Blocked by:** 09, 15

**Status:** ready-for-agent

- [ ] Die Gemeinschaft stellt die Kostenanteile je Einheit und abgeschlossener Periode nach Kostenart samt Umlagefähigkeit bereit
- [ ] Ein Aufruf für eine offene Wirtschaftsperiode ist ein Fehler, kein leeres Ergebnis
- [ ] Nur als umlagefähig markierte Kostenarten gehen in die Abrechnung ein; Erhaltungsaufwand, Verwaltungskosten und Zuführung zur Rücklage bleiben außen vor
- [ ] Der Mieteranteil leitet sich aus dem Einheitsbetrag ab, nicht aus der Gesamtsumme
- [ ] Bei mehreren Mietverhältnissen wird der Einheitsbetrag tagesanteilig auf die Nutzungszeiträume verteilt, und die Summe der Anteile entspricht exakt dem Einheitsbetrag
- [ ] Die erfassten Heizkostenbeträge fließen je Nutzungszeitraum ein und werden getrennt von den übrigen Betriebskosten ausgewiesen
- [ ] Die geleisteten Vorauszahlungen werden verrechnet und ergeben den Saldo je Mietverhältnis
- [ ] Tests decken Jahresgrenzen, ein Schaltjahr und ein Mietverhältnis ab, das über den Periodenrand hinausreicht
