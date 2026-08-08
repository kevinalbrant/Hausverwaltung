# 07 — Jahresabrechnung am Bildschirm

**What to build:** Der erste vollständige Nutzen des Werkzeugs. Die verwaltende Person ruft die Jahresabrechnung einer Wirtschaftsperiode auf und sieht drei Dinge:

1. eine **Gesamtaufstellung** — Kosten je Kostenart mit dem verwendeten Umlageschlüssel und der Gesamtsumme;
2. je Einheit eine **Einzelabrechnung** — die Anteile an jeder Kostenart, die in der Periode geleisteten Vorschüsse und die daraus resultierende Abrechnungsspitze, also Nachzahlung oder Guthaben;
3. eine **Vermögensübersicht** mit den Ständen aller Bankkonten.

Die Abrechnung beruht ausschließlich auf tatsächlichen Zu- und Abflüssen des Zeitraums (ADR-0001). Eine im Dezember bezahlte Rechnung für Januar gehört in das Jahr der Zahlung.

Noch ohne PDF und noch ohne Abschluss — das Ergebnis wird bei jedem Aufruf neu berechnet.

**Blocked by:** 05, 06

**Status:** resolved

- [x] Die Gesamtaufstellung zeigt je Kostenart die Summe, den verwendeten Umlageschlüssel und die Gesamtsumme der Periode
- [x] Je Einheit gibt es eine Einzelabrechnung mit den Anteilen je Kostenart
- [x] Die Einzelabrechnung weist die geleisteten Vorschüsse und die Abrechnungsspitze aus
- [x] Die Summe aller Einzelabrechnungen entspricht exakt der verteilten Gesamtsumme
- [x] Die Vermögensübersicht zeigt den Stand jedes Bankkontos
- [x] Buchungen außerhalb des Periodenzeitraums gehen nicht ein, auch wenn sie inhaltlich zur Periode gehören

## Comments

**Umgesetzt.** Neues Modul `jahresabrechnung.ts`, Seam A um `jahresabrechnung(jahr?)` erweitert, Oberfläche unter „Jahresabrechnung". Keine Migration — die Abrechnung wird bei jedem Aufruf gerechnet und nirgends gespeichert; sie einzufrieren ist Ticket 09.

Das Modul rechnet fast nichts selbst: die Verteilung kommt aus `verteilungsuebersicht`, die Zahlungen aus `vorschuesse`, die Kontostände aus `bankkonten`. Damit zeigt die Abrechnung dieselben Zahlen wie die Bereiche, aus denen sie stammen, statt eine zweite Rechnung zu sein, die von ihnen abweichen kann. Neu ist allein die Gegenüberstellung.

Entscheidungen, die das Ticket offen ließ:

- **Der Vorschuss eines Eigentümers teilt sich nach den Kosten seiner Einheiten** — die aus Ticket 06 übernommene Frage. Wonach die Zahlung verlangt wurde, danach wird sie angerechnet. Ohne gebuchte Kosten (im Januar der Regelfall) gilt der Miteigentumsanteil, nach dem der Wirtschaftsplan sie ohnehin bemisst. Steht als **ADR-0006** fest, weil es eine fachliche Regel ist und keine Rechentechnik.
- **Ein Vorschuss ohne zugehörige Einheit wird ausgewiesen, nicht verschwiegen.** Wer zahlt, ohne dass ihm eine Einheit gehört, ist ein Fehler in den Stammdaten; der Betrag steht als `nichtZugeordneteVorschuesseCent` sichtbar da. Vom Ticket nicht verlangt — aber die Alternative wäre gewesen, eingegangenes Geld stillschweigend aus der Abrechnung fallen zu lassen.
- **Die Vermögensübersicht ist auf den letzten Tag der Periode gerechnet,** nicht auf heute. Eine Abrechnung für 2026 zeigt den 31.12.2026. `bankkonten.liste` nimmt dafür einen Stichtag entgegen.
- **`kostenCent` und `verteiltCent` stehen nebeneinander.** Bleibt ein Posten unverteilt — etwa Personenzahl ohne erfasste Person —, weichen sie voneinander ab, und die Fußzeile zeigt beide. Die Abweichung ist die Nachricht.
- **Die Gesamtaufstellung führt die umlagerelevanten Kosten,** und die Fußzeile sagt das jetzt auch so. Eine aus der Erhaltungsrücklage bezahlte Ausgabe steht dort mit 0,00 €, in der Vermögensübersicht aber mit ihrem vollen Betrag; ohne den Zusatz läsen sich die beiden Tabellen als Widerspruch. (Aus dem Review.) Wie die Rücklage als eigener Posten erscheint, ist Ticket 08.
- **Zwei Tabellen statt einer für die Einzelabrechnungen.** Zuerst Kosten, Vorschüsse, Abrechnungsspitze; darunter die Anteile je Kostenart. In einer Tabelle stand es zuerst — sie wird mit jeder Kostenart um eine Spalte breiter, und im Browser geprüft schob sich ausgerechnet die Abrechnungsspitze als erste aus dem Bild.

**Aus dem Review nachgezogen:** die Fußzeilen-Beschriftung oben; `alsSpitze` heißt `alsAbrechnungsspitze` nach dem Begriff, den es formatiert; `spalte()` nimmt die Größe statt ihres Feldnamens als Zeichenkette; `summe()` stand in zwei Seiten wortgleich und steht jetzt in `anzeige.ts`; der Kommentar zur Aufteilung überzeichnete („das Verhältnis ist dasselbe") — er benennt jetzt die Ungenauigkeit bei einer Einheit, die netto im Plus steht. Ein Test verglich die Summe der Einzelabrechnungen mit `verteiltCent`, das selbst diese Summe ist, und prüfte damit nichts; er vergleicht jetzt gegen die Gesamtaufstellung. `CONTEXT.md` hat die drei neuen Begriffe **Gesamtaufstellung**, **Einzelabrechnung** und **Vermögensübersicht** bekommen.

**Offen für später:** die aus 05 und 06 mitgeschleppte Notiz zu `aendere`/`schliessen`/`hinweis` in fünf Seiten ist *nicht* fällig geworden — diese Seite liest nur und hat weder Formular noch Dialog. Sie bleibt ein eigenes Ticket vor der nächsten schreibenden Seite. Neu dazu: dass ein Vorschuss keine Buchung erzeugt, heißt, dass die Vermögensübersicht die Zahlungseingänge nur sieht, wenn sie zusätzlich als Buchung erfasst wurden. Das ist im Modell so gewollt, aber ein Eigentümer wird es doppelt eintippen — gehört geprüft, wenn Ticket 08 die Vermögensdarstellung ausbaut.
