# 17 — Betriebskostenabrechnung als PDF

**What to build:** Die verwaltende Person erzeugt je Mietverhältnis das Dokument, das der vermietende Eigentümer unverändert an seinen Mieter weitergeben kann: Aufstellung der umlagefähigen Kosten, der **verwendete Maßstab** je Position, die getrennt ausgewiesenen Heizkosten, die geleisteten Vorauszahlungen und der resultierende Saldo.

Der Maßstab gehört sichtbar ins Dokument — ein Mieter muss nachvollziehen können, wie sein Anteil zustande kam.

Nutzt dieselbe Ausgabestrecke wie Ticket 10: HTML und CSS, gedruckt durch einen Headless-Browser, mit Kopfdaten, Fußdaten und Anschreibentext aus den Stammdaten.

**Blocked by:** 10, 16

**Status:** ready-for-agent

- [ ] Je Mietverhältnis einer abgeschlossenen Periode ist eine Betriebskostenabrechnung als PDF erzeugbar
- [ ] Das Dokument nennt Mieter, Einheit und den abgerechneten Zeitraum
- [ ] Je Position sind Gesamtbetrag der Einheit, verwendeter Maßstab und Mieteranteil ausgewiesen
- [ ] Heizkosten sind getrennt von den übrigen Betriebskosten ausgewiesen
- [ ] Vorauszahlungen und Saldo stehen als Abschluss des Dokuments
- [ ] Bei mehreren Mietverhältnissen einer Einheit entsteht je Mietverhältnis ein eigenes Dokument mit dem jeweiligen Nutzungszeitraum
- [ ] Ein Snapshot des erzeugten HTML sichert Beträge, Adressat und Zeitraum ab
