# 16 — Betriebskostenabrechnung berechnen

**What to build:** Das rechnende Herz der Vermieterseite. Für ein Mietverhältnis einer abgeschlossenen Wirtschaftsperiode ermittelt das System, was der Mieter schuldet oder zurückbekommt.

Der Weg ist **kaskadiert** (ADR-0002): Die Gemeinschaft hat die Kosten bereits auf die Einheit verteilt; die Vermietung reicht diesen Einheitsbetrag weiter. Sie berechnet den Mieteranteil nie direkt aus der Gesamtsumme — nur so lassen sich Jahresabrechnung und Betriebskostenabrechnung gegeneinander prüfen.

Dieses Ticket baut die eine Leseschnittstelle von der Gemeinschaft zur Vermietung: die Kostenanteile einer Einheit für eine **abgeschlossene** Periode, aufgeschlüsselt nach Kostenart, mit deren Umlagefähigkeit. Mehr fließt nicht über die Grenze.

Bestanden in der Periode mehrere Mietverhältnisse, wird der Einheitsbetrag **tagesanteilig** auf die Nutzungszeiträume aufgeteilt — mit derselben Verteilungsfunktion wie in Ticket 05, mit Tagen als Gewichten, und damit mit derselben Zusicherung, dass die Summe exakt aufgeht.

**Blocked by:** 09, 15

**Status:** resolved

- [x] Die Gemeinschaft stellt die Kostenanteile je Einheit und abgeschlossener Periode nach Kostenart samt Umlagefähigkeit bereit
- [x] Ein Aufruf für eine offene Wirtschaftsperiode ist ein Fehler, kein leeres Ergebnis
- [x] Nur als umlagefähig markierte Kostenarten gehen in die Abrechnung ein; Erhaltungsaufwand, Verwaltungskosten und Zuführung zur Rücklage bleiben außen vor
- [x] Der Mieteranteil leitet sich aus dem Einheitsbetrag ab, nicht aus der Gesamtsumme
- [x] Bei mehreren Mietverhältnissen wird der Einheitsbetrag tagesanteilig auf die Nutzungszeiträume verteilt, und die Summe der Anteile entspricht exakt dem Einheitsbetrag
- [x] Die erfassten Heizkostenbeträge fließen je Nutzungszeitraum ein und werden getrennt von den übrigen Betriebskosten ausgewiesen
- [x] Die geleisteten Vorauszahlungen werden verrechnet und ergeben den Saldo je Mietverhältnis
- [x] Tests decken Jahresgrenzen, ein Schaltjahr und ein Mietverhältnis ab, das über den Periodenrand hinausreicht

## Comments

Die Zahlen kommen aus der **geltenden Fassung** und nicht aus einer zweiten Rechnung: der Einheitsbetrag der Betriebskostenabrechnung ist derselbe, der in der Einzelabrechnung steht, weil es dieselbe Zahl ist. Damit kommt auch die Umlagefähigkeit in dem Stand herüber, in dem sie beim Abschluss galt — eine später umgeordnete Kostenart ändert keine herausgegebene Abrechnung. Die Zuführung zur Erhaltungsrücklage fällt schon an der Grenze weg statt hinter ihr: sie hat keine Kostenart und damit keine Umlagefähigkeit.

Gewichte der tagesanteiligen Aufteilung sind die Tage **aller** Nutzungen der Einheit, die Tage ohne Mietverhältnis eingeschlossen. Sie kommen aus derselben Aufstellung, an der die Heizkostenbeträge hängen (Ticket 15), und nicht aus einer zweiten Rechnung. Ohne sie trüge ein halbes Jahr lang anwesender Mieter die Kosten des ganzen Jahres.

Die Verteilungsfunktion steht jetzt in `src/rechnen/` statt in der Gemeinschaft — wie die Formprüfung in `src/eingaben/` seit Ticket 14. Sie gehört keinem Kontext: dass beide Ebenen dieselbe Restcent-Zuteilung benutzen, ist die Zusicherung, um derentwillen es sie gibt, und aus der Gemeinschaft heraus wäre ihre Benutzung ein Durchgriff über die Grenze.

Zur Auswahl stehen nur **abgeschlossene** Perioden, und ohne Jahresangabe gilt die jüngste davon. Eine offene anzubieten hieße, eine Auswahl anzubieten, die als Fehlermeldung endet — der Fehler bleibt trotzdem, wer ausdrücklich nach einer offenen Periode fragt.

Die Vorauszahlung eines Zeitraums wird aus dem monatlichen Betrag abgeleitet und Monat für Monat gerechnet: ein Mieter zahlt monatlich, und wer ab dem 1. April wohnt, hat neun Vorauszahlungen geleistet und nicht 275/365 von zwölf. Nur der angebrochene Monat wird tagesanteilig geteilt. Jedes Mietverhältnis wird dabei **für sich** gerechnet — es ist ein eigener Vertrag mit einem eigenen Monatsbetrag und nicht der Anteil an einem gemeinsamen Topf. Die Summenzusicherung der Verteilung gilt hier deshalb nicht: teilen sich zwei Mietverhältnisse einen Monat auf den halben Cent genau, wird beiden aufgerundet, und zusammen ergibt sich ein Cent mehr als ein Monatsbetrag. Jede der beiden Abrechnungen ist für sich richtig gerundet, und keine darf zulasten der anderen abweichen; ein Test hält den Fall fest. Es bleibt ein **abgeleiteter** Betrag: erfasste Mietzahlungen gibt es in diesem System nicht, und wer nicht gezahlt hat, erscheint hier trotzdem als jemand, der gezahlt hat.

Über die Grenze gehen zwei Funktionen und nicht eine: die Kostenanteile und die Liste der abgeschlossenen Perioden. Die zweite trägt keine Zahlen, sondern beantwortet die Frage, für welche Jahre die erste überhaupt etwas hergibt — ohne sie ließe sich die Auswahl nur durch Probieren finden.

Neben der Abrechnung je Mietverhältnis, die die Spezifikation nennt, gibt es die Aufstellung aller Abrechnungen einer Periode. Ticket 17 braucht sie, um je Mietverhältnis ein Dokument zu erzeugen, und die Oberfläche, um sie überhaupt zu zeigen. Dass es diese Seite gibt, geht über die Häkchen dieses Tickets hinaus: die Kriterien nennen keine Anzeige. Sie steht trotzdem hier, weil eine Abrechnung, die niemand ansehen kann, bis Ticket 17 unbelegt bliebe — die Rechenregeln sind zu prüfen, bevor ein PDF daraus entsteht.

Ein fehlender Heizkostenbetrag ist `null` und nicht null Euro. Die Summen führen ihn als nichts, und `offeneHeizkosten` sagt daneben, wie oft — die Abrechnung des Ablesedienstes kommt fast immer nach dem Abschluss der Periode, und bis dahin ist die Abrechnung unvollständig, ohne danach auszusehen.
