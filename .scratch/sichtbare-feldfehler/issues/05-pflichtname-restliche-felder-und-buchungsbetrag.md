# 05: Pflichtname-Feldart auf die restlichen Felder ausgeweitet, Buchungsbetrag und IBAN sichtbar gemacht

**What to build:** Die in Ticket 04 eingeführte Pflichtname-Feldart wird auf die verbleibenden
Pflichtnamen-Felder der Anwendung angewendet: Eigentümername, Einheit-Bezeichnung,
Gemeinschaftsname und Mietername. Im Buchungsformular löst sie die bisherige, unsichtbare Sperre
am Buchungstext ab (der Speichern-Knopf war schon vorher gesperrt, ohne dass ersichtlich war,
warum) und bekommt zusätzlich eine sichtbare, gleich gestaltete Behandlung für die Regel „Betrag
darf nicht 0,00 € sein" (bisher ebenfalls nur eine stille Sperre ohne Erklärung am Feld). Im
Gemeinschaft-Formular läuft außerdem die IBAN-Grundform-Prüfung aus Ticket 01 ab jetzt schon beim
Verlassen des Feldes, mit derselben optischen Sprache, statt erst beim Speichern serverseitig
abgewiesen zu werden. Danach verhält sich jedes Pflichtnamen-Feld der Anwendung gleich, und die
Betrag- und IBAN-Regeln sind an ihrem Feld sichtbar, nicht nur am Zustand des Speichern-Knopfs.

**Blocked by:** 04 (Pflichtname-Feldart, erste Anwendung auf Kostenart und Bankkonto)

**Status:** ready-for-agent

- [ ] Im Eigentümer-Formular bleibt „Speichern" gesperrt und das Namensfeld rot markiert, solange
      der Name leer ist.
- [ ] Im Einheit-Formular gilt dasselbe für die Bezeichnung, zusätzlich zur bestehenden Sperre für
      Miteigentumsanteil und Wohnfläche.
- [ ] Im Gemeinschaft-Formular gilt dasselbe für den Namen der Gemeinschaft.
- [ ] Im Mietverhältnis-Formular gilt dasselbe für den Namen des Mieters.
- [ ] Im Buchungsformular zeigt das Textfeld bei leerem Text denselben roten Rahmen und dieselbe
      Inline-Meldung wie die übrigen Pflichtnamen-Felder, nicht mehr nur einen stillschweigend
      gesperrten Knopf.
- [ ] Im Buchungsformular zeigt das Betragsfeld bei einem Betrag von genau 0,00 € einen roten
      Rahmen und eine Inline-Meldung; ein negativer Betrag als Abfluss bleibt weiterhin ohne
      Beanstandung möglich.
- [ ] Im Gemeinschaft-Formular zeigt das IBAN-Feld beim Verlassen mit einer offensichtlich falsch
      aufgebauten IBAN (zu kurz, kein Ländercode, nur Ziffern) einen roten Rahmen und eine
      Inline-Meldung, bevor überhaupt „Speichern" gedrückt wird.
- [ ] Eine formal gültige IBAN wird dabei weiterhin angenommen, mit und ohne
      Gruppierungs-Leerzeichen wie auf einem Kontoauszug.
- [ ] Alle sechs betroffenen Formulare speichern eine vollständige, gültige Eingabe weiterhin
      klaglos.
