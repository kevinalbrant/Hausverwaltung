# Gemeinschaft und Vermietung sind getrennte Kontexte

Das System rechnet auf zwei Ebenen ab: die Gemeinschaft gegenüber den Eigentümern, und die vermietenden Eigentümer gegenüber ihren Mietern. Beide verwenden dieselben Wörter für verschiedene Dinge — „umlagefähig" heißt einmal *auf Eigentümer verteilbar* und einmal *auf Mieter abwälzbar*, der Maßstab ist einmal der Miteigentumsanteil und einmal die Wohnfläche, der Zeitraum einmal starr das Kalenderjahr und einmal an ein Mietverhältnis gebunden. Wir modellieren sie deshalb als zwei Kontexte mit einer gerichteten Abhängigkeit statt als ein Modell mit Fallunterscheidungen.

## Konsequenzen

- Die Vermietung liest je Einheit und Wirtschaftsperiode die verteilten Kosten und schreibt nichts zurück. Die Gemeinschaft kennt weder Mieter noch Mietverhältnisse — personenbezogene Mieterdaten können nicht in die Jahresabrechnung geraten.
- Die Verteilung ist kaskadiert: die Gemeinschaft verteilt auf die Einheit, die Vermietung reicht den Einheitsbetrag weiter. Der Mieteranteil wird nie direkt aus der Gesamtsumme berechnet, damit sich beide Abrechnungen gegeneinander prüfen lassen.
- `Einheit` und `Wirtschaftsperiode` gehören der Gemeinschaft und werden von der Vermietung nur referenziert.
- Preis: manche Kostenart trägt Merkmale für beide Seiten, und ein Durchgriff über die Grenze ist bewusst umständlich.
