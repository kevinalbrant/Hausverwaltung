# Kosten werden einem fachlichen Jahr zugeordnet

Entscheidung aus dem Entwurfsgespräch vom 01.12.2026 (Q14), umgesetzt mit
Ticket 03: Die verwaltende Person erfasst das Jahr, dem eine Rechnung fachlich
zugehört. Eine Rechnung für 2025 wird in der Kostenabrechnung 2025
berücksichtigt, auch wenn sie erst 2026 bezahlt wurde. Die Jahreserfassung
kommt ohne verpflichtenden Zahlungstag und ohne wiederholte Jahresangabe in
einem Pflichttext aus.

Die bisherige, in [ADR-0001](./0001-jahresabrechnung-nach-zufluss-und-abfluss.md)
festgelegte ausschließliche Zuordnung nach Zahlungsdatum wird für die
Kostenabrechnung aufgegeben. Das ist eine Änderung des Buchungsmodells und
nicht lediglich der Anzeige: Kostenperiode und tatsächlicher Geldfluss
können auseinanderfallen. Ein Zuordnungsjahr darf keinen tatsächlichen
Zahlungstag oder einen abweichenden Bankkontostand behaupten. Die zugehörige
Bankfunktion ist inzwischen mit Q16 entschieden: Anfangs- und Endbestände
werden je Konto und Jahr unabhängig von den Jahreskosten vom Kontoauszug
übernommen, siehe
[ADR-0019](./0019-bankkontostaende-laut-jahreskontoauszug.md).

Vorhandene Buchungen übernehmen bei der Migration das bisherige Kalenderjahr
ihres Zahlungstags; vorhandene Beschreibungstexte werden nicht ausgewertet.
Der Zahlungstag bleibt erhalten. Abgeschlossene Fassungen werden nicht neu
berechnet und behalten ihre gespeicherten Zahlen.
