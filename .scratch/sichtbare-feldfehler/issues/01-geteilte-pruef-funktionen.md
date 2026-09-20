# 01: Geteilte Prüf-Funktionen für IBAN-Grundform und Pflichtname

**What to build:** Die IBAN-Grundform-Prüfung (zwei Buchstaben Ländercode, zwei Ziffern
Prüfsumme, 11 bis 30 alphanumerische Zeichen) und die Definition eines gültigen Pflichtnamens
(nach dem Trimmen nicht leer) werden als kleine, von Node unabhängige Funktionen in das
bestehende, kontextfreie Eingabeprüfungsmodul gelegt — dasselbe Modul, das schon heute den
geteilten Fehlertyp der Anwendung (`Eingabefehler`) trägt und sowohl von der Gemeinschafts- als
auch von der Vermietungsseite verwendet wird. Die bestehende serverseitige Prüfung (in den
Gemeinschafts-Stammdaten für die IBAN, in der allgemeinen Formprüfung für „Pflichtname") ruft ab
jetzt diese Funktionen auf, statt ihre eigene, lokale Kopie der Regel zu haben. Das Verhalten für
Nutzerinnen ändert sich in diesem Ticket noch nicht — es ist die Grundlage für 04 und 05, die
dieselben Funktionen auch clientseitig aufrufen werden.

**Blocked by:** None (can start immediately)

**Status:** ready-for-agent

- [ ] Die IBAN-Grundform-Prüfung ist eine eigenständige, exportierte Funktion im
      Eingabeprüfungsmodul, ohne Abhängigkeit auf `node:sqlite` oder ein anderes Node-natives
      Modul — sie muss sich gefahrlos auch in den Browser-Bundle importieren lassen.
- [ ] Die Definition eines gültigen Pflichtnamens (nicht leer nach dem Trimmen) ist ebenso eine
      eigenständige, exportierte Funktion im selben Modul.
- [ ] Die bestehende serverseitige IBAN-Prüfung in den Gemeinschafts-Stammdaten ruft diese neue
      Funktion auf, statt die Regel selbst zu formulieren.
- [ ] Die bestehende allgemeine Formprüfung ruft für die Art „Pflichtname" dieselbe neue Funktion
      auf, statt die Regel selbst zu formulieren.
- [ ] Eine neue Testdatei für das Eingabeprüfungsmodul prüft beide Funktionen mit dem bestehenden
      `node:test`-Runner: eine zu kurze IBAN, eine IBAN ohne oder mit ungültigem Ländercode, eine
      rein numerische IBAN, eine formal gültige IBAN mit und ohne Gruppierungs-Leerzeichen, ein
      leerer Name, ein Name aus nur Leerzeichen, ein gültiger Name.
- [ ] Alle bestehenden Tests der Gemeinschafts-Stammdaten und der allgemeinen Formprüfung laufen
      unverändert durch.
