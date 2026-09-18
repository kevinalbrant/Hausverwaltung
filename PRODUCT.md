# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Der verwaltende Eigentümer einer einzelnen, verwalterlosen Wohnungseigentümergemeinschaft (acht
Einheiten) — der einzige Nutzer der Anwendung. Er führt die Gemeinschaft ohne professionelle
Hausverwaltung und nutzt die Oberfläche lokal an seinem eigenen Rechner (`http://127.0.0.1:4173`).
Ein Teil der Einheiten ist vermietet; dafür rechnet derselbe Nutzer als Vermieter gegenüber seinen
Mietern ab.

## Product Purpose

Werkzeug zur Selbstverwaltung einer einzelnen WEG: verwaltet das Geld der Gemeinschaft, verteilt
Kosten auf die Einheiten, rechnet gegenüber den Eigentümern ab (Kontext Gemeinschaft) und rechnet
für vermietende Eigentümer die umlagefähigen Kosten gegenüber deren Mietern ab (Kontext
Vermietung). Erfolg heißt: korrekte, nachvollziehbare Abrechnungen und Dokumente, die der Nutzer
ohne externe Hausverwaltung erzeugen und verschicken kann.

## Positioning

Ein Ein-Personen-Werkzeug für eine einzelne verwalterlose WEG, kein Mehrmandanten-Hausverwaltungs-
SaaS. Läuft lokal, Daten in einer einzigen SQLite-Datei neben der Anwendung; Sicherung ist das
Kopieren dieser Datei (siehe `docs/adr/0004-lokale-anwendung-mit-sqlite.md`). Gesetzliche Regeln
(WEG, HeizkostenV, BetrKV) sind Voreinstellungen, keine Invarianten — Abweichungen werden
festgehalten statt verhindert.

## Operating Context

Lokale Desktop-Nutzung im Browser durch eine Person, kein Mehrbenutzerbetrieb, keine Cloud.
Zwei fachliche Kontexte auf denselben Zahlen, aber unterschiedlichen Regeln: Gemeinschaft und
Vermietung (`CONTEXT-MAP.md`, `src/gemeinschaft/CONTEXT.md`). Ausdrücklich nicht enthalten:
Eigentümerversammlung, Protokolle, Beschluss-Sammlung — das findet außerhalb der Software statt.
Erzeugte Dokumente (Abrechnungen, Wirtschaftsplan, Nachweise) werden als HTML dargestellt und über
einen bereits installierten Chrome/Chromium/Edge zu PDF gedruckt
(`docs/adr/0007-pdf-druck-durch-einen-installierten-browser.md`).

## Capabilities and Constraints

- Node ≥ 24, Server und Tests laufen ohne Build-Schritt direkt aus TypeScript, SQLite über
  `node:sqlite`; nur die Oberfläche (React) wird von Vite gebaut.
- Schema-Änderungen sind stets zusätzliche Migrationen (`src/datenbank/migrationen.ts`);
  veröffentlichte Migrationen werden nie geändert.
- Fassungen (Jahresabrechnung, Nachweis) frieren Zahlen ein, nicht das Layout
  (`docs/adr/0005-fassungen-frieren-zahlen-ein-nicht-das-layout.md`).
- Die Oberfläche ist die einzige Brücke zwischen den beiden Kontexten
  (`docs/adr/0012-die-oberflaeche-ist-die-einzige-bruecke-zwischen-den-kontexten.md`).
- Keine besonderen Barrierefreiheits-Anforderungen über Web-Standards hinaus bekannt (bestätigt).

## Brand Commitments

Keine — rein funktionale Gestaltung, keine Markenvorgaben (bestätigt).

## Evidence on Hand

Keine echten Nutzungsdaten oder Testimonials als Belege; laufende Anwendung mit echter
SQLite-Datenbank (`hausverwaltung.sqlite`) und Dokumenten-Schnappschüssen unter
`test/schnappschuesse/` als Anschauungsmaterial für erzeugte Dokumente.

## Product Principles

- Ein Nutzer, ein Rechner, eine Datei: keine Mehrbenutzer- oder Cloud-Architektur.
- Gesetzliche Regeln sind Voreinstellungen, keine Invarianten — Abweichungen sichtbar machen statt
  blockieren.
- Veröffentlichte Zahlen und Migrationen sind unveränderlich; Korrekturen laufen additiv.
- Die zwei Kontexte (Gemeinschaft, Vermietung) bleiben in der Fachlogik getrennt und nur über die
  Oberfläche verbunden.
- Nachvollziehbarkeit vor Bequemlichkeit: Dokumente und Abrechnungen müssen belegbar sein.

## Accessibility & Inclusion

Keine über allgemeine Web-Standards hinausgehende Anforderung bekannt (bestätigt).
