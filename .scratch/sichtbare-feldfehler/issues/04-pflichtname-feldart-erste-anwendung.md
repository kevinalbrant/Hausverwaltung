# 04: Pflichtname-Feldart, erste Anwendung auf Kostenart und Bankkonto

**What to build:** Das einzeilige Textfeld, das heute schon zwischen „Text" und „Datum"
unterscheidet, bekommt eine dritte Art für einen Pflichtnamen. Sie funktioniert wie die
bestehende Selbstprüfung des Zahlenfelds: Ist der eingegebene Wert nach dem Trimmen leer (geprüft
mit der in Ticket 01 bereitgestellten geteilten Funktion), färbt sich das Feld rot, zeigt direkt
darunter eine kurze, neu formulierte Meldung („Bitte einen Namen eintragen." o. ä. — nicht der
technische Servertext) und lässt sich als „nicht vollständig" erkennen. Demonstriert wird das an
den zwei Bearbeitungsfenstern, die einen leeren Pflichtnamen bisher anstandslos anklicken lassen:
Kostenart- und Bankkonto-Bezeichnung. In beiden Fenstern bleibt der Speichern-Knopf gesperrt, bis
ein Name eingetragen ist.

**Blocked by:** 01 (Geteilte Prüf-Funktionen für IBAN-Grundform und Pflichtname)

**Status:** ready-for-agent

- [ ] Die neue Feldart für Pflichtnamen zeigt bei leerem oder nur aus Leerzeichen bestehendem
      Wert einen roten Rahmen und eine Inline-Meldung, analog zur bestehenden Behandlung einer
      unlesbaren Zahl im Zahlenfeld.
- [ ] Im Fenster „Kostenart anlegen/ändern" bleibt „Speichern" gesperrt, solange die Bezeichnung
      leer ist, und wird klickbar, sobald ein Name eingetragen wird.
- [ ] Im Fenster „Bankkonto anlegen/ändern" gilt dasselbe für dessen Bezeichnung.
- [ ] Die Meldungstexte sind neu formuliert im Stil des Zahlenfelds, nicht der technische
      Server-Fehlertext („unbrauchbare Angaben in …").
- [ ] Eine formal gültige, nicht-leere Bezeichnung wird in beiden Fenstern weiterhin klaglos
      angenommen und gespeichert.
