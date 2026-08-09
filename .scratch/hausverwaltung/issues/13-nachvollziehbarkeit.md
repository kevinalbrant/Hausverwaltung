# 13 — Nachvollziehbarkeit

**What to build:** Ein Eigentümer ruft an und fragt, warum die Position „Hausreinigung" dieses Jahr um 400 € höher ist. Die verwaltende Person klickt in der Abrechnung auf den Betrag und sieht die Buchungen, aus denen er entstanden ist — Datum, Text, Bankkonto. Sie sieht außerdem, welcher Umlageschlüssel in dieser abgeschlossenen Periode für diese Kostenart galt, und kann deshalb auch eine drei Jahre alte Abrechnung erklären.

Das ist die häufigste Frage im Betrieb des Werkzeugs überhaupt, und ohne diesen Weg endet jede Rückfrage in einer Tabellenkalkulation.

**Blocked by:** 09

**Status:** resolved

- [x] Von jedem Betrag der Gesamtaufstellung führt ein Weg zu den zugrundeliegenden Buchungen
- [x] Von jedem Betrag einer Einzelabrechnung führt ein Weg zur Kostenart und deren Buchungen
- [x] Der in einer abgeschlossenen Periode verwendete Umlageschlüssel ist je Kostenart einsehbar, samt der Gewichte je Einheit
- [x] Die Nachvollziehbarkeit funktioniert auch für ältere Fassungen und zeigt deren damalige Werte

## Comments

Umgesetzt als **Nachweis** je Posten (`src/gemeinschaft/nachweise.ts`, Begriff in `src/gemeinschaft/CONTEXT.md`): die Bewegungen, die den Betrag ergeben, und das Gewicht je Einheit.

Die Entscheidung, den Nachweis mit der Fassung einzufrieren statt ihn bei jeder Rückfrage neu zu sammeln, steht in ADR-0009 — live gesammelt erklärte eine ältere Fassung sonst ihre Zahlen mit den Buchungen einer jüngeren.

In der Oberfläche führen zwei Wege ins selbe Fenster: der Betrag in der Gesamtaufstellung und der Spaltenkopf in „Anteile je Kostenart".
