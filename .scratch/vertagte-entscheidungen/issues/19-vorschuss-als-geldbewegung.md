# 19 — Vorschuss trägt Bankkonto und zählt auf den Kontostand

**What to build:** Heute muss die verwaltende Person denselben Zahlungseingang zweimal eintippen — einmal als Vorschuss, damit die Abrechnungsspitze stimmt, und einmal als Buchung, damit die Vermögensübersicht ihn sieht. Nichts hält die beiden gegeneinander: wer nur den Vorschuss erfasst, bekommt eine richtige Abrechnungsspitze und ein zu niedrig ausgewiesenes Vermögen der Gemeinschaft, ohne dass es auffällt.

Nach diesem Ticket gibt sie beim Erfassen eines Vorschusses das **Bankkonto** an, auf dem das Geld einging, und der Vorschuss erhöht dessen Stand. Die zweite Eingabe entfällt.

Der Vorschuss erzeugt dabei **keine Buchung**: der Stand eines Bankkontos ist die Summe aus Buchungen, Umbuchungen und Vorschüssen. Er trägt weiterhin weder Kostenart noch Umlagerelevanz und kann deshalb strukturell nie in die Kostenverteilung geraten. Warum die naheliegende Alternative — eine erzeugte Buchung mit einer Kunst-Kostenart „Vorschüsse" — verworfen wurde, steht in **ADR-0011**.

**Blocked by:** None — can start immediately

**Status:** ready-for-agent

- [x] Ein Vorschuss trägt ein Bankkonto als Pflichtangabe; ohne wird er abgewiesen
- [x] Ein erfasster Vorschuss erhöht den Stand seines Bankkontos und die Vermögensübersicht
- [x] Ein Vorschuss trägt weiterhin keine Kostenart und kein Umlage-Merkmal
- [x] Das Bankkonto ist im Formular auswählbar und beim Ändern eines Vorschusses änderbar
- [x] Ein Vorschuss einer abgeschlossenen Periode bleibt unveränderlich, wie bisher
- [x] Die Migration legt die Spalte als `NOT NULL` an und weist den vorhandenen Datensätzen das erste Bankkonto zu
- [x] Ein Test an Seam A deckt ab: ein erfasster Vorschuss erhöht Kontostand und Vermögensübersicht; ein Vorschuss ohne Bankkonto wird abgewiesen

## Comments

Die Datenlage entschärft die Migration: die SQLite-Datei enthält zwei Vorschüsse aus Spieldaten. Sie wird es nicht bleiben, sobald echte Jahre erfasst sind — jeder vorhandene Vorschuss bräuchte dann ein Bankkonto, das jemand wissen muss. Das ist das Argument, dieses Ticket vor dem ersten echten Durchlauf zu machen.

Die Gegenrichtung — die Erstattung eines Guthabens — ist Ticket 20. Sie wird erst durch dieses Ticket sinnvoll: solange der Vorschuss keine Geldbewegung ist, fehlt einer Rückzahlung der Ort, an dem sie wirken könnte.
