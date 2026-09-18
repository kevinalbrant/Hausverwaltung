# Die Eigentumszuordnung stirbt mit ihrer Einheit

Die Eigentumszuordnung wird datiert geführt und nicht als Feld an der Einheit, weil sie sich ändert (siehe ADR-0005 und die Kontextkarte) — nicht, weil sie ohne ihre Einheit bestünde. Jede Einheit trägt seit ihrem Anlegen mindestens eine Zuordnung (`0001-01-01`, „seit jeher").

Eine Einheit ist löschbar, solange nichts auf sie verweist; was verweist, sagen die Fremdschlüssel der Datenbank. Zählte die Zuordnung als Verweis, wäre **jede** Einheit unlöschbar, auch die vor einer Minute angelegte. Deshalb wird sie im selben Zug **mit der Einheit gelöscht** und gilt nicht als Verweis.

## Konsequenzen

- Wer die Einheit löscht, verliert ihre Eigentümerfolge. Das ist gewollt: sind Buchungen, Vorschüsse, Personenzahlen, feste Anteile, Mietverhältnisse oder Heizkostenbeträge vorhanden, bleibt die Einheit bestehen — und mit ihr die Folge, die eine abgeschlossene Abrechnung braucht.
- Eine Zuordnung, die nur ein Eigentümer statt der Einheit hält, verhindert weiterhin das Löschen des **Eigentümers**: ihm gehört eine Einheit.
