# 07: Rollout: Jahresabrechnung-Seite (Periode öffnen)

**What to build:** Dieselbe Speichern-Sperre aus Ticket 01 wird auf das Öffnungs-Fenster einer
abgeschlossenen Wirtschaftsperiode angewendet. Aus Sicht der verwaltenden Person: ein Doppelklick
auf „Periode öffnen" erzeugt nicht zwei Öffnungsvorgänge hintereinander (was sonst zwei Fassungen
statt einer neuen Fassung erzeugen könnte), mit demselben Ladezeichen- und Knopftext-Verhalten wie
im Buchungsformular.

**Blocked by:** 01

**Status:** ready-for-agent

- [ ] Doppelklick auf „Periode öffnen" löst die Öffnung nur einmal aus.
- [ ] Das Fenster zeigt Ladezeichen, „Speichert …"-Knopftext (oder passendes Äquivalent für diese
      Aktion) und gesperrtes „Abbrechen"/„Schließen" während der Anfrage, wie in Ticket 01
      festgelegt.
- [ ] Ein einzelner normaler Klick verhält sich wie vor dieser Änderung.
- [ ] `npm run typecheck` und `npm test` sind grün.
