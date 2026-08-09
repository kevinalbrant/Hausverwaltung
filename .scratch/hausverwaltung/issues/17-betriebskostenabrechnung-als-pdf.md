# 17 — Betriebskostenabrechnung als PDF

**What to build:** Die verwaltende Person erzeugt je Mietverhältnis das Dokument, das der vermietende Eigentümer unverändert an seinen Mieter weitergeben kann: Aufstellung der umlagefähigen Kosten, der **verwendete Maßstab** je Position, die getrennt ausgewiesenen Heizkosten, die geleisteten Vorauszahlungen und der resultierende Saldo.

Der Maßstab gehört sichtbar ins Dokument — ein Mieter muss nachvollziehen können, wie sein Anteil zustande kam.

Nutzt dieselbe Ausgabestrecke wie Ticket 10: HTML und CSS, gedruckt durch einen Headless-Browser, mit Kopfdaten, Fußdaten und Anschreibentext aus den Stammdaten.

**Blocked by:** 10, 16

**Status:** resolved

- [x] Je Mietverhältnis einer abgeschlossenen Periode ist eine Betriebskostenabrechnung als PDF erzeugbar
- [x] Das Dokument nennt Mieter, Einheit und den abgerechneten Zeitraum
- [x] Je Position sind Gesamtbetrag der Einheit, verwendeter Maßstab und Mieteranteil ausgewiesen
- [x] Heizkosten sind getrennt von den übrigen Betriebskosten ausgewiesen
- [x] Vorauszahlungen und Saldo stehen als Abschluss des Dokuments
- [x] Bei mehreren Mietverhältnissen einer Einheit entsteht je Mietverhältnis ein eigenes Dokument mit dem jeweiligen Nutzungszeitraum
- [x] Ein Snapshot des erzeugten HTML sichert Beträge, Adressat und Zeitraum ab

## Comments

Der **Maßstab** hat zwei Teile, weil die Verteilung kaskadiert ist: der Umlageschlüssel der Gemeinschaft — „Wohnfläche", „Einheitenzahl" — sagt, wie aus deren Aufwand der Betrag dieser Wohnung wurde, und die Tage sagen, welcher Teil davon in die Zeit dieses Mieters fällt. Erst der zweite Teil allein stand hier; das war zu wenig. Ein Maßstab, der sich je Position nicht unterscheidet, erklärt bei einem ganzjährigen Mietverhältnis gar nichts („365 von 365 Tagen"), und die Angabe, die eine Betriebskostenabrechnung herkömmlich trägt, ist gerade der Verteilerschlüssel. Die Einzelabrechnung der Gemeinschaft führt dieselbe Spalte.

Dafür trägt die Leseschnittstelle den `Schluesseltyp` mit hinüber — angehängt an den Einheitskostenanteil, aus derselben Fassung wie die Umlagefähigkeit und damit in dem Stand, der beim Abschluss galt. Die Vermietung verteilt danach nichts; sie benennt ihn. Die Gesamtsumme der Gemeinschaft fließt weiterhin nicht über die Grenze: was der Mieter sieht, ist der Betrag seiner Wohnung, und wie der zustande kam, steht daneben als Wort und nicht als zweite Rechnung.

Der Nenner der Tage ist die Gewichtssumme der Verteilung und nicht die Länge des Jahres: der Maßstab nennt die Zahl, mit der tatsächlich geteilt wurde. Er reproduziert den ausgewiesenen Cent nicht immer bis auf die Stelle — die Verteilung teilt Restcent zu —, und das ist derselbe Vorbehalt, unter dem jede Anteilsangabe in diesem Programm steht.

Absender ist der **vermietende Eigentümer** und nicht die Gemeinschaft — ADR-0010. Ein Mieter steht zu ihr in keinem Verhältnis, und ihr Briefkopf behauptete eines. Kopfzeile, Fußzeile und Anschreiben kommen trotzdem aus den Stammdaten: gesetzt hat das Blatt die verwaltende Person, und unter ihrer Rückfrageadresse sind die Zahlen zu klären. Dafür trägt die Leseschnittstelle eine Funktion mehr, `dokumentangaben` — sie führt keine Zahlen. Der Anschreibentext ist ein eigener, dritter: er ist der einzige, der einen Mieter anspricht.

Ohne erfassten **Heizkostenbetrag** entsteht kein Dokument. Am Bildschirm darf die Abrechnung unvollständig dastehen — dort ist zu sehen, dass sie es ist, und `offeneHeizkosten` zählt daneben. Auf einem Blatt, das aus dem Haus geht, wäre der fehlende Betrag nicht zu erkennen, und der Saldo verschwiege den halben Aufwand. Wer nicht heizt, erfasst null Euro; das ist eine Angabe und keine fehlende. Die Oberfläche zeigt deshalb an dieser Stelle gar keinen Knopf, sondern den Satz, was zu tun ist.

Die Fassungsnummer steht auf dem Blatt wie auf jeder Jahresabrechnung (ADR-0005). Ein Mieter kann mit ihr nichts anfangen; sie unterscheidet aber zwei Abrechnungen desselben Zeitraums, und wenn eine Periode noch einmal geöffnet und neu abgeschlossen wird, ist sie das Einzige, woran sich das erkennen lässt.

Am Bildschirm steht jetzt dieselbe Spalte wie auf dem Blatt. Das geht über die Häkchen hinaus und ist trotzdem richtig: was der Mieter liest, soll die verwaltende Person vor sich sehen, bevor sie es verschickt — zwei Ansichten derselben Abrechnung wären zwei Gelegenheiten, dass eine von beiden etwas anderes sagt.
