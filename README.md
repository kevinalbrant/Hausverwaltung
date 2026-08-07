# Hausverwaltung

Werkzeug für die Selbstverwaltung einer einzelnen, verwalterlosen Wohnungseigentümergemeinschaft.
Läuft lokal auf dem Rechner der verwaltenden Person, bedient im Browser, Daten in einer SQLite-Datei
daneben (siehe `docs/adr/0004-lokale-anwendung-mit-sqlite.md`).

## Starten

```sh
npm install
npm start
```

Danach `http://127.0.0.1:4173` im Browser öffnen.

Die Daten liegen in `hausverwaltung.sqlite` im Projektverzeichnis. **Sicherung ist das Kopieren
dieser einen Datei.**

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
| `src/server/`       | Dünner HTTP-Adapter ohne fachliche Entscheidungen; startet die Anwendung.        |
| `src/ui/`           | Oberfläche (React), gebaut von Vite nach `dist/`.                               |
| `test/`             | Tests, die ausschließlich über die Anwendungsschnittstellen sprechen.            |
| `test/hilfen/`      | Frische Datenbank je Test und die Aufbau-Bausteine `beispielStammdaten`, `beispielEigentuemer`, `legeAchtEinheitenAn()`. |

Fachliche Begriffe und Kontextgrenzen: `CONTEXT-MAP.md` und die `CONTEXT.md` je Kontext.
Schema-Änderungen sind immer eine **zusätzliche** Migration in `src/datenbank/migrationen.ts`;
veröffentlichte Migrationen werden nie geändert.
