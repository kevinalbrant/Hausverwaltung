# Der Jahresbetrag der Erhaltungsrücklage ersetzt die historische Ableitung

Historisch ergab sich der Posten „Zuführung zur Erhaltungsrücklage“ aus den
Umbuchungen, die ein Rücklagenkonto von genau einer Seite berührten. Das blieb
lesbar, konnte aber Zinsen und andere Geldbewegungen nicht fachlich von der
tatsächlichen Jahreszuführung unterscheiden.

## Entscheidung

- Für jede offene Wirtschaftsperiode lässt sich der tatsächliche Nettobetrag
  separat festlegen. Zuflüsse in die Rücklage sind positiv, Rückübertragungen
  negativ; der Abrechnungsposten verwendet das umgekehrte Vorzeichen.
- Ein erfasster Jahresbetrag ersetzt für seine Periode die aus Umbuchungen
  abgeleitete Summe. Er wird nicht zu ihr addiert und wird weder aus
  Jahreskontoständen noch aus deren Differenz berechnet.
- Solange kein Jahresbetrag erfasst ist, bleibt die bisherige Ableitung aus
  Umbuchungen verfügbar. So bleiben bestehende Daten lesbar, während die
  verwaltende Person den tatsächlichen Wert ausdrücklich festhalten kann.
- Der Umlageschlüssel wird je Periode ausdrücklich gewählt. Die Rücklage hat
  keinen Kostenart-Datensatz; ihre Schlüsselwerte liegen deshalb in eigenen
  Tabellen und durchlaufen dennoch dieselbe Verteilung und
  Vollständigkeitsprüfung wie die Kosten.
- Eine neue Fassung friert Betrag, Schlüssel und Herkunft ein. Ein manueller
  Jahresbetrag wird als solcher ausgewiesen; historische Umbuchungen werden
  nicht als seine Belege ausgegeben. Die vorhandenen Bewegungen bleiben in
  ihrer Buchungsübersicht lesbar.

## Konsequenzen

ADR-0009 gilt weiter für Kostenposten und für Rücklagenposten, deren Betrag
historisch aus Umbuchungen stammt: deren aufgeführte Bewegungen ergeben den
Postenbetrag. Ein manuell erfasster Jahresbetrag ist die ausdrücklich
gekennzeichnete Ausnahme; sein eingefrorener Nachweis enthält den Netto-
Jahresbetrag und den gewählten Verteilungsmaßstab, keine zusätzlichen
Umbuchungszeilen.

Zinsen, Entnahmen und Änderungen der Bankbestände verändern einen manuell
erfassten Jahresbetrag nicht. Aus der Rücklage bezahlte Kosten bleiben
Vermögensbewegungen und werden nicht erneut als Kosten der Eigentümer belastet.
