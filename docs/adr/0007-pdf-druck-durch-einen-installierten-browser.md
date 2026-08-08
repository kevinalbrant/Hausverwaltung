# PDFs werden von einem bereits installierten Browser gedruckt

Die Dokumente entstehen als HTML mit eingebettetem CSS und werden von einem Headless-Browser zu PDF gedruckt. Dieser Browser wird **nicht mitgeliefert**: die Anwendung sucht Chrome, Chromium oder Edge an den üblichen Orten des Systems; `HAUSVERWALTUNG_BROWSER` benennt bei Bedarf einen anderen. Ein Paket wie Puppeteer, das ein eigenes Chromium herunterlädt, wird bewusst nicht verwendet.

Das Programm läuft lokal auf dem Rechner einer einzigen verwaltenden Person (ADR-0004), die einen Browser hat — sie bedient die Anwendung damit. Ein zweites, hundert Megabyte großes Chromium daneben zu legen wäre für ein Werkzeug dieser Größe ein hoher Preis für dasselbe Ergebnis, und jede Aktualisierung des Pakets wäre ein erneuter Download.

## Konsequenzen

- Fehlt ein Browser, entsteht kein PDF. Die Meldung nennt deshalb nicht nur den Fehlschlag, sondern die in Frage kommenden Browser und die Umgebungsvariable, mit der sich ein eigener benennen lässt.
- Das gedruckte Ergebnis hängt von der Version des installierten Browsers ab. Für Tabellen und Text in einem selbst geschriebenen Stylesheet ist das folgenlos; Layout-Merkmale, die nur eine Version kennt, sind zu meiden.
- Ein Dokument muss in sich geschlossen sein — Stylesheet eingebettet, keine Schrift und kein Bild von außen. Der druckende Browser bekommt eine `file:`-Adresse und kein Netz.
- Getestet wird das erzeugte HTML, nicht das PDF. Die PDF-Bytes sind das Werk des Browsers; sie zu prüfen hieße, seine Version zu prüfen.
