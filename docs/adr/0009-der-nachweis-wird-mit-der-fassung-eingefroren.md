# Der Nachweis eines Betrags wird mit der Fassung eingefroren

**Superseded by [ADR-0023](./0023-wirtschaftsperioden-bleiben-live.md).** Retained below as historical context.

Die häufigste Rückfrage im Betrieb ist „warum ist diese Position höher als letztes Jahr?". Beantwortet wird sie aus dem **Nachweis** eines Postens: den Buchungen, aus denen sein Betrag entstand, und den Gewichten, nach denen er verteilt wurde.

Naheliegend wäre, diesen Nachweis bei jeder Rückfrage frisch aus dem Bestand zu sammeln — für eine abgeschlossene Periode sind Buchungen und Umlageschlüssel ohnehin gesperrt, also käme dasselbe heraus. Das stimmt aber nur, solange nie geöffnet wurde. Eine wieder geöffnete und erneut abgeschlossene Periode hat andere Buchungen, und Fassung 1 wäre danach mit den Zahlen von Fassung 2 erklärt: eine Aufstellung, deren Summe nicht zu ihren Belegzeilen passt, und zwar ausgerechnet in dem Gespräch, in dem jemand wissen will, warum es zwei Blätter gibt.

Der Nachweis wandert deshalb in die Fassung, wie die Zahlen selbst (ADR-0005). Er ist eine Zahl der Abrechnung und kein Layout.

## Konsequenzen

- Die Summe der aufgeführten Bewegungen ist immer der Betrag ihres Postens, und zwar nicht als Verabredung zweier Abfragen: `src/gemeinschaft/nachweise.ts` ist die eine Stelle, die auswählt, was in einen Posten eingeht, und die Aufstellung zählt genau diese Bewegungen zusammen. Aufgenommen wird nur, was in den Betrag eingegangen ist: die umlagerelevanten Buchungen einer Kostenart und die Umbuchungen, die die Erhaltungsrücklage von genau einer Seite berührt haben. Eine aus der Rücklage bezahlte Ausgabe steht in keinem Nachweis — sie ist bereits aufgebracht und wirkt in der Vermögensübersicht.
- Der gespeicherte Stand einer Fassung ist JSON und wächst mit dem Modell. Eine Fassung, die vor diesem Beschluss abgeschlossen wurde, hat keinen Nachweis. Sie bleibt unverändert lesbar, und das Fehlen wird ausgewiesen statt aufgefüllt: ein aus dem heutigen Bestand nachgereichter Nachweis erklärte eine alte Fassung mit fremden Zahlen — genau der Fehler, den dieser Beschluss vermeidet.
- Eine offene Periode sammelt ihren Nachweis bei jedem Abruf neu, wie sie auch ihre Zahlen neu rechnet. Beides ist dieselbe Aussage: solange nichts abgeschlossen ist, gibt es keinen Stand, sondern nur, was bisher erfasst ist.
- Die Fassung wird dadurch größer. Das ist der Preis, und er ist gering: es geht um die Buchungen eines Jahres eines Hauses mit acht Einheiten.
