# Jahreskontostände verbinden Anfangsbestand und Jahresbewegungen

Entscheidung vom 03.12.2026 auf Grundlage der bestätigten Produktanforderung.
Diese Entscheidung ergänzt und ändert die bisherige Abgrenzung in
[ADR-0018](./0018-kosten-nach-fachlichem-zuordnungsjahr.md) und
[ADR-0019](./0019-bankkontostaende-laut-jahreskontoauszug.md): Das fachliche
Zuordnungsjahr bleibt maßgeblich für die Kostenverteilung, während der
Jahreskontostand die Geldbewegungen des jeweiligen Kontos nachvollziehbar
abbildet.

## Entscheidung

Der berechnete Endbestand eines Bankkontos ist der bestätigte Anfangsbestand
laut Kontoauszug zuzüglich der Jahresbewegungen. Ein fehlender Anfangsbestand
ist nicht null; solange er fehlt, wird kein berechneter Endbestand ausgewiesen.
Ein ausdrücklich erfasster Anfang von 0,00 € ist gültig. Der Endbestand laut
Kontoauszug bleibt ein eigener Abgleichswert und wird weder vom berechneten
Wert überschrieben noch in ihn übernommen.

Für **Buchungen** bestimmt das Jahr des tatsächlichen Zahlungstags die
Kontobewegung, wenn ein Zahlungstag erfasst wurde. Ohne Zahlungstag zählt das
gespeicherte Zuordnungsjahr als nachvollziehbare Ersatzregel. Es wird kein
Zahlungstag erfunden oder gespeichert. Das Zuordnungsjahr bleibt unabhängig
davon das Jahr der Kostenverteilung.

Umbuchungen werden weiterhin nach ihrem Bewegungsdatum gezählt: sie vermindern
das Herkunftskonto und erhöhen das Zielkonto genau einmal. Vorschüsse bleiben
eine eigene Geldbewegungsart nach ihrer bisherigen Jahreszuordnung. Die
Zusatzfilter der Buchungsliste verändern keine Jahreskontosumme.

## Konsequenzen

- Ein Jahreskontoauszug kann mit den erfassten Anfangsbeständen und Bewegungen
  abgeglichen werden, ohne diese Quellen zu vermischen.
- Buchungen mit Zahlungstag im Folgejahr wirken auf dieses Folgejahr-Konto,
  auch wenn sie in der Kostenverteilung dem Vorjahr angehören.
- Datumslose Buchungen können im vorwiegend jährlichen Erfassungsablauf
  berücksichtigt werden, ohne einen fiktiven Bankeingang zu behaupten.
- Bestehende Fassungen, manuelle Kontoauszugsbestände und die gesondert
  erfasste Zuführung zur Erhaltungsrücklage behalten ihre Bedeutung. Die
  Berechnung ergänzt die Anzeige, schreibt keine alte Fassung um und erzeugt
  keine zusätzliche Buchung für Vorschuss oder Umbuchung.

## Konflikt mit bisherigen Entscheidungen

ADR-0018 beschreibt das Zuordnungsjahr als Kostenjahr und grenzt es vom
Geldfluss ab. ADR-0019 beschreibt die Kontoauszugsbestände als unabhängig von
Rechnungen und Bewegungen. Die hier beschlossene Jahresbewegungsrechnung hebt
diese Entscheidungen nicht vollständig auf: Sie führt zwei getrennte
Auswertungen ein. Das Zuordnungsjahr bestimmt weiterhin die Kosten, während
das Bewegungsjahr zusammen mit dem Anfangsbestand den berechneten Kontostand
bestimmt. Bei einer undatierten Buchung wird das Zuordnungsjahr nur mangels
Zahlungsjahr für die Kontoauswertung verwendet.
