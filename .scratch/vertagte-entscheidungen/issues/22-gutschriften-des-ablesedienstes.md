# 22 — Gutschriften des Ablesedienstes

**What to build:** Der Ablesedienst schreibt gut — meist für eine Periode, die längst abgeschlossen ist. Heute lässt sich das nicht erfassen: Ticket 15 hat negative Heizkostenbeträge ausgeschlossen und dazu geschrieben, die Einschränkung sei „zurückzunehmen, sobald der Fall auftritt". Er ist aufgetreten.

Nach diesem Ticket ist ein negativer Heizkostenbetrag erfassbar. Er ist eine **vollwertige Angabe**: er zählt nicht zu den offenen Heizkosten und sperrt die PDF-Ausgabe nicht.

Beim Erfassen weist die Oberfläche darauf hin, dass die Korrektur der betroffenen Periode der sauberere Weg wäre — öffnen mit Begründung, berichtigen, neu abschließen, berichtigte Abrechnung verschicken. Sie **erzwingt** ihn nicht: für eine Gutschrift von zwölf Euro acht berichtigte Abrechnungen zu verschicken, ist unverhältnismäßig, und gesetzliche Regeln sind in diesem Modell Voreinstellungen und keine Invarianten.

**Blocked by:** None — can start immediately

**Status:** ready-for-agent

- [x] Ein negativer Heizkostenbetrag ist erfass- und änderbar
- [x] Er zählt nicht zu den offenen Heizkosten und sperrt die PDF-Ausgabe nicht
- [x] Er wirkt auf den Saldo der Betriebskostenabrechnung des betroffenen Mietverhältnisses
- [x] Die tagesanteilige Aufteilung behandelt ihn korrekt, ohne eigene Fallunterscheidung
- [x] Beim Erfassen eines negativen Betrags erscheint der Hinweis auf die Periodenkorrektur, ohne das Speichern zu verhindern
- [x] Ein Test an Seam B deckt ab: negativer Betrag als vollwertige Angabe, seine Wirkung auf den Saldo, und dass er nicht als offen zählt

## Comments

Die tagesanteilige Aufteilung braucht keine Änderung: sie benutzt dieselbe Verteilungsfunktion, die vorzeichenbehaftete Beträge seit Ticket 05 behandelt — verteilt wird der Betrag ohne Vorzeichen, das Ergebnis trägt es wieder.

Der Weg über das Öffnen der Periode ist der einzige, bei dem die Gutschrift den erreicht, dem sie zusteht: wohnt in der Wohnung inzwischen jemand anders, mindert ein negativer Betrag im Folgejahr die Kosten des falschen Mieters. Deshalb der Hinweis — und deshalb nur ein Hinweis.
