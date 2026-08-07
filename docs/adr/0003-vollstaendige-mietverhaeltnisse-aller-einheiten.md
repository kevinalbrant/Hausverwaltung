# Mietverhältnisse werden für alle Einheiten geführt, nicht nur für die eigene

Die verwaltende Person besitzt selbst eine Einheit und verwaltet die Gemeinschaft ehrenamtlich. Trotzdem führt das System die Mietverhältnisse **aller** vermieteten Einheiten und erstellt die Betriebskostenabrechnungen auch für die übrigen vermietenden Eigentümer. Das war eine bewusste Entscheidung gegen die naheliegende Beschränkung auf die eigene Einheit.

## Konsequenzen

- Das System enthält personenbezogene Daten fremder Mieter, die niemand der verwaltenden Person vertraglich anvertraut hat. Das ist der Hauptgrund, warum die Anwendung ausschließlich lokal läuft (siehe ADR-0004) und keinen Fremdzugriff kennt.
- Eine fehlerhafte Betriebskostenabrechnung trifft das Verhältnis eines fremden Vermieters zu seinem Mieter — die Verantwortung reicht über die eigene Wohnung hinaus.
- Der Umfang bleibt bewusst auf die Abrechnung begrenzt: keine Mietzahlungen, keine Forderungsverfolgung, keine Kaution, keine Mieterhöhungen. Sobald fremdes Geld verwaltet würde, wäre es Mietverwaltung im Auftrag Dritter und nicht mehr dieses Projekt.
