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
Die zeitlich begrenzte Überlassung einer Einheit von einem Vermieter an einen Mieter. Trägt die für die Abrechnung nötigen Mieterangaben, Beginn, Ende und Vorauszahlungen. Personenzahl und Kaltmiete bleiben als optionale Bestandsangaben erhalten; die vereinfachte Eingabe erfasst sie nicht. Ein Ende von `null` heißt „läuft noch"; mehrere aufeinanderfolgende je Einheit und Periode sind der Regelfall.
_Vermeiden_: Mietvertrag (das ist das Dokument, nicht die Beziehung), Vertrag, Belegung

**Nutzungszeitraum**:
Der Teil einer Wirtschaftsperiode, in dem ein bestimmtes Mietverhältnis bestand — an der Periodengrenze abgeschnitten, mit beiden Tagen mitgezählt. Grundlage der tagesanteiligen Aufteilung nicht verbrauchsabhängiger Positionen bei Mieterwechsel.
_Vermeiden_: Belegungszeitraum, Mietdauer, Zeitscheibe

**Überschneidung**:
Zwei Mietverhältnisse derselben Einheit, die zugleich bestanden. Ein Erfassungsfehler — und trotzdem keine abgewiesene Eingabe: er wird angezeigt, damit er berichtigt werden kann, statt die zweite Eingabe zu verlieren, weil die erste ein falsches Datum trägt.
_Vermeiden_: Konflikt, Kollision, Doppelbelegung

**Vorauszahlung**:
Die laufende Zahlung eines Mieters auf die zu erwartenden Betriebs- und Heizkosten. Getrennt nach Betriebskosten und Heizkosten geführt, als **monatlicher** Betrag — so steht sie im Mietvertrag.

Sie hat zwei Gestalten, und die Abrechnung muss sagen, welche sie ausweist. Die **vereinbarte Vorauszahlung** folgt aus dem Monatsbetrag und dem Zeitraum; sie ist gerechnet und sagt, was geschuldet war. Die **geleistete Vorauszahlung** wird je Mietverhältnis, Wirtschaftsperiode und Art erfasst und sagt, was ankam. Ist keine erfasst, gilt die vereinbarte.
_Vermeiden_: Nebenkostenvorauszahlung, Abschlag, Pauschale (eine Pauschale wird gerade nicht abgerechnet)

**Geleistete Vorauszahlung**:
Die in einer Wirtschaftsperiode tatsächlich eingegangene Summe der **Vorauszahlungen** eines Mietverhältnisses, getrennt nach Betriebs- und Heizkosten. Eine Angabe von außen, wie der **Heizkostenbetrag**: das System nimmt sie entgegen und rechnet sie nicht nach. Kein erfasster Wert ist etwas anderes als null — das eine heißt „es gilt die vereinbarte", das andere „es kam nichts an".

Sie ist kein Zahlungsjournal: erfasst wird eine Jahressumme und keine einzelne Zahlung, und aus einem Fehlbetrag folgt hier keine Forderung. Er erscheint auf der Abrechnung nur darin, dass die ausgewiesene Zahl die geleistete ist und nicht die vereinbarte.
_Vermeiden_: Ist-Vorauszahlung, Zahlungseingang, Mietzahlung (die gibt es in diesem System nicht)

**Personenzahlvorschlag**:
Die Antwort der Vermietung auf die Frage, welche **Personenzahl** die Mietverhältnisse einer Einheit für eine Wirtschaftsperiode nahelegen. Eindeutig nur bei genau einem Mietverhältnis; bei mehreren nennt er die Zeiträume mit ihren Zahlen und schlägt nichts vor — welche Zahl fürs Jahr gilt, ist eine Entscheidung der verwaltenden Person und keine Rechnung (ADR-0012).

Er trägt keine Zahlen der Gemeinschaft und schreibt nichts dorthin. Er ist eine Auskunft; das Festlegen bleibt ein Befehl der Gemeinschaft.
_Vermeiden_: Personenzahl (das ist die der Gemeinschaft), Vorbelegung, Übernahme

