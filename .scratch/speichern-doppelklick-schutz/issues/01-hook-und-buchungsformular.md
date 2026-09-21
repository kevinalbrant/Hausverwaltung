# 01: Speichern-Sperre: Hook + Buchungsformular

**What to build:** Eine wiederverwendbare Speichern-Sperr-Logik entsteht und wird im
Buchungsformular angewendet — dem im QA-Bericht
(`.scratch/qa-testauftrag/2026-09-20-abendtest-ungeschickte-nutzung.md`, Abschnitt 3)
reproduzierten Fall. Aus Sicht der verwaltenden Person: ein Doppelklick (oder zweimal Enter) auf
„Speichern" im Fenster „Neue Buchung" bzw. „Buchung ändern" erzeugt nur noch eine Buchung, nicht
zwei. Während die Anfrage läuft, zeigt der Knopftext „Speichert …", ein drehendes Ladezeichen legt
sich über den (bereits abgedunkelten) Fensterinhalt, und „Abbrechen"/„Schließen" sind für diese Zeit
ebenfalls wirkungslos. Nach einer Ablehnung (z. B. abgeschlossene Wirtschaftsperiode) hebt sich die
Sperre sofort wieder auf, sodass erneut versucht werden kann. Die Fenster-Komponente selbst bleibt
unverändert (siehe `docs/adr/0016-speichern-sperre-als-geteilter-hook-nicht-in-dialog.md`).

**Blocked by:** None (can start immediately)

**Status:** ready-for-agent

- [ ] Die Sperr-Logik ist als ein Stück wiederverwendbarer Code geschrieben, nicht spezifisch fürs
      Buchungsformular.
- [ ] Ein schneller Doppelklick auf „Speichern" im Buchungsformular erzeugt nur eine Buchung.
- [ ] Der Speichern-Knopf zeigt „Speichert …" und ist zusätzlich zur bestehenden
      Vollständigkeitsprüfung gesperrt, solange die Anfrage läuft.
- [ ] Ein drehendes Ladezeichen erscheint über dem Fensterinhalt, solange die Anfrage läuft.
- [ ] „Abbrechen" und „Schließen" (inkl. Escape) sind während der Anfrage wirkungslos.
- [ ] Nach einer Ablehnung ist die Sperre sofort wieder aufgehoben und die bestehende
      Fehlermeldung (siehe `sichtbare-feldfehler`) erscheint unverändert.
- [ ] Ein einzelner normaler Klick auf „Speichern" verhält sich wie vor dieser Änderung (Fenster
      schließt nach Erfolg).
- [ ] Die Fenster-Komponente (`Dialog`) ist unverändert.
- [ ] `npm run typecheck` und `npm test` sind grün.
