# 14 — Mietverhältnisse

**What to build:** Der Einstieg in den Kontext **Vermietung**. Die verwaltende Person erfasst je Einheit die Mietverhältnisse: Mieter mit Name und Anschrift, Beginn, Ende, Personenzahl, die getrennten Vorauszahlungen für Betriebskosten und Heizkosten, sowie die Kaltmiete als reines Stammdatum.

Mehrere aufeinanderfolgende Mietverhältnisse einer Einheit innerhalb einer Wirtschaftsperiode müssen möglich sein — der Mieterwechsel im laufenden Jahr ist der Fall, an dem die spätere Abrechnung interessant wird.

Dies geschieht **für alle vermieteten Einheiten**, nicht nur für die eigene (ADR-0003). Damit enthält das System personenbezogene Daten Dritter; das ist der tragende Grund für den ausschließlich lokalen Betrieb.

Der Kontext Vermietung liest von der Gemeinschaft, schreibt nie zurück (ADR-0002). Die Gemeinschaft kennt weder Mieter noch Mietverhältnisse.

**Nicht** Teil dieses Tickets: Mietzahlungen, Forderungen, Kaution, Mieterhöhungen, Kündigungen, Staffel- oder Indexmiete.

**Blocked by:** 02

**Status:** ready-for-agent

- [ ] Es existiert die Anwendungsschnittstelle des Kontexts Vermietung als eigener Testeinstieg (Seam B)
- [ ] Mietverhältnisse sind je Einheit mit Mieter, Beginn, Ende, Personenzahl, beiden Vorauszahlungen und Kaltmiete erfass-, änder- und beendbar
- [ ] Mehrere aufeinanderfolgende Mietverhältnisse je Einheit und Periode sind möglich
- [ ] Sich überlappende Mietverhältnisse derselben Einheit werden erkannt und angezeigt
- [ ] Nicht jede Einheit muss ein Mietverhältnis haben
- [ ] Die Mietverhältnisse einer Einheit und Periode sind auflistbar
- [ ] Im Kontext Gemeinschaft ist kein Mieter und kein Mietverhältnis sichtbar