**Kaltmiete**:
Die monatliche Miete ohne Betriebs- und Heizkosten. Ein erhaltenes Bestandsdatum, das die vereinfachte Eingabe nicht mehr erhebt und das in keine Abrechnung eingeht, weil Mietzahlungen nicht Gegenstand dieses Kontexts sind.
_Vermeiden_: Grundmiete, Nettomiete, Nettokaltmiete

**Umlagefähigkeit**:
Das Merkmal einer Kostenart, ob ein Vermieter die Kosten an seinen Mieter weitergeben darf. Nach Betriebskostenkatalog vorbelegt und überschreibbar. Es kommt mit dem **Einheitsbetrag** aus der Fassung und damit in dem Stand, in dem es beim Abschluss galt: wer eine Kostenart später anders einordnet, ändert keine herausgegebene Abrechnung. Was nicht umlagefähig ist, fehlt in der Abrechnung ganz — eine Zeile mit null Euro läse sich, als hätte man sie dem Mieter vorgehalten.
_Vermeiden_: Umlage (das ist die Verteilung selbst), Abwälzbarkeit

**Betriebskostenabrechnung**:
Die Abrechnung eines Vermieters gegenüber seinem Mieter über die umlagefähigen Kosten einer Wirtschaftsperiode. Entsteht erst nach Abschluss der Wirtschaftsperiode — vorher gibt es keine Jahresgrundlage für den Mieteranteil. Sie trägt deshalb die **Fassung**, aus der ihre Haus-Ausgangsbeträge, Schlüsselwerte und Einheitsbeträge stammen. Je Mietverhältnis eine: bei einem Mieterwechsel wird dieselbe Einheit zweimal abgerechnet, für zwei Zeiträume und gegenüber zwei Mietern. Nicht verbrauchsabhängige Positionen werden tagesanteilig verteilt; bei direkten Verbrauchskosten entsteht der Anteil aus der erfassten **Nutzungsmenge**. Eine vollständige **externe Eurobetragsaufteilung** ersetzt die zweite Verteilung nach Tagen oder Verbrauchsmengen für diese Kostenart und Nutzung. Fehlende, abweichende oder widersprüchliche Mengen und Beträge lassen die Abrechnung als Entwurf sichtbar und sperren ihr Dokument. Unzugeordnete alte **Heizkostenbeträge** sperren ein Dokument, wenn sie neben einer allgemeinen Heizkostenposition stehen könnten. Ein erzeugtes Dokument erhält zusätzlich einen **Ausgabestand**, der seine damaligen Zahlen und Maßstäbe für einen späteren Nachdruck bewahrt.
_Vermeiden_: Nebenkostenabrechnung, Mieterabrechnung, Jahresabrechnung (das ist die Abrechnung gegenüber Eigentümern)

**Ausgabestand**:
Die gespeicherten Abrechnungszahlen eines erzeugten Mieterdokuments. Er umfasst die verwendete **Fassung**, ihre Haus-Ausgangsbeträge und Schlüsselwerte sowie die Nutzungsmengen oder externen Beträge, aus denen der **Mieteranteil** entstand. Gleiche Zahlen behalten dieselbe Nummer; geänderte Zahlen erhalten eine neue. So kann ein früheres Dokument mit seinem damaligen Rechenergebnis erneut gedruckt werden, auch wenn Mengen oder Angaben später geändert wurden. Frühere Ausgabestände, in denen einzelne Grundlagen noch nicht gespeichert wurden, werden nicht mit heutigen Werten ergänzt. Der Ausgabestand bewahrt keine Druckgestaltung und keinen Drucktag; die **Fassung** der Gemeinschaft bleibt separat ausgewiesen.
_Vermeiden_: Fassung (das ist der abgeschlossene Stand der Gemeinschaft)

