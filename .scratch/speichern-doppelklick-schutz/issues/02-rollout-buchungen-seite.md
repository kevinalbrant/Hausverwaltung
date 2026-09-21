# 02: Rollout: Buchungen-Seite (Bankkonto, Umbuchung)

**What to build:** Dieselbe Speichern-Sperre aus Ticket 01 wird auf die übrigen beiden
Bearbeitungsfenster der Buchungen-Seite angewendet: Bankkonto anlegen/ändern und Umbuchung
erfassen/ändern. Aus Sicht der verwaltenden Person: ein Doppelklick auf „Speichern" in einem dieser
beiden Fenster erzeugt nur einen Datensatz, mit demselben Ladezeichen- und Knopftext-Verhalten wie
im Buchungsformular.

**Blocked by:** 01

**Status:** resolved

- [x] Doppelklick auf „Speichern" beim Bankkonto erzeugt nur einen Datensatz.
- [x] Doppelklick auf „Speichern" bei der Umbuchung erzeugt nur einen Datensatz.
- [x] Beide Fenster zeigen Ladezeichen, „Speichert …"-Knopftext und gesperrtes
      „Abbrechen"/„Schließen" während der Anfrage, wie in Ticket 01 festgelegt.
- [x] Ein einzelner normaler Klick verhält sich wie vor dieser Änderung.
- [x] `npm run typecheck` und `npm test` sind grün.
