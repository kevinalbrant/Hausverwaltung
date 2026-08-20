# 23 — Geleistete Vorauszahlung erfassen

**What to build:** Auf der Betriebskostenabrechnung steht „Ihre Vorauszahlungen auf die Betriebskosten" — eine Tatsachenbehauptung über eine Zahl, die aus dem monatlichen Betrag des Mietvertrags gerechnet ist. Hat der Mieter vier Monate nicht gezahlt, weist die Abrechnung trotzdem zwölf Monate aus, der Saldo fällt zu günstig aus, und der vermietende Eigentümer verschickt das Blatt unverändert — so ist es gedacht. Ticket 16 hat das benannt: „wer nicht gezahlt hat, erscheint hier trotzdem als jemand, der gezahlt hat."

Nach diesem Ticket ist die in einer Periode **tatsächlich geleistete** Vorauszahlung je Mietverhältnis erfassbar, getrennt nach Betriebs- und Heizkosten. Ohne erfassten Wert gilt weiterhin der abgeleitete — für pünktlich zahlende Mieter ändert sich nichts.

Und das Blatt sagt, welche der beiden Zahlen es ausweist: abgeleitet trägt es die Rechnung mit („Vereinbarte Vorauszahlungen, 12 × 145,00 €"), erfasst nennt es die Zahl als geleistete.

**Nicht** Teil dieses Tickets: ein Zahlungsjournal, ein Forderungssaldo, eine Mahnung. Ein Fehlbetrag wirkt auf den Saldo, wird aber **nicht** als eigene Zeile ausgewiesen — eine im Abrechnungsschreiben versteckte Forderung ginge unter und machte die Abrechnung angreifbar; der Vermieter mahnt getrennt.

**Blocked by:** 18

**Status:** ready-for-agent

- [x] Die geleistete Vorauszahlung ist je Mietverhältnis, Wirtschaftsperiode und Art (Betriebskosten / Heizkosten) als Jahressumme erfassbar
- [x] Sie ist wieder entfernbar; ein erfasster Wert von null ist etwas anderes als kein erfasster Wert
- [x] Ohne erfassten Wert gilt der abgeleitete, nach der unveränderten Regel aus Ticket 16
- [x] Ein Ziel, das die Periode nicht kennt, wird beim Erfassen abgewiesen; nach nachträglicher Verschiebung verwaiste Werte werden angezeigt und sind entfernbar
- [x] Das Blatt unterscheidet die beiden Wortlaute; beim abgeleiteten steht die Rechnung dahinter
- [x] Ein Fehlbetrag erscheint nicht als eigene Zeile
- [x] Am Bildschirm steht dieselbe Angabe wie auf dem Blatt
- [x] Die Übersicht der Abrechnungen einer Periode zeigt, für welche Mietverhältnisse ein Wert erfasst ist
- [x] Ein Test an Seam B deckt ab: erfasst schlägt abgeleitet; null erfasst gegen nicht erfasst; getrennt nach Art; Verhalten bei verschobenem Mietverhältnis
- [x] Der HTML-Schnappschuss deckt beide Wortlaute ab

## Comments

Die Bauart ist die des Heizkostenbetrags aus Ticket 15 — eine Zahl von außen, die entgegengenommen und nicht nachgerechnet wird — und sie erbt dessen Regeln, bis hin zum Unterschied zwischen „nicht erfasst" und „null erfasst".

Ein Feld am Mietverhältnis scheidet aus, weil ein Mietverhältnis mehrere Perioden überspannen kann; ein Datensatz je Monat wäre das Zahlungsjournal, das „Out of Scope" ausschließt. Die enge Ausnahme zu „keine Mietzahlungen" ist in `.scratch/hausverwaltung/spec.md` unter „Out of Scope" vermerkt, damit sie neben der Regel steht, die sie scheinbar verletzt.

Der Blocker ist Ticket 18 und nicht Ticket 22: dieses Ticket arbeitet an der Betriebskostenseite, die 18 auf den Formular-Haken umstellt. Mit den Gutschriften des Ablesedienstes hat es nichts zu tun — beide berühren die Betriebskostenabrechnung, aber an verschiedenen Stellen und ohne einander zu gaten.
