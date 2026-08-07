# 13 — Nachvollziehbarkeit

**What to build:** Ein Eigentümer ruft an und fragt, warum die Position „Hausreinigung" dieses Jahr um 400 € höher ist. Die verwaltende Person klickt in der Abrechnung auf den Betrag und sieht die Buchungen, aus denen er entstanden ist — Datum, Text, Bankkonto. Sie sieht außerdem, welcher Umlageschlüssel in dieser abgeschlossenen Periode für diese Kostenart galt, und kann deshalb auch eine drei Jahre alte Abrechnung erklären.

Das ist die häufigste Frage im Betrieb des Werkzeugs überhaupt, und ohne diesen Weg endet jede Rückfrage in einer Tabellenkalkulation.

**Blocked by:** 09

**Status:** ready-for-agent

- [ ] Von jedem Betrag der Gesamtaufstellung führt ein Weg zu den zugrundeliegenden Buchungen
- [ ] Von jedem Betrag einer Einzelabrechnung führt ein Weg zur Kostenart und deren Buchungen
- [ ] Der in einer abgeschlossenen Periode verwendete Umlageschlüssel ist je Kostenart einsehbar, samt der Gewichte je Einheit
- [ ] Die Nachvollziehbarkeit funktioniert auch für ältere Fassungen und zeigt deren damalige Werte
