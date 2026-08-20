# Die Oberfläche ist die einzige Brücke zwischen den Kontexten

Die Personenzahl steht zweimal im System: die Gemeinschaft führt sie je Einheit und Wirtschaftsperiode für den gleichnamigen Umlageschlüssel, die Vermietung je Mietverhältnis. Das sind zwei Angaben und nicht eine (siehe `src/gemeinschaft/CONTEXT.md`), aber die zweite ist die verlässlichere — sie wechselt mit dem Mieter, während die erste stumm veraltet. Die Gemeinschaft soll daraus vorbelegt werden, darf die Vermietung nach ADR-0002 aber nicht kennen, und die Vermietung darf nicht zurückschreiben.

Wir lösen das ohne neue Abhängigkeit: die **Oberfläche** holt bei der Vermietung einen Personenzahlvorschlag und löst damit den bestehenden Gemeinschaftsbefehl aus, ausgelöst von der verwaltenden Person. Sie gehört keinem der beiden Kontexte und darf beide anrufen; die gerichtete Abhängigkeit aus ADR-0002 bleibt unangetastet.

## Konsequenzen

- Kein Modul der Gemeinschaft importiert die Vermietung, keines der Vermietung schreibt in die Gemeinschaft. Die Grenze bleibt das, was `src/gemeinschaft/leseschnittstelle.ts` nennt.
- Der Vorschlag ist eine **Auskunft der Vermietung** und keine Regel der Oberfläche. Die Entscheidung, was er bei mehreren Mietverhältnissen einer Periode sagt — nämlich nichts vorschlagen, sondern die Zeiträume mit ihren Zahlen zeigen —, ist fachlich und liegt deshalb an Seam B, wo sie geprüft werden kann. Die Oberfläche trifft weiterhin keine Entscheidungen.
- Übernommen wird durch die verwaltende Person, nie durch das System. Welche Zahl bei einem Mieterwechsel fürs Jahr gilt — Stichtag, tagesgewichtetes Mittel, Beschlusslage —, ist keine Rechnung, die diese Software anstellen darf; sie kennt die Beschlüsse der Gemeinschaft ausdrücklich nicht.
- Dies ist der Präzedenzfall für jede künftige Verbindung zwischen den Kontexten, die nicht über die Leseschnittstelle passt: sie geht durch die Oberfläche und durch eine Handlung, nicht durch einen Import.
- Preis: die Vorbelegung geschieht nicht von selbst. Wer die Personenzahlen nie übernimmt, rechnet weiter mit veralteten — sichtbar, weil die Verteilungsseite die Abweichung anzeigt.
