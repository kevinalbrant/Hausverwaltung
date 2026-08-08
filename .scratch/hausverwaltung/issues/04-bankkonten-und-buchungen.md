# 04 — Bankkonten und Buchungen

**What to build:** Die verwaltende Person legt die Bankkonten der Gemeinschaft an und gibt jedem einen Zweck — Bewirtschaftung oder Erhaltungsrücklage. Anschließend erfasst sie Buchungen: Datum, Betrag, Bankkonto, Kostenart, Text. Sie kann Buchungen korrigieren und löschen, und sie kann sich alle Buchungen einer Zeitspanne nach Kostenart oder Bankkonto gefiltert ansehen, um vor einer Abrechnung zu prüfen, ob etwas fehlt.

Jede Buchung trägt ein Merkmal, ob sie in die Verteilung auf die Einheiten eingeht. Der Zweck des Bankkontos **belegt es vor** — eine Buchung auf dem Rücklagenkonto ist standardmäßig nicht umlagerelevant — aber das Merkmal ist am Buchungsdatensatz gespeichert und dort frei überschreibbar. Die Vorbelegung wirkt beim Erfassen, nicht als dauerhafte Ableitung.

Alle Beträge sind Ganzzahlen in Cent; Gleitkommazahlen kommen weder in der Speicherung noch in der Rechnung vor.

**Blocked by:** 03

**Status:** resolved

- [x] Bankkonten sind mit Bezeichnung und Zweck anleg- und auflistbar; mehrere Konten sind möglich
- [x] Buchungen sind mit Datum, Betrag, Bankkonto, Kostenart und Text erfass-, änder- und löschbar
- [x] Das Umlage-Merkmal einer neuen Buchung ist aus dem Zweck des gewählten Bankkontos vorbelegt
- [x] Das Umlage-Merkmal ist je Buchung überschreibbar und bleibt beim späteren Ändern des Kontozwecks unverändert
- [x] Buchungen sind nach Zeitraum, Kostenart und Bankkonto filterbar
- [x] Beträge werden durchgängig als Ganzzahlen in Cent gespeichert und verarbeitet
- [x] Der Kontostand je Bankkonto ergibt sich aus den Buchungen und ist abfragbar

## Comments

**Umgesetzt.** Seam A um `bankkontoAnlegen`, `bankkontoAendern`, `buchungErfassen`, `buchungAendern`, `buchungLoeschen` und `buchungsuebersicht(filter?)` erweitert; Migration 4 legt `bankkonto` und `buchung` an; Oberfläche unter „Buchungen".

Entscheidungen, die das Ticket offen ließ:

- **Der Betrag ist vorzeichenbehaftet**: Zufluss positiv, Abfluss negativ. Der Kontostand ist damit eine Summe und keine Fallunterscheidung. Im Formular ist das Vorzeichen eine Auswahl „Abfluss/Zufluss" — wer eine Rechnung erfasst, denkt „125 € gezahlt" und nicht „minus 12500".
- **Der Kontostand wird gerechnet, nicht geführt.** Ein fortgeschriebener Stand könnte von den Buchungen abweichen, aus denen er entsteht.
- **Das Datum steht als `JJJJ-MM-TT`** und ordnet damit als Text wie als Tag; ein Zeitraum ist ein Vergleich zweier Zeichenketten, Grenzen eingeschlossen.
- **`buchungsuebersicht` gibt alles in einer Auskunft** — Buchungen des Filters, alle Bankkonten mit Stand, alle Kostenarten, Summe des Ausschnitts. Die Frage, um derentwillen gefiltert wird („fehlt vor der Abrechnung etwas?"), beantwortet sich nur aus allem zusammen. Der Filter reist deshalb auch an jeder Änderung mit.
- **`bankkontoAendern` geht über den Wortlaut hinaus** (das Ticket verlangt nur anlegen und auflisten), ist aber Voraussetzung dafür, Kriterium 4 überhaupt prüfen zu können.

Die Attrappe in `test/gemeinschaft/kostenarten.test.ts` ist entfallen — der Löschschutz hängt jetzt an einer echten Buchung, und kein Test kennt mehr einen Tabellennamen.

**Aus dem Review nachgezogen:**

- `umlagerelevant` war das einzige Feld ohne Formprüfung — ausgerechnet das, was die Spezifikation als stillste Fehlerquelle benennt. Ein durchgereichtes `"nein"` als Text wäre als Ja gespeichert und die Buchung ein zweites Mal verteilt worden. Neue Feldart `jaNein`; dieselbe Lücke bestand bei `umlagefaehig` der Kostenart aus Ticket 03 und ist mitgeschlossen, beides mit Test.
- Die Vorbelegungsregel stand doppelt — in der Fachlichkeit und noch einmal im Formular. Sie steht jetzt einmal in `begriffe.ts`; zwei Fassungen wären genau die Abweichung, die niemandem auffiele.
- `main` ist auf 64rem verbreitert und `.karte` scrollt waagerecht, statt die letzte Spalte abzuschneiden: die Buchungstabelle hat sieben Spalten, und ein verborgener Knopf ist schlimmer als ein Schiebebalken.

**Offen für später:** Die Bankkonten sind nur über `buchungsuebersicht()` abfragbar. Für die Vermögensübersicht in Ticket 07 wird das vermutlich ein eigener Abruf.
