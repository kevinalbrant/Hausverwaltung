# 15 — Heizkostenbeträge

**What to build:** Die Heizkostenabrechnung kommt vom Ablesedienst als fertiges Dokument mit Beträgen je Einheit — und bei einem Mieterwechsel bereits auf Vor- und Nachnutzer aufgeteilt. Die verwaltende Person überträgt diese Beträge von Hand ins System, je Einheit und Nutzungszeitraum.

Das System rechnet die Heizkostenverordnung **nicht** selbst nach: keine Zähler, keine Ablesungen, keine Gradtagszahlen, keine Aufteilung in Grund- und Verbrauchskosten. Woher der Betrag stammt, ist dem System gleichgültig — es übernimmt ihn.

**Blocked by:** 14

**Status:** ready-for-agent

- [ ] Heizkostenbeträge sind je Einheit und Wirtschaftsperiode erfass- und änderbar
- [ ] Bestehen mehrere Mietverhältnisse einer Einheit in der Periode, ist der Betrag je Nutzungszeitraum getrennt erfassbar
- [ ] Für eine Einheit ohne Mietverhältnis ist ein Heizkostenbetrag erfassbar, ohne dass eine Abrechnung entsteht
- [ ] Beträge sind Ganzzahlen in Cent
- [ ] Die erfassten Beträge sind je Periode in Summe und je Einheit einsehbar
