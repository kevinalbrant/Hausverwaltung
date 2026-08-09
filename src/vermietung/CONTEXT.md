# Vermietung

Rechnet für vermietende Eigentümer die umlagefähigen Kosten gegenüber deren Mietern ab. Bezieht die Beträge je Einheit aus der Gemeinschaft und verteilt sie weiter — sie ermittelt nie selbst aus Gesamtsummen.

Deckt ausschließlich die Abrechnung ab. Mietzahlungen, Forderungen, Kaution, Mieterhöhungen und Kündigungen sind nicht Gegenstand dieses Kontexts.

## Sprache

**Vermieter**:
Der Eigentümer einer Einheit in seiner Rolle gegenüber deren Mieter. Nicht jeder Eigentümer ist Vermieter.
_Vermeiden_: Landlord, Besitzer

**Mieter**:
Die Person, die eine Einheit aufgrund eines Mietverhältnisses bewohnt. Gegenüber der Gemeinschaft hat sie weder Rechte noch Pflichten. Sie steht im Mietverhältnis und nicht daneben: derselbe Name in einem zweiten Vertrag ist ein zweites Mietverhältnis und keine Fortsetzung des ersten.
_Vermeiden_: Bewohner, Nutzer, Partei

**Mietverhältnis**:
Die zeitlich begrenzte Überlassung einer Einheit von einem Vermieter an einen Mieter. Trägt Beginn, Ende, Personenzahl, Vorauszahlungen und die Kaltmiete als Stammdatum. Ein Ende von `null` heißt „läuft noch"; mehrere aufeinanderfolgende je Einheit und Periode sind der Regelfall.
_Vermeiden_: Mietvertrag (das ist das Dokument, nicht die Beziehung), Vertrag, Belegung

**Nutzungszeitraum**:
Der Teil einer Wirtschaftsperiode, in dem ein bestimmtes Mietverhältnis bestand — an der Periodengrenze abgeschnitten, mit beiden Tagen mitgezählt. Grundlage der tagesanteiligen Aufteilung bei Mieterwechsel.
_Vermeiden_: Belegungszeitraum, Mietdauer, Zeitscheibe

**Überschneidung**:
Zwei Mietverhältnisse derselben Einheit, die zugleich bestanden. Ein Erfassungsfehler — und trotzdem keine abgewiesene Eingabe: er wird angezeigt, damit er berichtigt werden kann, statt die zweite Eingabe zu verlieren, weil die erste ein falsches Datum trägt.
_Vermeiden_: Konflikt, Kollision, Doppelbelegung

**Vorauszahlung**:
Die laufende Zahlung eines Mieters auf die zu erwartenden Betriebs- und Heizkosten. Getrennt nach Betriebskosten und Heizkosten geführt, als **monatlicher** Betrag — so steht sie im Mietvertrag. Was in einer Periode zusammenkommt, folgt daraus und wird nicht daneben geführt.
_Vermeiden_: Nebenkostenvorauszahlung, Abschlag, Pauschale (eine Pauschale wird gerade nicht abgerechnet)

**Kaltmiete**:
Die monatliche Miete ohne Betriebs- und Heizkosten. Ein reines Stammdatum: sie geht in keine Abrechnung ein, weil Mietzahlungen nicht Gegenstand dieses Kontexts sind.
_Vermeiden_: Grundmiete, Nettomiete, Nettokaltmiete

**Umlagefähigkeit**:
Das Merkmal einer Kostenart, ob ein Vermieter die Kosten an seinen Mieter weitergeben darf. Nach Betriebskostenkatalog vorbelegt und überschreibbar. Es kommt mit dem **Einheitsbetrag** aus der Fassung und damit in dem Stand, in dem es beim Abschluss galt: wer eine Kostenart später anders einordnet, ändert keine herausgegebene Abrechnung. Was nicht umlagefähig ist, fehlt in der Abrechnung ganz — eine Zeile mit null Euro läse sich, als hätte man sie dem Mieter vorgehalten.
_Vermeiden_: Umlage (das ist die Verteilung selbst), Abwälzbarkeit

**Betriebskostenabrechnung**:
Die Abrechnung eines Vermieters gegenüber seinem Mieter über die umlagefähigen Kosten einer Wirtschaftsperiode. Entsteht erst nach Abschluss der Wirtschaftsperiode — vorher gibt es keine Zahlen, sondern nur, was bisher erfasst ist. Sie trägt deshalb die **Fassung**, aus der ihre Einheitsbeträge stammen. Je Mietverhältnis eine: bei einem Mieterwechsel wird dieselbe Einheit zweimal abgerechnet, für zwei Zeiträume und gegenüber zwei Mietern. Als **Dokument** kommt sie vom Vermieter und nicht von der Gemeinschaft (ADR-0010) und entsteht nur vollständig: solange der **Heizkostenbetrag** des Nutzungszeitraums fehlt, gibt es am Bildschirm eine Abrechnung, aber kein Blatt — dort wäre der fehlende Betrag nicht zu sehen, und der Saldo verschwiege den halben Aufwand.
_Vermeiden_: Nebenkostenabrechnung, Mieterabrechnung, Jahresabrechnung (das ist die Abrechnung gegenüber Eigentümern)

