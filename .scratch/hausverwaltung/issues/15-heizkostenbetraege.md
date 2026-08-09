# 15 — Heizkostenbeträge

**What to build:** Die Heizkostenabrechnung kommt vom Ablesedienst als fertiges Dokument mit Beträgen je Einheit — und bei einem Mieterwechsel bereits auf Vor- und Nachnutzer aufgeteilt. Die verwaltende Person überträgt diese Beträge von Hand ins System, je Einheit und Nutzungszeitraum.

Das System rechnet die Heizkostenverordnung **nicht** selbst nach: keine Zähler, keine Ablesungen, keine Gradtagszahlen, keine Aufteilung in Grund- und Verbrauchskosten. Woher der Betrag stammt, ist dem System gleichgültig — es übernimmt ihn.

**Blocked by:** 14

**Status:** resolved

- [x] Heizkostenbeträge sind je Einheit und Wirtschaftsperiode erfass- und änderbar
- [x] Bestehen mehrere Mietverhältnisse einer Einheit in der Periode, ist der Betrag je Nutzungszeitraum getrennt erfassbar
- [x] Für eine Einheit ohne Mietverhältnis ist ein Heizkostenbetrag erfassbar, ohne dass eine Abrechnung entsteht
- [x] Beträge sind Ganzzahlen in Cent
- [x] Die erfassten Beträge sind je Periode in Summe und je Einheit einsehbar

## Comments

Ein Heizkostenbetrag hängt an genau einer Nutzung: an einem Mietverhältnis oder — für die Tage ohne Mieter — an der Einheit selbst. Damit fällt der Fall „Einheit ohne Mietverhältnis" mit dem Fall „teilweise vermietete Einheit" zusammen: die Tage ohne Mietverhältnis sind ein Zeitraum, auch wenn sie in mehreren Lücken liegen. Der Ablesedienst weist dem Eigentümer eine Zahl aus und nicht eine je Lücke.

Ein Betrag von null ist eine Angabe, ein nicht erfasster Betrag ist keine — deshalb gibt es neben dem Erfassen ein Entfernen. Ticket 16 kann daran erkennen, wo noch etwas fehlt.

Ein Ziel, das die Periode nicht kennt, wird beim Erfassen abgewiesen statt still gespeichert: ein Betrag, den keine Aufstellung zeigt und keine Summe enthält, gälte sonst als erfasst, ohne es zu sein. Wird ein Mietverhältnis **nachträglich** verschoben, kann derselbe Zustand trotzdem entstehen — solche Beträge werden als `verwaisteBetraege` angezeigt und lassen sich entfernen, wie eine Überschneidung angezeigt und nicht verworfen wird. Das Entfernen prüft deshalb bewusst nicht, ob es den Zeitraum noch gibt.

Negative Beträge sind ausgeschlossen (`betrag_cent >= 0`), wie bei jedem Geldbetrag dieses Systems außer der Buchung. Eine Gutschrift des Ablesedienstes ließe sich damit nicht erfassen; das ist eine bewusste Einschränkung und kein Versehen — sie ist zurückzunehmen, sobald der Fall auftritt.
