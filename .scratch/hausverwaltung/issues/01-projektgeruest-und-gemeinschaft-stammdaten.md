# 01 — Projektgerüst und Gemeinschaft-Stammdaten

**What to build:** Die verwaltende Person startet das Werkzeug auf ihrem Rechner, öffnet es im Browser, trägt Name, Adresse und Bankverbindung der Gemeinschaft ein, schließt das Fenster und findet die Angaben beim nächsten Start wieder.

Dieses Ticket legt zugleich das Fundament, auf dem alle weiteren aufsetzen: lokal laufender Server, Oberfläche im Browser, SQLite als einzelne Datei mit versionierten Migrationen, und die Testeinrichtung mit einer frischen Datenbank je Test. Es ist der schmalste mögliche Durchstich durch alle Schichten — bewusst fachlich fast leer, damit die Verkabelung einmal sauber steht.

Siehe ADR-0004 (lokale Anwendung, SQLite, kein Hosting) und `CONTEXT-MAP.md`.

**Blocked by:** None — can start immediately.

**Status:** ready-for-agent

- [x] Die Anwendung startet mit einem Befehl und ist im Browser bedienbar
- [x] Es gibt genau eine Gemeinschaft; Name, Adresse und Bankverbindung sind erfass- und änderbar
- [x] Die Daten liegen in einer einzelnen SQLite-Datei und überleben einen Neustart
- [x] Schema-Änderungen laufen über versionierte Migrationen, nicht über ein Zurücksetzen der Datei
- [x] Es existiert die Anwendungsschnittstelle des Kontexts Gemeinschaft als Testeinstieg (Seam A); die HTTP-Schicht ruft sie nur auf und entscheidet nichts
- [x] Tests laufen gegen eine echte SQLite-Datenbank, die je Test frisch ist — keine Attrappen
- [x] Ein Test erteilt fachliche Aufträge über die Anwendungsschnittstelle und kennt weder Tabellennamen noch interne Funktionen

## Comments

**Umgesetzt.** `npm start` baut die Oberfläche und startet den lokalen Server auf
`http://127.0.0.1:4173`; die Daten liegen in `hausverwaltung.sqlite` daneben.

Technische Festlegungen, die alle weiteren Tickets erben:

- Node ≥ 24 ohne Build-Schritt für Server und Tests (native TypeScript-Ausführung), SQLite aus
  `node:sqlite` — keine nativen Abhängigkeiten. Nur die Oberfläche wird von Vite gebaut.
- Seam A ist `gemeinschaftAnwendung(datenbankpfad)` in `src/gemeinschaft/anwendung.ts`. Die
  HTTP-Schicht (`src/server/http.ts`) reicht nur durch: `GET`/`PUT /api/gemeinschaft`.
- Migrationen sind eine Liste in `src/datenbank/migrationen.ts`, angewendet über die Tabelle
  `schema_migrationen`. Veröffentlichte Migrationen werden nie geändert.
- Testeinrichtung in `test/hilfen/anwendung.ts`: `frischeAnwendung()` für eine Datenbank im
  Speicher je Test, `frischeDatenbankdatei()` für Tests über einen Neustart hinweg.
