# 05: Rollout: Verteilung-Seite (Umlagegewichte, Periode)

**What to build:** Dieselbe Speichern-Sperre aus Ticket 01 wird auf die beiden Bearbeitungsfenster
der Verteilung-Seite angewendet: Umlagegewichte ändern und das dortige Periode-Formular. Aus Sicht
der verwaltenden Person: ein Doppelklick auf „Speichern" in einem dieser beiden Fenster erzeugt nur
eine Änderung, mit demselben Ladezeichen- und Knopftext-Verhalten wie im Buchungsformular.

**Blocked by:** 01

**Status:** resolved

- [x] Doppelklick auf „Speichern" bei den Umlagegewichten erzeugt nur eine Änderung.
- [x] Doppelklick auf „Speichern" im Periode-Formular der Verteilung erzeugt nur eine Änderung.
- [x] Beide Fenster zeigen Ladezeichen, „Speichert …"-Knopftext und gesperrtes
      „Abbrechen"/„Schließen" während der Anfrage, wie in Ticket 01 festgelegt.
- [x] Ein einzelner normaler Klick verhält sich wie vor dieser Änderung.
- [x] `npm run typecheck` und `npm test` sind grün.
