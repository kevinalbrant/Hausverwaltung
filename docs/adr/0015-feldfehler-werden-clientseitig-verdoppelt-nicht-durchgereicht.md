# Feldfehler werden clientseitig verdoppelt, nicht vom `Eingabefehler` durchgereicht

Eine abgewiesene Eingabe (leerer Pflichtname, ungültige IBAN-Grundform, Betrag = 0,00 €) erschien
bislang nur als Fließtext am Rand des Formulars — nie am betroffenen Feld selbst, weil
`Eingabefehler` (`src/eingaben/pruefung.ts`) eine reine `Error`-Unterklasse mit nur einem
Nachrichtentext ist, ohne strukturierten Feldbezug. Statt diesen geteilten Vertrag zwischen
Gemeinschaft und Vermietung zu ändern, wiederholt die Oberfläche jetzt die Regeln, die sich ohne
Datenbankzugriff prüfen lassen, direkt am Feld: eine neue `art="name"` an `Feld` (analog zum
bestehenden `Zahlenfeld`) sperrt den Speichern-Knopf und markiert sich selbst rot, sobald ein
Pflichtname leer ist; IBAN-Grundform und „Betrag ≠ 0" bleiben je ein lokaler, von Hand
geschriebener Check in `GemeinschaftFormular` bzw. `BuchungFormular` — nach demselben Muster, das
`UmbuchungFormular` für „Herkunft = Ziel" schon vorher richtig gemacht hat.

Zustandsabhängige Fehler (abgeschlossene Periode, doppelter Kostenart-Name, Herkunft = Ziel bei
einer Umbuchung) bleiben bewusst ein Banner statt einer Feldmarkierung — sie brauchen einen
Blick in die Datenbank, und keines der beteiligten Felder ist für sich genommen „falsch
geschrieben". Dieser Banner wandert an den Kopf des Dialogs (statt ans Ende), damit er ohne
Scrollen sichtbar ist.

## Considered Options

Die naheliegende Alternative war, `Eingabefehler` ein optionales Feldliste-Attribut zu geben und
die betroffenen der 62 Wurfstellen in 24 Dateien einzeln damit auszustatten, dazu jeder
Formularkomponente (`Feld`, `Zahlenfeld`, `Textfeld`) einen `name` sowie jedem Dialog eine
Fehlermenge zu verdrahten. Das hätte auch zustandsabhängige Fehler abgedeckt und wäre die
allgemeinere Lösung gewesen — aber auf Kosten eines Eingriffs in den einen Begriff, den beide
Kontexte teilen, für einen Nutzen, der sich in der Praxis nur bei den ohnehin clientseitig
prüfbaren Fällen zeigt. Verworfen zugunsten der kleineren, bereits im Haus etablierten Lösung.

## Konsequenzen

- Wer künftig eine neue serverseitige Prüfung einführt, die sich auch clientseitig vorwegnehmen
  ließe, muss sie zweimal schreiben — einmal in der Domäne, einmal am Feld. Das ist der Preis;
  er wird in Kauf genommen, weil es bislang nur drei solcher Fälle gibt.
- Ein `Eingabefehler`, der ausschließlich mit einer Datenbankprüfung entstehen kann, bekommt auch
  in Zukunft keine Feldmarkierung, nur einen (jetzt gut sichtbaren) Dialog-Banner.
- Sollte eine spätere Erweiterung viele weitere clientseitig prüfbare Regeln erfordern, ist diese
  Entscheidung der Punkt, an dem sich die durchgängige Verdrahtung über `Eingabefehler` erneut
  lohnen könnte.
