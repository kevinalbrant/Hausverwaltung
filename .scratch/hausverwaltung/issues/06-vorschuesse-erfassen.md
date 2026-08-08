# 06 — Vorschüsse erfassen

**What to build:** Die verwaltende Person erfasst, was die einzelnen Eigentümer im Lauf der Wirtschaftsperiode tatsächlich gezahlt haben — je Eigentümer mit Datum und Betrag. Ohne diese Angaben kann die Jahresabrechnung nur Kosten verteilen, aber keine Abrechnungsspitze ausweisen.

Erfasst wird ausschließlich der tatsächliche Zahlungseingang, passend zur Ist-Rechnung nach Zufluss und Abfluss (ADR-0001). Es entstehen keine Sollstellungen als Buchungen.

Kein Kontoauszugsimport und kein Mahnwesen — die Eingabe ist von Hand.

**Blocked by:** 05

**Status:** resolved

- [x] Vorschüsse sind je Eigentümer mit Datum und Betrag erfass-, änder- und löschbar
- [x] Vorschüsse einer Wirtschaftsperiode sind je Eigentümer und in Summe einsehbar
- [x] Ein Vorschuss wird der Periode zugeordnet, in die sein Zahlungsdatum fällt
- [x] Beträge sind Ganzzahlen in Cent

## Comments

**Umgesetzt.** Seam A um `vorschussErfassen`, `vorschussAendern`, `vorschussLoeschen` und `vorschuesse(jahr?)` erweitert; Migration 6 legt `vorschuss` an; Oberfläche unter „Vorschüsse". Die Auskunft liefert je Eigentümer seine Zahlungen und deren Summe, dazu die Summe der Periode — Ticket 07 stellt sie den verteilten Kosten gegenüber und bekommt daraus die Abrechnungsspitze.

Entscheidungen, die das Ticket offen ließ:

- **Der Vorschuss trägt keine Periode, nur sein Zahlungsdatum.** Eine mitgeführte Jahresspalte wäre eine zweite Fassung derselben Angabe und könnte von ihr abweichen. `grenzen(jahr)` in `wirtschaftsperioden.ts` sagt einmal, was ein Kalenderjahr als Datumsgrenzen heißt; die Verteilung benutzt jetzt dieselbe Funktion.
- **Das Zahlungsdatum muss in eine angelegte Periode fallen.** Anders als bei der Buchung ist jede Auskunft über Vorschüsse die einer Periode — ein Vorschuss außerhalb wäre gespeichert, aber in keiner Aufstellung mehr zu sehen und nicht mehr zu ändern oder zu löschen. Er wird deshalb beim Erfassen und Ändern abgewiesen. (Aus dem Review.)
- **Der Vorschuss hängt am Eigentümer, nicht an der Einheit.** Wem mehrere Einheiten gehören, überweist einen Betrag. **Beim Bau von 07 zu prüfen:** die Abrechnungsspitze ist nach `CONTEXT.md` die Differenz *je Einheit* — für einen Eigentümer mit mehreren Einheiten muss 07 entscheiden, wie es dessen eine Zahlung auf sie aufteilt (vermutlich nach den auf die Einheiten verteilten Kosten).
- **Beträge sind nicht negativ.** Anders als eine Buchung kennt ein Vorschuss nur eine Richtung. Ein erster Entwurf hatte ein Feld „Richtung" mit einer Rückzahlung — das fragt das Ticket nicht, und die Datenbank prüft jetzt `betrag_cent >= 0`. Sollte sich beim Bau von 07 zeigen, dass eine zurückgezahlte Überzahlung erfassbar sein muss, ist das eine Lockerung der Prüfung und keine Migration.
- **Ein Eigentümer ohne Zahlung steht mit null in der Aufstellung.** Wer nichts gezahlt hat, ist die Nachricht und darf nicht fehlen, nur weil zu ihm keine Zeile existiert.

**Aus dem Review nachgezogen:** die Periodenprüfung oben; die Auswahl der Wirtschaftsperiode und `jahrAbfrage` stehen jetzt einmal (`Periodenauswahl.tsx`, `api.ts`) statt in Verteilung und Vorschüssen doppelt; `heute()` ist aus `BuchungFormular` nach `anzeige.ts` gezogen; ein Hilfstyp `Zahlung` in der Oberfläche machte dem Begriff `Vorschuss` Konkurrenz und ist fort.

**Offen für später — jetzt fällig:** die aus Ticket 05 übernommene Notiz. `aendere`, `schliessen` und der `hinweis`-Zustand stehen mit dieser Seite in *fünf* Seiten wortgleich; die Bedingung „sobald jemand die fünfte anlegt" ist damit eingetreten. Bewusst nicht in diesem Ticket gemacht: es wäre ein Umbau an vier bereits ausgelieferten Seiten, die Vorschüsse nichts angehen, und keine davon ist durch einen Test gedeckt. Gehört als eigenes Ticket vor die nächste neue Seite.
