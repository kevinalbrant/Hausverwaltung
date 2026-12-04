# 09 — Abschluss und Fassungen

**What to build:** Die verwaltende Person schließt eine Wirtschaftsperiode ab. Damit werden deren Zahlen und Umlageschlüssel unveränderlich, und das berechnete Ergebnis wird als fortlaufend nummerierte **Fassung** gespeichert — nicht nur als Zeitstempel. Ein späterer Aufruf der Abrechnung rechnet nicht neu, sondern liest die gespeicherte Fassung.

Entdeckt sie danach einen Fehler, überschreibt sie nichts: sie **öffnet** die Periode mit einem begründenden Kommentar, korrigiert, und schließt erneut ab — das erzeugt die nächste Fassung. Alte Fassungen bleiben lesbar, damit sich beide Stände nebeneinanderlegen lassen und nachvollziehbar bleibt, welches der kursierenden Dokumente gilt.

Siehe ADR-0005. Die Fassung friert die **Zahlen** ein, nicht das Layout.

**Blocked by:** 07

**Status:** resolved

**Superseded:** The finalization workflow was later removed; see [ADR-0023](../../../docs/adr/0023-wirtschaftsperioden-bleiben-live.md). This issue records the former behavior, not a current requirement.

- [x] Eine Wirtschaftsperiode ist abschließbar; der Abschluss speichert das berechnete Ergebnis vollständig
- [x] Der Abschluss vergibt eine fortlaufende Fassungsnummer, beginnend bei 1
- [x] Buchungen, Vorschüsse und Umlageschlüssel einer abgeschlossenen Periode sind nicht mehr veränderbar
- [x] Eine abgeschlossene Periode ist mit einem Pflichtkommentar wieder öffenbar
- [x] Der erneute Abschluss erzeugt die nächste Fassungsnummer; die vorherige Fassung bleibt vollständig lesbar
- [x] Die Fassungshistorie einer Periode ist einsehbar, samt der Kommentare zu jedem Öffnen
- [x] Das Abrufen einer Fassung liefert die damals gespeicherten Zahlen, auch wenn sich Stammdaten inzwischen geändert haben
