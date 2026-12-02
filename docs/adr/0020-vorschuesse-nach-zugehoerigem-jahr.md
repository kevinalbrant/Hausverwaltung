# Vorschüsse werden ihrem zugehörigen Jahr zugeordnet

Entscheidung aus dem Entwurfsgespräch vom 01.12.2026 (Q18), umgesetzt mit
Ticket 07: Tatsächlich eingegangene Vorschüsse werden dem Jahr
zugeordnet, für das sie bestimmt sind. Ein im Januar 2026 eingegangener
Dezembervorschuss für 2025 zählt damit zur Kostenabrechnung 2025. Dies
ergänzt die [Zuordnung der Kosten zum fachlichen Jahr](./0018-kosten-nach-fachlichem-zuordnungsjahr.md)
und ersetzt für diese Auswertung die ausschließliche Jahreszuordnung
anhand des Zahlungstags.

Die Zugehörigkeit zu einem Jahr ist keine Behauptung über den Zeitpunkt
des Bankeingangs. Der tatsächliche Zahlungstag bleibt optional und wird
weder aus dem Zuordnungsjahr noch aus einem Beschreibungstext abgeleitet.
[Jahreskontostände](./0019-bankkontostaende-laut-jahreskontoauszug.md)
werden separat laut Kontoauszug erfasst. Eine verspätete Erfassung darf
keine veröffentlichte Fassung still verändern; Änderungen an einer
abgeschlossenen Periode erfordern eine nachvollziehbare Berichtigung.
Erstattungen bereits festgestellter Guthaben dürfen ebenfalls keine
stille rückwirkende Neuberechnung abgeschlossener Ergebnisse auslösen.

Vorhandene Vorschüsse behalten bei der Migration ihren Betrag, Eigentümer,
Bankkonto und tatsächlichen Zahlungstag; ihre bisherige Zuordnung wird aus dem
bekannten Tagesjahr übernommen. Die Jahresübersicht, der Wirtschaftsplan und
die Jahresabrechnung lesen dieselbe gespeicherte Zuordnung. Der aus tatsächlich
erfassten Zahlungen berechnete Betrag heißt Zahlungssaldo.
