# Wirtschaftsperioden bleiben live

Die verwaltende Person schließt eine Wirtschaftsperiode nicht mehr ab. Jahresabrechnung und Betriebskostenabrechnung werden bei jedem Abruf aus den aktuellen Erfassungen berechnet. Es gibt keine Periodensperre und keine neu erzeugte Gemeinschaftsfassung.

## Konsequenzen

- Rückwirkende Korrekturen an Buchungen, Schlüsseln, Eigentumszuordnungen oder Verbrauchsmengen ändern die Berechnung einer früheren Wirtschaftsperiode.
- Gemeinschafts- und Mieterdokumente werden aus dem aktuellen Ergebnis erzeugt. Ein erzeugter Mieterdokument-Ausgabestand bleibt weiterhin separat speicherbar und reproduzierbar.
- Bestehende Datensätze in den früheren Tabellen `fassung` und `oeffnung` werden bei der Umstellung nicht gelöscht, aber die Anwendung liest oder schreibt sie nicht mehr.
- ADR-0005 und ADR-0009 sind durch diese Entscheidung ersetzt.
