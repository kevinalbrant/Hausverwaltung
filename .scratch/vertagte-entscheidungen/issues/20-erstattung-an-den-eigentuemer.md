# 20 — Erstattung an den Eigentümer

**What to build:** Die Jahresabrechnung 2026 ergibt für eine Einheit ein Guthaben von 340 €, und die verwaltende Person überweist es im März 2027 zurück. Heute lässt sich das nirgends erfassen: Vorschüsse dürfen nicht negativ sein. Mit Ticket 19 wird daraus ein Loch im Kontostand — Geld verlässt das Konto der Gemeinschaft, und die Vermögensübersicht merkt es nicht.

Nach diesem Ticket erfasst sie die **Erstattung** als Vorschuss mit negativem Betrag. Sie mindert den Kontostand und geht in die Abrechnungsspitze ihrer Periode ein: wer im März 340 € zurückbekam und danach das Jahr über zahlt, hat 2027 um diesen Betrag weniger geleistet.

Die **Rückstandsanzeige** zählt sie dagegen nicht mit. Diese Anzeige gibt es allein, um Säumigkeit zu zeigen; ein Eigentümer, der sein Guthaben zurückbekommt und danach seinen vollen Vorschuss zahlt, hat nichts versäumt und darf dort nicht erscheinen. Die Fußzeile sagt, dass sie Erstattungen auslässt — sonst liest sich die Zahl als Widerspruch zur Abrechnungsspitze.

**Blocked by:** 19

**Status:** ready-for-agent

- [x] Ein Vorschuss mit negativem Betrag ist erfass- und änderbar
- [x] Eine Erstattung mindert den Stand ihres Bankkontos und die Vermögensübersicht
- [x] Eine Erstattung geht in die Abrechnungsspitze ihrer Periode ein
- [x] Sie verteilt sich nach ADR-0006 auf die Einheiten des Eigentümers, ohne eigene Fallunterscheidung
- [x] Die Rückstandsanzeige zählt nur Vorschüsse mit positivem Betrag
- [x] Die Rückstandsanzeige sagt in ihrer Fußzeile, dass sie Erstattungen auslässt
- [x] Ein Test an Seam A deckt ab: die Erstattung mindert den Kontostand, wirkt auf die Abrechnungsspitze, und die Rückstandsanzeige lässt sie aus, während die Abrechnungsspitze sie zählt

## Comments

Die Aufteilung auf die Einheiten braucht keine Änderung: die Verteilungsfunktion verteilt den Betrag ohne Vorzeichen und gibt es dem Ergebnis zurück. ADR-0006 gilt unverändert für die Gegenrichtung.

Verworfen wurde ein Merkmal am Datensatz, das die Erstattung von anderen negativen Vorschüssen unterscheidet — etwa einem irrtümlich zu viel überwiesenen und zurückgeschickten Betrag. Es verlangte von der verwaltenden Person eine Unterscheidung, die sie beim Erfassen treffen muss und deren Folgen sie nicht sieht: genau die Bauart der stillsten Fehlerquelle dieses Systems, und das für einen Fall, der praktisch nur in der Erstattungsvariante vorkommt. Die Rückstandsanzeige sieht deshalb bei jedem negativen Betrag weg.
