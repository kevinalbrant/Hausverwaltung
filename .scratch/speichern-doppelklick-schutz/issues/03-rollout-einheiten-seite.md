# 03: Rollout: Einheiten-Seite (Einheit, Eigentümer, Eigentümerwechsel)

**What to build:** Dieselbe Speichern-Sperre aus Ticket 01 wird auf die drei Bearbeitungsfenster
der Einheiten-Seite angewendet: Einheit ändern, Eigentümer ändern, Eigentümerwechsel erfassen. Aus
Sicht der verwaltenden Person: ein Doppelklick auf „Speichern" in einem dieser drei Fenster erzeugt
nur einen Datensatz bzw. eine Änderung, mit demselben Ladezeichen- und Knopftext-Verhalten wie im
Buchungsformular.

**Blocked by:** 01

**Status:** resolved

- [x] Doppelklick auf „Speichern" bei einer Einheit erzeugt nur eine Änderung.
- [x] Doppelklick auf „Speichern" bei einem Eigentümer erzeugt nur eine Änderung.
- [x] Doppelklick auf „Speichern" bei einem Eigentümerwechsel erzeugt nur einen Wechsel.
- [x] Alle drei Fenster zeigen Ladezeichen, „Speichert …"-Knopftext und gesperrtes
      „Abbrechen"/„Schließen" während der Anfrage, wie in Ticket 01 festgelegt.
- [x] Ein einzelner normaler Klick verhält sich wie vor dieser Änderung.
- [x] `npm run typecheck` und `npm test` sind grün.
