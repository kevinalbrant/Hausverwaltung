# Der Kontostand summiert drei Vorgangsarten, nicht eine Buchungstabelle

Ein Vorschuss war bisher keine Geldbewegung: er begründete die Abrechnungsspitze, zählte aber nicht auf den Kontostand. Dasselbe eingegangene Geld musste deshalb zweimal eingetippt werden — einmal als Vorschuss, einmal als Buchung —, und nichts hielt die beiden gegeneinander. Wer nur den Vorschuss erfasste, bekam eine richtige Abrechnungsspitze und eine zu niedrige Vermögensübersicht, ohne dass es auffiel. Der Vorschuss trägt jetzt ein Bankkonto und geht wie die Umbuchung in den Kontostand ein: der Stand eines Bankkontos ist die Summe seiner **Buchungen, Umbuchungen und Vorschüsse**.

## Considered Options

Die naheliegende Alternative war, den Vorschuss eine Buchung *erzeugen* zu lassen. Sie scheitert daran, dass eine Buchung eine Kostenart tragen muss. Ein Vorschuss ist kein Aufwand; es hätte eine Kunst-Kostenart „Vorschüsse" gebraucht, die in jeder Kostenartenliste und jeder Gesamtaufstellung mitliefe und dort mit 0,00 € stünde. Vor allem aber trüge sie ein Umlage-Merkmal — die Stelle, die die Spezifikation als stillste Fehlerquelle dieses Systems benennt. Ein falsch gesetztes Häkchen hätte die Vorschüsse ein zweites Mal auf die Eigentümer verteilt und dabei eine in sich stimmige, sachlich falsche Abrechnung erzeugt.

## Konsequenzen

- Der Vorschuss trägt weder Kostenart noch Umlagerelevanz und kann deshalb **strukturell** nicht in die Kostenverteilung geraten — dieselbe Eigenschaft, die die Umbuchung schon hat. Der Fehler ist unmöglich statt unwahrscheinlich.
- Das Bankkonto ist am Vorschuss Pflicht. Ohne es wäre er keine Geldbewegung, sondern wieder eine Behauptung daneben.
- Weil der Vorschuss eine Geldbewegung ist, hat er eine Gegenrichtung: die Erstattung eines Guthabens ist ein Vorschuss mit negativem Betrag. Die Nichtnegativitätsprüfung aus Ticket 06 entfällt.
- Der Kontostand ist an drei Stellen zu ändern, wenn eine vierte Vorgangsart hinzukäme. Das ist der Preis; er ist sichtbar und wird bei drei Summanden in Kauf genommen.
- Wer den Vorschuss künftig doch als Buchung führen will, braucht eine Migration und muss zuerst das Kostenart-Problem lösen.
