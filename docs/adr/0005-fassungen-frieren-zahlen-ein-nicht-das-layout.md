# Eine abgeschlossene Wirtschaftsperiode wird eingefroren, kann aber mit Begründung wieder geöffnet werden

**Superseded by [ADR-0023](./0023-wirtschaftsperioden-bleiben-live.md).** Retained below as historical context.

Der Abschluss einer Wirtschaftsperiode erzeugt eine fortlaufend nummerierte Fassung: die Zahlen, die verwendeten Umlageschlüssel und die erzeugten Dokumente sind danach unveränderlich. Ein Fehler wird nicht stillschweigend korrigiert — die Periode wird mit einem begründenden Kommentar wieder geöffnet und der erneute Abschluss erzeugt eine neue Fassung. Alte Fassungen bleiben lesbar, damit nachvollziehbar bleibt, welches der im Umlauf befindlichen Dokumente gilt.

## Konsequenzen

- Jedes erzeugte PDF trägt seine Fassungsnummer sichtbar. Ohne das ist die Fassungsverwaltung folgenlos.
- Die Fassung friert die **Zahlen** ein, nicht das Layout. Ein Nachdruck verwendet immer die aktuellen Kopf- und Fußdaten und die aktuelle Layoutstruktur — ein Nachdruck kann also anders aussehen als das Original in den Händen der Eigentümer. Bewusst in Kauf genommen, um keine Vorlagenversionierung zu bauen.
- Umlageschlüssel gehören zur Wirtschaftsperiode, nicht zur Kostenart allein. Eine Schlüsseländerung wirkt nie rückwirkend auf abgeschlossene Perioden.
