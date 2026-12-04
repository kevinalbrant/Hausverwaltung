# Der Wirtschaftsplan trägt keine Fassungsnummer

**Superseded by [ADR-0023](./0023-wirtschaftsperioden-bleiben-live.md).** The no-version outcome remains, but there is no longer a period-finalization workflow.

ADR-0005 verlangt: „Jedes erzeugte PDF trägt seine Fassungsnummer sichtbar. Ohne das ist die Fassungsverwaltung folgenlos." Der Wirtschaftsplan ist die eine Ausnahme davon.

Eine **Fassung** entsteht beim Abschluss einer Wirtschaftsperiode. Der Wirtschaftsplan wird aber verschickt, bevor die Periode überhaupt begonnen hat — es gibt zu diesem Zeitpunkt nichts abzuschließen und folglich keine Nummer, die er tragen könnte. Auf ihn zu warten hieße, ihn ein Jahr zu spät zu verschicken.

Die naheliegenden Auswege haben wir verworfen:

- **Eine erfundene Nummer** („Stand 1") versprach eine Zuordenbarkeit, die es nicht gibt: zwei Blätter mit derselben Nummer könnten verschiedene Zahlen tragen, und das ist schlimmer als gar keine Nummer.
- **Ein Erstellungsdatum** wäre ehrlich, aber es ist kein Stand: es sagt, wann gedruckt wurde, und nicht, ob sich seither etwas geändert hat. Es sähe wie eine Zuordnung aus, ohne eine zu sein.
- **Fassungen auch für den Plan** führte eine zweite Fassungsverwaltung neben der bestehenden ein — für ein Dokument, das kein Gesetz und kein Empfänger in nummerierten Ständen erwartet.

Der Plan bleibt deshalb ohne Vermerk. Das Blatt (`src/dokumente/blatt.ts`) nimmt den Vermerk als auslassbare Angabe entgegen, statt eine Fassungsnummer zu verlangen.

## Konsequenzen

- Wird ein Wirtschaftsplan nach einer Änderung erneut verschickt, ist am Blatt selbst nicht erkennbar, welches der beiden das jüngere ist. Das ist der Preis, und er ist bewusst gezahlt: die Angabe, die das leisten würde, gibt es im Modell nicht.
- ADR-0005 gilt unverändert für jedes Dokument, das aus einer **Fassung** entsteht — Gesamtabrechnung und Einzelabrechnung. Aus einer offenen Periode entsteht weiterhin keine Abrechnung.
- Sollte sich herausstellen, dass der Plan doch in nummerierten Ständen umläuft, ist das keine Anzeigefrage: dann bekommt der Wirtschaftsplan eine eigene, erfasste Fortschreibung.
