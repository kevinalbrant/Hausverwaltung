# 05 — Wirtschaftsperiode, Umlageschlüssel und Verteilung

**What to build:** Das rechnende Herz des Systems. Die verwaltende Person legt eine Wirtschaftsperiode an (das Kalenderjahr), bestimmt je Kostenart, nach welchem Schlüssel deren Kosten auf die Einheiten verteilt werden, und sieht das Ergebnis der Verteilung.

Zur Auswahl stehen Miteigentumsanteil (vorbelegt), Wohnfläche, Einheitenzahl, Personenzahl und feste Anteile je Einheit für Fälle, für die es keine berechenbare Regel gibt.

Der Umlageschlüssel ist ein Datensatz je Kostenart **und** Wirtschaftsperiode — kein Feld an der Kostenart. Das ist die Voraussetzung dafür, dass eine spätere Schlüsseländerung abgeschlossene Perioden nicht rückwirkend verändert.

Die Verteilung ist **eine** Funktion: Gesamtbetrag und Gewichte je Einheit hinein, Beträge je Einheit heraus. Die Zusicherung, dass die Summe der Ergebnisse exakt dem Eingangsbetrag entspricht, gehört in diese Funktion, nicht in ihre Aufrufer — spätere Tickets (tagesanteilige Mieteraufteilung) benutzen dieselbe Funktion und erben die Zusicherung damit.

**Blocked by:** 02, 04

**Status:** resolved

- [x] Wirtschaftsperioden sind anleg- und auflistbar; eine Periode ist ein Kalenderjahr
- [x] Je Kostenart und Periode ist ein Umlageschlüssel festlegbar, mit Miteigentumsanteil als Vorbelegung
- [x] Die Schlüsseltypen Miteigentumsanteil, Wohnfläche, Einheitenzahl, Personenzahl und feste Anteile funktionieren
- [x] Die Verteilung einer Periode ist je Kostenart und je Einheit einsehbar
- [x] Die Summe der Einzelanteile entspricht exakt dem verteilten Gesamtbetrag — als Zusicherung in der Verteilungsfunktion, abgesichert durch Tests mit Beträgen, die nicht glatt aufgehen
- [x] Rundungsreste werden nach dem Verfahren des größten Rests zugeteilt
- [x] Bei Gleichstand der Reste entscheidet eine stabile Reihenfolge der Einheiten, sodass dasselbe Ergebnis reproduzierbar ist
- [x] Buchungen ohne Umlage-Merkmal gehen nicht in die Verteilung ein

## Comments

**Umgesetzt.** Seam A um `wirtschaftsperiodeAnlegen`, `umlageschluesselFestlegen`, `personenzahlenFestlegen` und `verteilung(jahr?)` erweitert; Migration 5 legt `wirtschaftsperiode`, `umlageschluessel`, `fester_anteil` und `personenzahl` an; Oberfläche unter „Verteilung". Die reine Rechnung steht in `verteilung.ts` und hängt an nichts — Ticket 16 reicht ihr Tage statt Miteigentumsanteile und erbt dieselben Zusicherungen.

Entscheidungen, die das Ticket offen ließ:

- **Die Periode heißt nach ihrem Jahr** und trägt keine eigene Kennung. Sie *ist* ein Kalenderjahr; eine zweite Periode desselben Jahres gäbe es nicht, und eine Kennung daneben wäre ein zweiter Name für dieselbe Sache.
- **Keine Festlegung ist der Regelfall, keine Lücke.** Ein fehlender Umlageschlüssel heißt Miteigentumsanteil. Eine beim Anlegen der Periode geschriebene Vorbelegung fehlte jeder Kostenart, die es erst danach gibt — und die gibt es, sobald jemand mitten im Jahr eine anlegt.
- **Die Personenzahl gehört der Gemeinschaft**, je Einheit und Periode. Der Schlüssel „Personenzahl" braucht eine Zahl, und die Gemeinschaft darf nach ADR-0002 keine Mieter kennen; gespeichert wird deshalb eine bloße Anzahl ohne Person dahinter. Ticket 14 erfasst die Personenzahl noch einmal am Mietverhältnis — für einen anderen Zweck und in einem anderen Kontext. **Beim Bau von 14 zu prüfen:** ob die beiden Zahlen auseinanderlaufen dürfen (vermutlich ja — die Gemeinschaft rechnet mit dem Stand des Jahres, die Vermietung mit dem des Nutzungszeitraums) und ob die Oberfläche das sichtbar machen muss.
- **Ohne Gewicht keine Verteilung.** Ist die Summe der Gewichte null — etwa weil zur Verteilung nach Personenzahl noch keine Person erfasst ist —, gibt `verteile` `null` zurück, der Posten steht als nicht verteilbar da und sein Betrag bleibt sichtbar unverteilt. Ein stillschweigend fehlender Posten wäre der Fehler, den diese Anwendung nicht machen soll.
- **Gerechnet wird in Ganzzahlen beliebiger Größe** (`BigInt`). Betrag mal Gewicht überschreitet sonst bei einem vertippten Gewicht die Genauigkeit einer Gleitkommazahl, und die Summe ginge um Cent-Beträge nicht auf — an genau der Stelle, an der es niemandem auffiele. Ein Test mit einem fünfzehnstelligen Gewicht hält das fest.
- **Der Betrag ist vorzeichenbehaftet** wie die Buchungen, aus denen er entsteht. Verteilt wird der Betrag ohne Vorzeichen, das Ergebnis trägt es wieder: eine Ausgabe wird nicht anders gerundet als eine Einnahme.
- **Die Fußzeile der Kostenarten zählt die umlagerelevanten Kosten**, nicht die verteilten. Bleibt ein Posten unverteilt, weicht sie von der Fußzeile der Anteile ab — und genau diese Abweichung ist die Nachricht.

**Aus dem Review nachgezogen:**

- Der HTTP-Adapter warf einen eigenen `Eingabefehler`, wenn die Jahresangabe fehlte — die erste fachliche Entscheidung in einer Schicht, die keine treffen soll. Das Fehlen reist jetzt als unbrauchbare Angabe weiter und wird dort abgewiesen, wo auch jedes andere unmögliche Jahr abgewiesen wird.
- `schreibeInEinemZug` übersetzte jeden Fremdschlüsselverstoß in „… eine Einheit, die es nicht gibt". Welcher Verweis offen war, weiß nur der Aufrufer; er gibt den Satz jetzt mit.
- Die Verteilungsauskunft ist aus `umlageschluessel.ts` heraus in `verteilungsuebersicht.ts` gezogen: Schlüssel *festlegen* und Verteilung *auskunft geben* sind zwei Gründe, dieselbe Datei zu ändern.
- `Anteilsgewicht` hieß nach genau dem Wort, das `CONTEXT.md` unter „Gewicht" zu vermeiden bittet — jetzt `Einheitsgewicht`.

**Offen für später:** `aendere`, `schliessen` und der `hinweis`-Zustand stehen inzwischen in vier Seiten wortgleich. Das gehört zusammengezogen, sobald jemand die fünfte anlegt — hier wäre es ein Umbau an drei Seiten gewesen, die dieses Ticket nichts angehen.
