# 07 — Jahresabrechnung am Bildschirm

**What to build:** Der erste vollständige Nutzen des Werkzeugs. Die verwaltende Person ruft die Jahresabrechnung einer Wirtschaftsperiode auf und sieht drei Dinge:

1. eine **Gesamtaufstellung** — Kosten je Kostenart mit dem verwendeten Umlageschlüssel und der Gesamtsumme;
2. je Einheit eine **Einzelabrechnung** — die Anteile an jeder Kostenart, die in der Periode geleisteten Vorschüsse und die daraus resultierende Abrechnungsspitze, also Nachzahlung oder Guthaben;
3. eine **Vermögensübersicht** mit den Ständen aller Bankkonten.

Die Abrechnung beruht ausschließlich auf tatsächlichen Zu- und Abflüssen des Zeitraums (ADR-0001). Eine im Dezember bezahlte Rechnung für Januar gehört in das Jahr der Zahlung.

Noch ohne PDF und noch ohne Abschluss — das Ergebnis wird bei jedem Aufruf neu berechnet.

**Blocked by:** 05, 06

**Status:** ready-for-agent

- [ ] Die Gesamtaufstellung zeigt je Kostenart die Summe, den verwendeten Umlageschlüssel und die Gesamtsumme der Periode
- [ ] Je Einheit gibt es eine Einzelabrechnung mit den Anteilen je Kostenart
- [ ] Die Einzelabrechnung weist die geleisteten Vorschüsse und die Abrechnungsspitze aus
- [ ] Die Summe aller Einzelabrechnungen entspricht exakt der verteilten Gesamtsumme
- [ ] Die Vermögensübersicht zeigt den Stand jedes Bankkontos
- [ ] Buchungen außerhalb des Periodenzeitraums gehen nicht ein, auch wenn sie inhaltlich zur Periode gehören
