# Hausverwaltung unter Windows 11 installieren

Diese Ausgabe läuft auf Windows 11 (64 Bit).

1. Öffne die [Windows-Veröffentlichungen auf GitHub](https://github.com/kevinalbrant/Hausverwaltung/releases) und lade `Hausverwaltung-…-Windows-x64-Setup.exe` sowie bei Bedarf die Anleitung herunter.
2. Öffne die Setup-Datei und folge dem Installationsassistenten. Die App wird standardmäßig nur für dein Windows-Konto unter `%LOCALAPPDATA%\Programs\Hausverwaltung` installiert; Administratorrechte sind nicht nötig.
3. Beende den Assistenten. Du findest **Hausverwaltung** im Startmenü und als Verknüpfung auf dem Desktop.
4. Beim ersten Start wählst du **Leer starten**, um deine Stammdaten zu erfassen, oder **Datenbank auswählen …**, um eine vorhandene SQLite-Datei zu übernehmen. Die App arbeitet danach mit einer eigenen Kopie.

Die App speichert ihre Daten unter `%APPDATA%\Hausverwaltung\hausverwaltung.sqlite`. Für eine Sicherung beendest du die App und kopierst diese Datei. Du erreichst den Ordner im Explorer über die Adresszeile mit `%APPDATA%\Hausverwaltung`.

## Eigenen Build erstellen

Installiere [Node.js 24 oder neuer](https://nodejs.org/) und [NSIS](https://nsis.sourceforge.io/Download). Führe dann in PowerShell im Projektordner aus:

```powershell
npm ci
npm run build:windows
```

Das Setup für Windows x64 liegt danach in `output\windows\`.
