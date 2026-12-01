# Vorschüsse werden ihrem zugehörigen Jahr zugeordnet

Zielentscheidung aus dem Entwurfsgespräch vom 01.12.2026 (Q18), noch nicht
implementiert: Tatsächlich eingegangene Vorschüsse werden dem Jahr
zugeordnet, für das sie bestimmt sind. Ein im Januar 2026 eingegangener
Dezembervorschuss für 2025 zählt damit zur Kostenabrechnung 2025. Dies
ergänzt die [Zuordnung der Kosten zum fachlichen Jahr](./0018-kosten-nach-fachlichem-zuordnungsjahr.md)
und ersetzt für diese Auswertung die ausschließliche Jahreszuordnung
anhand des Zahlungstags.

Die Zugehörigkeit zu einem Jahr ist keine Behauptung über den Zeitpunkt
des Bankeingangs. [Jahreskontostände](./0019-bankkontostaende-laut-jahreskontoauszug.md)
werden separat laut Kontoauszug erfasst. Eine verspätete Erfassung darf
keine veröffentlichte Fassung still verändern; Änderungen an einer
abgeschlossenen Periode erfordern eine nachvollziehbare Berichtigung.
Erstattungen bereits festgestellter Guthaben dürfen ebenfalls keine
stille rückwirkende Neuberechnung abgeschlossener Ergebnisse auslösen.