**Maßstab**:
Wonach der Anteil eines Mieters zustande kam — die Angabe, die je Position in seiner Abrechnung steht. Zuerst sagen der **Umlageschlüssel** und seine eingefrorenen Werte in der Gemeinschaftsfassung, wie aus deren Aufwand der **Einheitsbetrag** wurde; sie werden gezeigt und nicht erneut angewandt, denn der Einheitsbetrag ist das Ergebnis dieser Stufe (ADR-0002). Bei nicht verbrauchsabhängigen Positionen sagen die Tage dieses Nutzungszeitraums gegen die Tage aller Nutzungen der Einheit, welcher Teil auf den Mieter entfällt. Bei direkten Verbrauchskosten tragen die in der Gemeinschaftsfassung eingefrorene Jahresmenge der Einheit und die Gesamtmenge die erste Stufe; die **Nutzungsmenge** und die Summe aller Nutzungsmengen tragen die zweite. Eine explizite externe Eurobetragsaufteilung liefert den Betrag je Nutzung unmittelbar und ersetzt diese zweite Stufe. Die Mengen sind keine Zählerstände und keine vollständige externe Heizkostenberechnung.
_Vermeiden_: Verteilerschlüssel, Quote, Zeitanteil (das ist nur der zweite Teil)

**Einheitsbetrag**:
Was die Gemeinschaft in einer abgeschlossenen Periode an einer Kostenart auf eine Einheit verteilt hat — die Zahl, aus der ein Mieteranteil hervorgeht. Sie wird gelesen und nicht nachgerechnet: derselbe Betrag steht in der Einzelabrechnung derselben Fassung, und daran lassen sich die beiden Abrechnungen gegeneinander prüfen (ADR-0002). Der Haus-Ausgangsbetrag und die Schlüsselwerte reisen als Erklärung mit; der Mieteranteil wird trotzdem nie aus dem Haus-Ausgangsbetrag berechnet, sondern vom eingefrorenen Einheitsbetrag aus weiterverteilt.
_Vermeiden_: Gesamtbetrag, Kostenanteil der Wohnung, Umlagebetrag

**Mieteranteil**:
Der Teil des **Einheitsbetrags**, der einer Nutzung zufällt. Bei nicht verbrauchsabhängigen Positionen ist das der Tagesanteil, mit den Tagen **aller** Nutzungen der Einheit als Gewichten — auch die Tage ohne Mietverhältnis, die dem Eigentümer zufallen. Bei direkten Verbrauchskosten sind die erfassten **Nutzungsmengen** die Gewichte. Ihre Summe muss der eingefrorenen Jahresmenge der Einheit entsprechen; fehlende oder abweichende Mengen ergeben keinen endgültigen Anteil. Eine vollständige externe Eurobetragsaufteilung gibt den Betrag je Nutzung direkt vor; die Beträge einschließlich der Eigentümernutzung müssen zusammen genau dem negativen Einheitsbetrag entsprechen. Ohne diese Angabe wird der Einheitsbetrag mit derselben centgenauen Verteilungsfunktion geteilt, die auch die Gemeinschaft verwendet.
_Vermeiden_: Umlage, Zeitanteil, Mietanteil

**Nutzungsmenge**:
Die direkt verbrauchte Menge einer Nutzung einer Einheit bei einer bestimmten Verbrauchskostenart und Wirtschaftsperiode, in derselben Maßeinheit und Dezimalgenauigkeit wie der eingefrorene Jahresverbrauch der Einheit. Je Mietverhältnis wird eine Menge erfasst; Tage ohne Mietverhältnis bilden zusammen die Nutzung des Eigentümers und tragen eine eigene Menge. Die Menge wird nicht aus Tagen geschätzt. Erst wenn die Summe aller Nutzungsmengen der eingefrorenen Jahresmenge entspricht, wird der **Einheitsbetrag** im Verhältnis der Mengen weiterverteilt.
_Vermeiden_: Zählerstand, Verbrauchsanteil (das ist das berechnete Ergebnis), Tagesverbrauch

