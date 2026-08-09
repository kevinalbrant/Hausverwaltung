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
Das Merkmal einer Kostenart, ob ein Vermieter die Kosten an seinen Mieter weitergeben darf. Nach Betriebskostenkatalog vorbelegt und überschreibbar.
_Vermeiden_: Umlage (das ist die Verteilung selbst), Abwälzbarkeit

**Betriebskostenabrechnung**:
Die Abrechnung eines Vermieters gegenüber seinem Mieter über die umlagefähigen Kosten einer Wirtschaftsperiode. Entsteht erst nach Abschluss der Wirtschaftsperiode.
_Vermeiden_: Nebenkostenabrechnung, Mieterabrechnung, Jahresabrechnung (das ist die Abrechnung gegenüber Eigentümern)

**Heizkostenbetrag**:
Der für eine Einheit und einen Nutzungszeitraum extern ermittelte Heizkostenanteil, ganzzahlig in Cent und je Wirtschaftsperiode. Wird händisch erfasst; das System rechnet die Heizkostenverordnung nicht selbst nach. Er hängt an genau einer Nutzung: an einem Mietverhältnis oder — für die Tage ohne Mieter — an der Einheit selbst. Kein erfasster Betrag ist etwas anderes als ein Betrag von null: das eine ist eine fehlende Angabe, das andere eine des Ablesedienstes.
_Vermeiden_: Heizkostenabrechnung (das ist das Dokument des Ablesedienstes), Verbrauch, Zählerstand

**Nutzung**:
Wem ein Heizkostenbetrag zufällt: einem Mietverhältnis oder — für die Tage ohne Mieter — der Einheit selbst. Im Code `Heizkostenziel`. Der zugehörige `Heizkostenzeitraum` ist bewusst **kein** Nutzungszeitraum: für die Einheit zählt er nur die Tage der Lücken und deckt damit nicht jeden Tag zwischen seinem ersten und seinem letzten.
_Vermeiden_: Partei, Zuordnung, Bezugsobjekt

**Tage ohne Mietverhältnis**:
Der Teil einer Wirtschaftsperiode, in dem eine Einheit nicht vermietet war — die Nutzung durch den Eigentümer selbst. Liegt sie in mehreren Lücken, ist sie trotzdem **eine** Nutzung mit einem Betrag: der Ablesedienst weist dem Eigentümer eine Zahl aus und nicht eine je Lücke.
_Vermeiden_: Leerstand (die Einheit ist meist nicht leer, sondern selbst bewohnt), Eigennutzung
