# 36: IBAN der Gemeinschaft bekommt eine Formatprüfung

**What to build:** Beim Speichern der Gemeinschaft-Stammdaten wird eine offensichtlich falsch
aufgebaute IBAN (zu kurz, kein Ländercode, nur Ziffern) mit einer Fehlermeldung abgewiesen, statt
unbemerkt gespeichert zu werden und später auf einem erzeugten Dokument als Absenderkonto zu
erscheinen. Die Prüfung erkennt die Grundform (zwei Buchstaben Ländercode, zwei Ziffern
Prüfsumme, gefolgt von 11 bis 30 alphanumerischen Zeichen, Gesamtlänge 15 bis 34), keine
Mod-97-Prüfsumme — eine falsche, aber formal gültige IBAN bleibt bewusst unentdeckt.

`src/gemeinschaft/stammdaten.ts`, Funktion `pflegen`: ein dedizierter Zusatzcheck neben dem
vorhandenen `pruefeForm`-Aufruf prüft `bankverbindung.iban` gegen dieses Muster, nachdem
Leerzeichen aus der Eingabe entfernt wurden — eine wie auf dem Kontoauszug gruppierte Eingabe
(„DE12 3456 7890 1234 5678 90") gilt damit nicht als Fehler. Gespeichert wird der Wert unverändert,
so wie eingegeben; die Prüfung normalisiert nichts dauerhaft. Kein neue Feldart in `pruefeForm`,
weil kein zweiter Aufrufer diese Regel braucht. Die Oberfläche (`GemeinschaftFormular.tsx`) braucht
keine neue Anzeige — ein `Eingabefehler` erscheint dort schon heute über den vorhandenen
`hinweis`-Zustand, der jeden Speicherfehler des Formulars zeigt.

**Blocked by:** None (can start immediately)

**Status:** ready-for-agent

- [ ] Eine zu kurze IBAN wird beim Speichern der Stammdaten mit einem `Eingabefehler` abgewiesen.
- [ ] Eine IBAN ohne (oder mit ungültigem) Ländercode wird abgewiesen.
- [ ] Eine IBAN, die nur aus Ziffern besteht, wird abgewiesen.
- [ ] Eine formal gültige IBAN ohne Gruppierungs-Leerzeichen wird angenommen.
- [ ] Dieselbe IBAN mit Gruppierungs-Leerzeichen (wie auf einem Kontoauszug gedruckt) wird ebenso
      angenommen und unverändert (mit den Leerzeichen) gespeichert.
- [ ] Im Gemeinschaft-Formular erscheint bei einer abgewiesenen IBAN die Fehlermeldung über den
      vorhandenen `hinweis`-Mechanismus, ohne dass eine neue Anzeigekomponente entsteht.
- [ ] Bestehende Tests von `stammdaten.ts` laufen unverändert durch.