**Externe Eurobetragsaufteilung**:
Vollständige, centgenaue Beträge je Nutzung für eine umlagefähige Kostenart, Einheit und Wirtschaftsperiode, erfasst mit ihrer externen **Quelle**. Kosten stehen als positive und Gutschriften als negative Beträge in der Eingabe. Die Summe über alle Mietverhältnisse und die Nutzung des Eigentümers muss genau dem negativen Einheitsbetrag entsprechen. Sie ersetzt für diese Nutzung die zweite Aufteilung nach Tagen oder Verbrauchsmengen; sie wird nicht daraus hochgerechnet.
_Vermeiden_: Schätzung, Verbrauchsanteil, Heizkostenabrechnung

**Saldo**:
Was am Ende einer Betriebskostenabrechnung steht: Vorauszahlungen und Kosten zusammengenommen. Negativ heißt Nachzahlung, positiv Guthaben — dasselbe Vorzeichen wie beim Zahlungssaldo der Gemeinschaft. Die **Vorauszahlung** eines Zeitraums wird dabei aus dem monatlichen Betrag abgeleitet und nicht aus erfassten Zahlungen: ein voller Monat zählt voll, ein angebrochener tagesanteilig, und Mietzahlungen sind nicht Gegenstand dieses Kontexts. Wer nicht gezahlt hat, erscheint hier deshalb als jemand, der gezahlt hat.
_Vermeiden_: Abrechnungsspitze (das ist dieselbe Größe gegenüber einem Eigentümer), Differenz, Nachforderung

**Heizkostenbetrag**:
Der historisch getrennt erfasste, extern ermittelte Heizkostenanteil einer Einheit und eines Nutzungszeitraums, ganzzahlig in Cent und je Wirtschaftsperiode. Er bleibt mit seinem ursprünglichen Bezug prüfbar. Weil ihm die allgemeine Kostenposition fehlt, darf er neben einer allgemeinen Heizkostenposition nicht ohne ausdrückliche Zuordnung zusätzlich angesetzt werden. Für neue externe Beträge gilt die **externe Eurobetragsaufteilung**.

Er darf negativ sein: der Ablesedienst schreibt gut, meist für eine bereits abgeschlossene Periode. Ein negativer Betrag ist eine Angabe wie jede andere. Der alte Betrag wird erst nach ausdrücklicher Zuordnung einer allgemeinen Heizkostenposition einmalig übernommen.
_Vermeiden_: Heizkostenabrechnung (das ist das Dokument des Ablesedienstes), Verbrauch, Zählerstand

**Nutzung**:
Wem ein Betrag einer alten Heizkostenangabe, eine **Nutzungsmenge** oder ein Betrag der **externen Eurobetragsaufteilung** zufällt: einem Mietverhältnis oder — für die Tage ohne Mieter — der Einheit selbst. Die Nutzung des Eigentümers umfasst alle Lücken einer Periode als ein Ziel; ihre gezählten Tage können deshalb kürzer als der Abstand zwischen dem ersten und letzten Tag sein. Ein **Nutzungszeitraum** bezeichnet dagegen allein die zusammenhängende Zeit eines Mietverhältnisses.
_Vermeiden_: Partei, Zuordnung, Bezugsobjekt

**Tage ohne Mietverhältnis**:
Der Teil einer Wirtschaftsperiode, in dem eine Einheit nicht vermietet war — die Nutzung durch den Eigentümer selbst. Liegt sie in mehreren Lücken, ist sie trotzdem **eine** Nutzung mit einem eigenen alten Heizkostenbetrag, externen Eurobetrag oder einer eigenen Verbrauchsmenge.
_Vermeiden_: Leerstand (die Einheit ist meist nicht leer, sondern selbst bewohnt), Eigennutzung
