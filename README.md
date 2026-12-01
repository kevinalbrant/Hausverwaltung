# Hausverwaltung

Werkzeug für die Selbstverwaltung einer einzelnen, verwalterlosen Wohnungseigentümergemeinschaft.
Läuft lokal als Mac-App oder im Browser und speichert die Daten in einer SQLite-Datei.

## Mac-App

Die [aktuelle Ausgabe auf GitHub](https://github.com/kevinalbrant/Hausverwaltung/releases/latest) enthält
die DMG und die [Installationsanleitung als PDF](output/pdf/Installationsanleitung-Hausverwaltung-macOS.pdf).
Sie läuft auf Macs mit Apple Silicon und macOS 13 Ventura oder neuer.

Für einen eigenen Build auf macOS führe `npm ci` und `npm run build:mac` aus. Die DMG liegt anschließend
in `output/macos/`.

## Windows-App

Bei einer GitHub-Veröffentlichung werden der Windows-11-x64-Installer und die Installationsanleitung automatisch an die [Veröffentlichung](https://github.com/kevinalbrant/Hausverwaltung/releases/latest) angehängt. Die Anleitung steht als [Markdown](docs/WINDOWS-INSTALLATION.md) und [PDF](output/pdf/Installationsanleitung-Hausverwaltung-Windows-11.pdf) bereit. Der Installer wird pro Benutzer installiert und ist nicht signiert.

Für einen eigenen Windows-Build führe `npm ci` und `npm run build:windows` aus. Der Installer liegt anschließend
in `output/windows/`.

## Im Browser starten

```sh
npm install
npm start
```

Danach `http://127.0.0.1:4173` im Browser öffnen.

Die Daten liegen in `hausverwaltung.sqlite` im Projektverzeichnis. **Sicherung ist das Kopieren
dieser einen Datei.**

Zum Drucken der PDF-Dokumente wird ein bereits installierter Chrome, Chromium oder Edge verwendet
(siehe `docs/adr/0007-pdf-druck-durch-einen-installierten-browser.md`). Liegt er an keinem der
üblichen Orte, nennt `HAUSVERWALTUNG_BROWSER` den Pfad zu einem vorhandenen.

## Entwicklung

```sh
npm test        # Tests gegen eine echte SQLite-Datenbank, je Test frisch
npm run typecheck
```

Node ≥ 24 wird vorausgesetzt: der Server und die Tests laufen ohne Build-Schritt direkt aus den
TypeScript-Quellen, und SQLite kommt aus `node:sqlite`. Nur die Oberfläche wird von Vite gebaut.

## Aufbau

| Pfad             | Rolle                                                                              |
| ---------------- | ---------------------------------------------------------------------------------- |
| `src/gemeinschaft/` | Kontext Gemeinschaft. `anwendung.ts` ist die Anwendungsschnittstelle — Seam A; `begriffe.ts` die Typen der Fachsprache, daneben je Thema ein Modul. |
| `src/vermietung/`   | Kontext Vermietung (noch ohne Code) — Seam B.                                   |
| `src/datenbank/`    | SQLite-Zugang und versionierte Migrationen.                                     |
| `src/dokumente/`    | Die erzeugten Dokumente als HTML samt Satz des Blattes, und der Druck zu PDF.        |
| `src/darstellung/`  | Wie Beträge, Tage und Fachbegriffe erscheinen — gemeinsam für Bildschirm und Dokument. |
| `src/server/`       | Dünner HTTP-Adapter ohne fachliche Entscheidungen; startet die Anwendung.        |
| `src/ui/`           | Oberfläche (React), gebaut von Vite nach `dist/`.                               |
| `test/`             | Tests, die ausschließlich über die Anwendungsschnittstellen sprechen.            |
| `test/hilfen/`      | Frische Datenbank je Test und die Aufbau-Bausteine `beispielStammdaten`, `beispielEigentuemer`, `legeAchtEinheitenAn()`. |
| `test/schnappschuesse/` | Je Dokumenttyp das erzeugte HTML, im Browser ansehbar. Erneuern mit `node --test --test-update-snapshots "test/**/*.test.ts"`. |

Fachliche Begriffe und Kontextgrenzen: `CONTEXT-MAP.md` und die `CONTEXT.md` je Kontext.
Schema-Änderungen sind immer eine **zusätzliche** Migration in `src/datenbank/migrationen.ts`;
veröffentlichte Migrationen werden nie geändert.
