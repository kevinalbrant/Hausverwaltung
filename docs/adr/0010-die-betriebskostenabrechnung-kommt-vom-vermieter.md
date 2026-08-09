# Die Betriebskostenabrechnung kommt vom Vermieter

Jedes andere Dokument dieses Programms trägt die Gemeinschaft als Absender: Gesamtabrechnung, Einzelabrechnung und Wirtschaftsplan gehen von ihr an ihre Eigentümer. Die Betriebskostenabrechnung tut es nicht — sie trägt den **vermietenden Eigentümer** als Absender und den Mieter als Empfänger.

Das folgt aus ADR-0002. Gegenüber der Gemeinschaft hat ein Mieter weder Rechte noch Pflichten; sie kennt ihn nicht einmal. Ein Blatt mit ihrem Briefkopf behauptete ein Verhältnis, das es nicht gibt, und stellte eine Forderung in ihrem Namen, die ihr nicht zusteht. Abgerechnet wird zwischen zwei Vertragsparteien, und beide stehen im Mietverhältnis.

Erzeugt wird das Blatt trotzdem von der verwaltenden Person — der Eigentümer reicht es unverändert weiter. Kopfzeile, Fußzeile und Anschreibentext stammen deshalb wie bei jedem anderen Dokument aus den Stammdaten: es ist der Briefbogen der Verwaltung, die es setzt, und ein Mieter soll die Rückfrageadresse finden, unter der die Zahlen zu klären sind. Name und Anschrift der Gemeinschaft fließen dafür nicht über die Grenze; die Leseschnittstelle gibt allein die Dokumentangaben heraus.

## Konsequenzen

- `src/gemeinschaft/leseschnittstelle.ts` trägt eine Funktion mehr: `dokumentangaben`. Sie führt keine Zahlen, sondern das, was auf jedem Blatt dieses Programms steht.
- Die Stammdaten haben einen dritten Anschreibentext. Er ist der einzige, der einen Mieter anspricht; die beiden anderen sprechen Eigentümer an und sagen etwas anderes.
- Wechselt eine Einheit den Eigentümer, wechselt der Absender mit: Adressat und Absender einer abgeschlossenen Periode sind der Stand, der an deren letztem Tag galt — dieselbe Regel wie bei der Einzelabrechnung.
- ADR-0005 gilt auch hier: das Blatt trägt die Fassungsnummer, aus der seine Einheitsbeträge stammen. Ein Mieter kann mit ihr nichts anfangen; sie unterscheidet aber zwei Abrechnungen desselben Zeitraums, und genau dafür ist sie da.
