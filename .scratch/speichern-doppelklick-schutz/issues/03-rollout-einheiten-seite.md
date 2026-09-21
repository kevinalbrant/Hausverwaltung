# 03: Rollout: Einheiten-Seite (Einheit, Eigentümer, Eigentümerwechsel)

**What to build:** Dieselbe Speichern-Sperre aus Ticket 01 wird auf die drei Bearbeitungsfenster
der Einheiten-Seite angewendet: Einheit ändern, Eigentümer ändern, Eigentümerwechsel erfassen. Aus
Sicht der verwaltenden Person: ein Doppelklick auf „Speichern" in einem dieser drei Fenster erzeugt
nur einen Datensatz bzw. eine Änderung, mit demselben Ladezeichen- und Knopftext-Verhalten wie im
Buchungsformular.

**Blocked by:** 01

**Status:** ready-for-agent

- [ ] Doppelklick auf „Speichern" bei einer Einheit erzeugt nur eine Änderung.
- [ ] Doppelklick auf „Speichern" bei einem Eigentümer erzeugt nur eine Änderung.
- [ ] Doppelklick auf „Speichern" bei einem Eigentümerwechsel erzeugt nur einen Wechsel.
- [ ] Alle drei Fenster zeigen Ladezeichen, „Speichert …"-Knopftext und gesperrtes
      „Abbrechen"/„Schließen" während der Anfrage, wie in Ticket 01 festgelegt.
- [ ] Ein einzelner normaler Klick verhält sich wie vor dieser Änderung.
- [ ] `npm run typecheck` und `npm test` sind grün.
