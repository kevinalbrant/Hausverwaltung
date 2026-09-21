# 04: Rollout: Kostenarten-Seite

**What to build:** Dieselbe Speichern-Sperre aus Ticket 01 wird auf das Bearbeitungsfenster für
Kostenarten angewendet. Aus Sicht der verwaltenden Person: ein Doppelklick auf „Speichern" beim
Anlegen oder Ändern einer Kostenart erzeugt nur eine Änderung, mit demselben Ladezeichen- und
Knopftext-Verhalten wie im Buchungsformular.

**Blocked by:** 01

**Status:** ready-for-agent

- [ ] Doppelklick auf „Speichern" bei einer Kostenart erzeugt nur eine Änderung.
- [ ] Das Fenster zeigt Ladezeichen, „Speichert …"-Knopftext und gesperrtes
      „Abbrechen"/„Schließen" während der Anfrage, wie in Ticket 01 festgelegt.
- [ ] Ein einzelner normaler Klick verhält sich wie vor dieser Änderung.
- [ ] `npm run typecheck` und `npm test` sind grün.
