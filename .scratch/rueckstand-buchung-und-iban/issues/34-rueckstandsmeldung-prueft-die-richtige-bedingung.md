# 34: Rückstandsmeldung prüft die richtige Bedingung

**What to build:** Auf der Wirtschaftsplan-Seite zeigt die Rückstandstabelle den Hinweis „Ihm
gehört keine Einheit — dieser Zahlung steht kein Plan gegenüber." künftig genau dann, wenn der
Eigentümer zum Ende der gezeigten Periode tatsächlich keine Einheit besitzt und trotzdem etwas
gezahlt hat — nicht mehr, sobald sein geplanter Vorschuss zufällig 0 Cent beträgt (z. B. weil der
Wirtschaftsplan der Periode noch nicht befüllt wurde).

`rueckstaende()` in `src/gemeinschaft/wirtschaftsplan.ts` bekommt bereits `jeEinheit: readonly
Planvorschuss[]` übergeben — eine Zeile je Einheit, die zum letzten Tag der Periode existiert. Der
Typ `Rueckstandszeile` bekommt ein Feld `hatEinheit: boolean`, gesetzt danach, ob der Eigentümer in
`jeEinheit` überhaupt vorkommt (unabhängig vom Betrag darin). `WirtschaftsplanSeite.tsx` prüft
künftig `!zeile.hatEinheit && zeile.gezahltCent !== 0` statt `zeile.geplantCent === 0 &&
zeile.gezahltCent !== 0`. Der Anzeigetext selbst bleibt unverändert.

**Blocked by:** None (can start immediately)

**Status:** ready-for-agent

- [ ] Zwei Eigentümer mit je einer Einheit, geplante Kosten der Periode 0 € für alle Kostenarten,
      mindestens eine erfasste Zahlung von einem der beiden: kein Hinweis erscheint bei keinem der
      beiden, `hatEinheit` ist für beide `true`.
- [ ] Ein Eigentümer, der zum Ende der Periode keine Einheit besitzt (auch nie eine besessen hat),
      mit einer erfassten Zahlung: der Hinweis erscheint weiterhin, `hatEinheit` ist `false`.
- [ ] Ein Eigentümer, der seine Einheit im Lauf der Periode verkauft und vor dem Verkauf gezahlt
      hat: für diese Periode ist `hatEinheit` `false` (er kommt in `jeEinheit` der Periode nicht
      mehr vor) und der Hinweis erscheint — der Plan der Periode gehört dem neuen Eigentümer.
- [ ] Bestehende Tests von `wirtschaftsplan.ts` laufen unverändert durch.
