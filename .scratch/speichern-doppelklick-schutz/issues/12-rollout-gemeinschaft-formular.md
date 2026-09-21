# 12: Rollout: Gemeinschaft-Formular (Ganzseiten-Overlay)

**What to build:** Dieselbe Speichern-Sperre aus Ticket 01 wird auf das Gemeinschaft-Formular
angewendet — mit einer abweichenden Anzeige, da es kein Bearbeitungsfenster mit eigenem Abdunkeln
gibt: Statt eines Ladezeichens über einem Fensterinhalt erscheint ein eigenes Overlay über die
komplette sichtbare Seite inklusive Seitenleiste. Aus Sicht der verwaltenden Person: ein
Doppelklick auf „Speichern" der Gemeinschafts-Stammdaten erzeugt nur eine Änderung, mit einem
drehenden Ladezeichen, das die gesamte Seite überlagert, solange die Anfrage läuft.

**Blocked by:** 01

**Status:** resolved

- [x] Doppelklick auf „Speichern" im Gemeinschaft-Formular erzeugt nur eine Änderung.
- [x] Der Speichern-Knopf zeigt „Speichert …" und ist zusätzlich zur bestehenden
      Vollständigkeitsprüfung gesperrt, solange die Anfrage läuft.
- [x] Ein Overlay mit drehendem Ladezeichen legt sich über die komplette sichtbare Seite
      (inklusive Seitenleiste), solange die Anfrage läuft.
- [x] Nach einer Ablehnung ist die Sperre sofort wieder aufgehoben und die bestehende
      Fehlermeldung erscheint unverändert.
- [x] Ein einzelner normaler Klick verhält sich wie vor dieser Änderung.
- [x] `npm run typecheck` und `npm test` sind grün.
