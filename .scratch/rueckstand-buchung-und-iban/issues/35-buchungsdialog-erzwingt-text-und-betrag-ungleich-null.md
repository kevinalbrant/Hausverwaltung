# 35: Buchungsdialog erzwingt Text und Betrag ungleich Null

**What to build:** Im Dialog „Neue Buchung" (und beim Ändern einer bestehenden Buchung) lässt sich
weder ein leerer Text noch ein Betrag von exakt 0,00 € speichern. Negative Beträge (Abflüsse)
bleiben wie bisher zulässig — die Berichtigung schränkt nur die Null ein.

Serverseitig (`src/gemeinschaft/buchungen.ts`, Funktion `pruefeBuchung`, benutzt von `erfassen` und
`aendern`): die Formprüfung des Texts wechselt von der Feldart `'text'` auf `'name'` (muss nach dem
Beschneiden Zeichen enthalten — dieselbe Feldart, mit der auch andere Pflichtnamen geprüft werden).
Ein dedizierter Zusatzcheck weist `betragCent === 0` mit einem eigenen `Eingabefehler` ab; kein
neuer allgemeiner Baustein in `pruefeForm`/`Feldart`.

Clientseitig (`src/ui/BuchungFormular.tsx`): die vorhandene Variable `vollstaendig` (heute: Betrag
gesetzt, Datum gesetzt, Bankkonto gewählt) wird um `text.trim() !== ''` und `betragCent !== 0`
erweitert — derselbe Mechanismus, der den „Speichern"-Knopf schon heute sperrt.

Außerhalb dieses Tickets: Umbuchungen haben dieselbe Lücke (Text ohne Pflicht, Betrag ohne
Nullausschluss), sind aber kein gemeldeter Befund und werden hier nicht mit behoben.

**Blocked by:** None (can start immediately)

**Status:** ready-for-agent

- [ ] Eine Buchung mit leerem Text (auch nur Leerzeichen) wird beim Erfassen mit einem
      `Eingabefehler` abgewiesen.
- [ ] Eine Buchung mit `betragCent: 0` wird beim Erfassen mit einem `Eingabefehler` abgewiesen.
- [ ] Dieselben beiden Abweisungen gelten beim Ändern einer bestehenden Buchung.
- [ ] Eine Buchung mit negativem Betrag (Abfluss) bleibt weiterhin zulässig — Gegenprobe, dass die
      vorhandene Regel nicht mit verschärft wurde.
- [ ] Im Dialog „Neue Buchung" ist der „Speichern"-Knopf gesperrt, solange der Text leer ist oder
      der Betrag 0 beträgt, und entsperrt sich, sobald beides erfüllt ist.
- [ ] Bestehende Tests von `buchungen.ts` laufen unverändert durch.
