# 09: Rollout: Mietverhältnisse-Seite

**What to build:** Dieselbe Speichern-Sperre aus Ticket 01 wird auf das Bearbeitungsfenster für ein
Mietverhältnis sowie auf das (inline in die Seite eingebettete) zweite Bearbeitungsfenster dieser
Seite angewendet. Aus Sicht der verwaltenden Person: ein Doppelklick auf „Speichern" in einem
dieser beiden Fenster erzeugt nur eine Änderung, mit demselben Ladezeichen- und
Knopftext-Verhalten wie im Buchungsformular.

**Blocked by:** 01

**Status:** ready-for-agent

- [ ] Doppelklick auf „Speichern" bei einem Mietverhältnis erzeugt nur eine Änderung.
- [ ] Doppelklick auf „Speichern" im zweiten, inline eingebetteten Fenster dieser Seite erzeugt
      nur eine Änderung.
- [ ] Beide Fenster zeigen Ladezeichen, „Speichert …"-Knopftext und gesperrtes
      „Abbrechen"/„Schließen" während der Anfrage, wie in Ticket 01 festgelegt.
- [ ] Ein einzelner normaler Klick verhält sich wie vor dieser Änderung.
- [ ] `npm run typecheck` und `npm test` sind grün.
