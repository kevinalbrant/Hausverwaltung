# 06 — Vorschüsse erfassen

**What to build:** Die verwaltende Person erfasst, was die einzelnen Eigentümer im Lauf der Wirtschaftsperiode tatsächlich gezahlt haben — je Eigentümer mit Datum und Betrag. Ohne diese Angaben kann die Jahresabrechnung nur Kosten verteilen, aber keine Abrechnungsspitze ausweisen.

Erfasst wird ausschließlich der tatsächliche Zahlungseingang, passend zur Ist-Rechnung nach Zufluss und Abfluss (ADR-0001). Es entstehen keine Sollstellungen als Buchungen.

Kein Kontoauszugsimport und kein Mahnwesen — die Eingabe ist von Hand.

**Blocked by:** 05

**Status:** ready-for-agent

- [ ] Vorschüsse sind je Eigentümer mit Datum und Betrag erfass-, änder- und löschbar
- [ ] Vorschüsse einer Wirtschaftsperiode sind je Eigentümer und in Summe einsehbar
- [ ] Ein Vorschuss wird der Periode zugeordnet, in die sein Zahlungsdatum fällt
- [ ] Beträge sind Ganzzahlen in Cent
