# Die Mac-App verwendet Electron

Die Hausverwaltung soll auf dem Mac per Doppelklick starten. Electron bündelt die vorhandene React-Oberfläche, die Node-Laufzeit und Chromium, damit derselbe Anwendungscode inklusive SQLite und PDF-Ausgabe direkt aus einer installierbaren App läuft. Für die Mac-App übernimmt das mitgelieferte Chromium den PDF-Druck aus ADR-0007. Im Browserbetrieb gilt ADR-0007 weiter.

Die App-Installation und der Datenbestand werden getrennt verteilt. Die Mac-App speichert die Daten im Benutzerordner unter „Application Support“. Beim ersten Start kann sie eine SQLite-Datei übernehmen und arbeitet danach mit einer eigenen Kopie. Dadurch bleiben personenbezogene Daten außerhalb der DMG, und das Ersetzen der App berührt die Datenbank nicht. Der lokale Einzelplatzbetrieb aus ADR-0004 bleibt die Grundlage.
