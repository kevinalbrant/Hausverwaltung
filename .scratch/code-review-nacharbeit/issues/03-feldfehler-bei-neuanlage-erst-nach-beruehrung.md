# 03: Feldfehler bei Neuanlage erst nach erster Berührung

**What to build:** Im „Neue Buchung"-Dialog (und jedem anderen Neuanlage-Formular, das
`Feld` mit `art="name"` oder `Zahlenfeld` mit `meldungFalls` verwendet) sieht die verwaltende
Person beim bloßen Öffnen eines frischen, leeren Formulars künftig keine roten Pflichtfeld-Meldungen
mehr. Verlässt sie ein Pflichtfeld, ohne es auszufüllen (oder mit einem ungültigen Wert, z. B.
Betrag 0,00 €), erscheint die Meldung wie bisher — nur eben erst nach dieser ersten Berührung,
nicht schon vorher. Das gilt pro Feld einzeln: Verlässt sie das Namensfeld, ist nur dessen Meldung
„scharf", das Betragsfeld bleibt still, bis es seinerseits verlassen wurde.

Das ist dieselbe Verzögerung, die `art="plz"` in `src/ui/Feld.tsx` bereits über das lokale
`beruehrt`-Flag hat — `art="name"` und `Zahlenfeld` bekommen dasselbe Muster, aber nur für den
Neuanlage-Fall. Ein Bearbeiten-Formular mit vorbefüllten Werten (z. B. eine bestehende Buchung
ändern) zeigt eine ungültige Angabe weiterhin sofort, ohne dass die Person das Feld erst berühren
muss — jeder angezeigte Wert stammt dort bereits von einem gespeicherten oder eingegebenen Datensatz,
eine sofortige Rückmeldung ist dort weiterhin richtig.

Der Speichern-Knopf bleibt in beiden Fällen (Neuanlage und Bearbeiten) gesperrt, solange ein
Pflichtfeld ungültig ist — nur die sichtbare Meldung ändert ihr Timing, nicht die Sperre.

**Blocked by:** None (can start immediately)

**Status:** resolved

- [x] Ein frisch geöffnetes „Neue Buchung"-Formular zeigt beim Öffnen keine Feldfehler-Meldungen
      (weder für den leeren Text noch für den Betrag 0,00 €), obwohl der Speichern-Knopf gesperrt
      bleibt.
- [x] Wird das Textfeld verlassen, ohne dass Text eingegeben wurde, erscheint „Bitte einen Namen
      eintragen." (oder die passende `meldungLeer`) an genau diesem Feld.
- [x] Wird das Betragsfeld verlassen, während es 0,00 € zeigt, erscheint „Bitte einen Betrag
      ungleich 0,00 € eintragen." an genau diesem Feld — unabhängig davon, ob das Textfeld bereits
      berührt wurde oder nicht.
- [x] Ein Bearbeiten-Formular (z. B. eine bestehende Buchung ändern) zeigt eine ungültige Angabe
      weiterhin sofort beim Öffnen, ohne dass die Person das Feld zuerst verlassen muss.
- [x] Dasselbe Verhalten gilt für jedes andere Formular, das `Feld` mit `art="name"` oder
      `Zahlenfeld` mit `meldungFalls` im Neuanlage-Modus verwendet (z. B. Kostenart, Bankkonto,
      Eigentümer anlegen) — geprüft an mindestens einem weiteren Beispiel neben der Buchung.
- [x] `art="plz"` und `art="datum"`/`art="text"` bleiben in ihrem bestehenden Verhalten unverändert.
- [x] Bestehende Tests laufen unverändert grün; für das neue Timing-Verhalten gibt es keine
      automatisierten UI-Tests nötig (Projekt hat laut Konvention keine UI-Tests), Verifikation
      erfolgt von Hand wie bei vergleichbaren früheren UI-Änderungen.
