# Hausverwaltung auf dem Mac installieren

Diese Ausgabe läuft auf Macs mit Apple Silicon und macOS 13 Ventura oder neuer.

1. Lade die DMG von der [aktuellen GitHub-Veröffentlichung](https://github.com/kevinalbrant/Hausverwaltung/releases/latest) herunter und öffne sie im Finder.
2. Ziehe **Hausverwaltung** auf **Programme** und wirf das geöffnete Laufwerk aus.
3. Öffne **Hausverwaltung** im Ordner **Programme**.
4. Wähle beim ersten Start **Leer starten**, um deine Stammdaten unter **Gemeinschaft** zu erfassen und zu speichern. Wenn du eine vorhandene SQLite-Datei übernehmen möchtest, wähle **Datenbank auswählen …**. Die App arbeitet danach mit einer eigenen Kopie.

Diese Ausgabe besitzt keine Apple-Notarisierung. Wenn macOS das Öffnen der Hausverwaltung aus der GitHub-Veröffentlichung blockiert, öffne **Systemeinstellungen → Datenschutz & Sicherheit** und klicke bei der Meldung zur Hausverwaltung auf **Dennoch öffnen**. [Apple-Hilfe zum Öffnen von Apps](https://support.apple.com/de-de/102445)

Die Mac-App speichert die Daten unter `~/Library/Application Support/Hausverwaltung/hausverwaltung.sqlite`. Für eine Sicherung beendest du die App und kopierst diese Datei. Du erreichst den Ordner im Finder mit **Gehe zu → Gehe zum Ordner …**.
