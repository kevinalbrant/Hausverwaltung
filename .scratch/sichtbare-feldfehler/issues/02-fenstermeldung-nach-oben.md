# 02: Fenstermeldung im Bearbeitungsfenster nach oben verschieben

**What to build:** Die Fehlermeldung, die ein Bearbeitungsfenster (z. B. „Neue Buchung", „Einheit
ändern") bei einer abgewiesenen Aktion zeigt, erscheint ab jetzt direkt unter dem Fenstertitel
statt unterhalb der Speichern/Abbrechen-Knöpfe. Das betrifft die gemeinsame Fenster-Komponente
und wirkt sich damit auf jedes Bearbeitungsfenster der Anwendung gleichzeitig aus — ohne dass
irgendeine Scroll-Logik nötig wird: die Meldung ist jetzt immer im sichtbaren Bereich, auch in
einem langen Fenster mit vielen Feldern.

**Blocked by:** None (can start immediately)

**Status:** ready-for-agent

- [ ] In jedem Bearbeitungsfenster erscheint eine Fehlermeldung direkt unter dem Titel, oberhalb
      der Formularfelder.
- [ ] Reproduziert mit dem Fenster „Neue Buchung": eine Buchung mit Datum in einer bereits
      abgeschlossenen Wirtschaftsperiode wird nach Klick auf „Speichern" sofort sichtbar
      abgelehnt, ohne dass im Fenster gescrollt werden muss.
- [ ] Reproduziert mit einem kürzeren Fenster (z. B. „Einheit ändern"): die Meldung erscheint
      weiterhin korrekt oben, das Verhalten ist für kurze wie lange Fenster identisch.
- [ ] Kein Bearbeitungsfenster der Anwendung zeigt die Meldung noch unterhalb der Knöpfe.
