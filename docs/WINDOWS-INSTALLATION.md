# Hausverwaltung unter Windows 11 installieren

Die Windows-App läuft auf Windows 11 mit einem x64-Prozessor (Intel oder AMD). Windows auf ARM wird derzeit nicht unterstützt.

## Installation

1. Öffne die [aktuelle GitHub-Veröffentlichung](https://github.com/kevinalbrant/Hausverwaltung/releases/latest) und lade **Hausverwaltung-Windows-x64-Setup.exe** herunter.
2. Starte die Setup-Datei. Sie installiert Hausverwaltung für dein Windows-Benutzerkonto, benötigt keine Administratorrechte und legt einen Eintrag im Startmenü an.
3. Öffne **Hausverwaltung** über das Startmenü.

Der Installer ist nicht signiert. Windows kann deshalb beim Herunterladen oder Öffnen eine Sicherheitsmeldung anzeigen. Lade die Datei nur aus der verlinkten GitHub-Veröffentlichung herunter und prüfe, dass sie **Hausverwaltung-Windows-x64-Setup.exe** heißt. Windows Smart App Control kann die Ausführung unsignierter Apps zusätzlich blockieren.

## Erster Start und Mac-Daten übernehmen

Beim ersten Start kannst du **Leer starten** wählen oder über **Datenbank auswählen …** eine bestehende SQLite-Datei übernehmen. Das funktioniert auch mit einer Sicherung deiner Mac-Datenbank. Die App erstellt eine eigene Kopie und verändert die ausgewählte Quelldatei nicht.

Die Windows-App speichert ihre Daten in `%APPDATA%\Hausverwaltung\hausverwaltung.sqlite`. Das entspricht in der Regel `C:\Users\<Benutzername>\AppData\Roaming\Hausverwaltung\hausverwaltung.sqlite`.

## Sichern und wiederherstellen

Beende Hausverwaltung vollständig und kopiere die Datei `hausverwaltung.sqlite` an einen sicheren Ort. Zum Wiederherstellen wählst du die Sicherungsdatei beim ersten Start über **Datenbank auswählen …** aus. Die App übernimmt wieder eine eigene Kopie.

## Updates und Deinstallation

Für ein Update lädst du die neue Setup-Datei aus der [aktuellen GitHub-Veröffentlichung](https://github.com/kevinalbrant/Hausverwaltung/releases/latest) herunter und startest sie. Deine Datenbank bleibt erhalten. Beim nächsten Start wendet die App neue Datenbankmigrationen automatisch an.

Bei der Deinstallation über **Einstellungen → Apps → Installierte Apps** bleibt die Datenbank erhalten. Wenn du sie ebenfalls löschen möchtest, entferne anschließend den Ordner `%APPDATA%\Hausverwaltung`.