**Maßstab**:
Wonach der Anteil eines Mieters zustande kam — die Angabe, die je Position in seiner Abrechnung steht. Sie hat **zwei** Teile, weil die Verteilung kaskadiert ist (ADR-0002): der **Umlageschlüssel** der Gemeinschaft sagt, wie aus deren Aufwand der **Einheitsbetrag** wurde, und er unterscheidet sich je Kostenart; die Tage des Nutzungszeitraums gegen die Tage der Periode — „181 von 365 Tagen" — sagen, welcher Teil davon in die Zeit dieses Mieters fällt. Der Umlageschlüssel wird dabei nur benannt und nicht angewandt: verteilt hat ihn die Gemeinschaft, und er kommt mit dem Einheitsbetrag aus der Fassung.
_Vermeiden_: Verteilerschlüssel, Quote, Zeitanteil (das ist nur der zweite Teil)

**Einheitsbetrag**:
Was die Gemeinschaft in einer abgeschlossenen Periode an einer Kostenart auf eine Einheit verteilt hat — die eine Zahl, aus der ein Mieteranteil hervorgeht. Sie wird gelesen und nicht nachgerechnet: derselbe Betrag steht in der Einzelabrechnung derselben Fassung, und daran lassen sich die beiden Abrechnungen gegeneinander prüfen (ADR-0002). Aus einer Gesamtsumme der Gemeinschaft wird nie gerechnet; sie fließt gar nicht erst über die Grenze.
_Vermeiden_: Gesamtbetrag, Kostenanteil der Wohnung, Umlagebetrag

**Mieteranteil**:
Der Teil des **Einheitsbetrags**, der auf einen Nutzungszeitraum entfällt — tagesanteilig, mit derselben Verteilungsfunktion, mit der die Gemeinschaft auf die Einheiten verteilt. Gewichte sind die Tage **aller** Nutzungen der Einheit, die Tage ohne Mietverhältnis eingeschlossen: sie fallen dem Eigentümer zu, und wären sie kein Gewicht, trüge ein halbes Jahr lang anwesender Mieter die Kosten des ganzen Jahres.
_Vermeiden_: Umlage, Zeitanteil, Mietanteil

**Saldo**:
Was am Ende einer Betriebskostenabrechnung steht: Vorauszahlungen und Kosten zusammengenommen. Negativ heißt Nachzahlung, positiv Guthaben — dasselbe Vorzeichen wie bei der Abrechnungsspitze der Gemeinschaft, damit dieselbe Zahl auf beiden Ebenen dasselbe bedeutet. Die **Vorauszahlung** eines Zeitraums wird dabei aus dem monatlichen Betrag abgeleitet und nicht aus erfassten Zahlungen: ein voller Monat zählt voll, ein angebrochener tagesanteilig, und Mietzahlungen sind nicht Gegenstand dieses Kontexts. Wer nicht gezahlt hat, erscheint hier deshalb als jemand, der gezahlt hat.
_Vermeiden_: Abrechnungsspitze (das ist dieselbe Größe gegenüber einem Eigentümer), Differenz, Nachforderung

**Heizkostenbetrag**:
Der für eine Einheit und einen Nutzungszeitraum extern ermittelte Heizkostenanteil, ganzzahlig in Cent und je Wirtschaftsperiode. Wird händisch erfasst; das System rechnet die Heizkostenverordnung nicht selbst nach. Er hängt an genau einer Nutzung: an einem Mietverhältnis oder — für die Tage ohne Mieter — an der Einheit selbst. Kein erfasster Betrag ist etwas anderes als ein Betrag von null: das eine ist eine fehlende Angabe, das andere eine des Ablesedienstes.
_Vermeiden_: Heizkostenabrechnung (das ist das Dokument des Ablesedienstes), Verbrauch, Zählerstand

**Nutzung**:
Wem ein Heizkostenbetrag zufällt: einem Mietverhältnis oder — für die Tage ohne Mieter — der Einheit selbst. Im Code `Heizkostenziel`. Der zugehörige `Heizkostenzeitraum` ist bewusst **kein** Nutzungszeitraum: für die Einheit zählt er nur die Tage der Lücken und deckt damit nicht jeden Tag zwischen seinem ersten und seinem letzten.
_Vermeiden_: Partei, Zuordnung, Bezugsobjekt

**Tage ohne Mietverhältnis**:
Der Teil einer Wirtschaftsperiode, in dem eine Einheit nicht vermietet war — die Nutzung durch den Eigentümer selbst. Liegt sie in mehreren Lücken, ist sie trotzdem **eine** Nutzung mit einem Betrag: der Ablesedienst weist dem Eigentümer eine Zahl aus und nicht eine je Lücke.
_Vermeiden_: Leerstand (die Einheit ist meist nicht leer, sondern selbst bewohnt), Eigennutzung
