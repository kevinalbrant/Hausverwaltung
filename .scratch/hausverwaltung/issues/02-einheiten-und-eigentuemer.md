# 02 — Einheiten und Eigentümer

**What to build:** Die verwaltende Person legt die acht Einheiten des Hauses an — Bezeichnung, Miteigentumsanteil, Wohnfläche — und ordnet jeder Einheit ihren Eigentümer mit Name und Anschrift zu. Sie sieht auf einen Blick, ob die Summe der Miteigentumsanteile den erwarteten Gesamtwert ergibt, damit ein Tippfehler nicht stillschweigend jede spätere Verteilung verfälscht.

Die Einheit ist die kleinste Bezugsgröße jeder Verteilung; sie gehört dem Kontext Gemeinschaft und wird später vom Kontext Vermietung nur referenziert.

**Blocked by:** 01

**Status:** resolved

- [x] Einheiten sind mit Bezeichnung, Miteigentumsanteil und Wohnfläche anleg-, änder- und auflistbar
- [x] Je Einheit ist genau ein Eigentümer mit Name und Anschrift hinterlegt
- [x] Die Summe der Miteigentumsanteile wird angezeigt und weicht sie vom hinterlegten Gesamtwert ab, ist das sichtbar — ohne die Eingabe zu blockieren
- [x] Ein Eigentümer kann mehrere Einheiten besitzen
- [x] Die Wohnfläche ist erfasst, auch wenn sie erst später als Umlageschlüssel gebraucht wird

## Comments

**Umgesetzt.** Die Einheiten liegen im Kontext Gemeinschaft und sind über Seam A erreichbar:
`eigentuemerAnlegen`/`eigentuemerAendern` und `einheitAnlegen`/`einheitAendern`/`einheitenuebersicht`.

Festlegungen, die folgende Tickets erben:

- Der **Eigentümer ist ein eigener Datensatz**, die Einheit verweist auf ihn. Nur so besitzt ein
  Eigentümer mehrere Einheiten, ohne dass eine Adressänderung an zwei Stellen gepflegt wird — und
  Ticket 12 (Eigentümerwechsel) kann die Zuordnung später datieren, statt sie zu erfinden.
- Die **Wohnfläche** ist ganzzahlig in Quadratdezimetern gespeichert (72,45 m² sind 7245), aus
  demselben Grund, aus dem Geldbeträge in Cent geführt werden: sie ist Gewicht einer Verteilung.
  Die Oberfläche zeigt und liest Quadratmeter mit zwei Nachkommastellen.
- Der **Gesamtwert der Miteigentumsanteile** ist ein Stammdatum der Gemeinschaft (Vorbelegung 1000),
  kein fester Wert im Programm. `einheitenuebersicht()` liefert Summe, Gesamtwert und das Merkmal
  `miteigentumsanteileWeichenAb`; ohne erfasste Stammdaten ist der Gesamtwert `null` und es gibt
  nichts zu vergleichen. Eine Abweichung wird nie zum Grund, eine Eingabe abzuweisen.
- `einheitenuebersicht()` ist die **eine** Auskunft über den Bestand und führt die Eigentümer mit,
  auch die ohne Einheit. So muss die HTTP-Schicht nichts zusammensetzen — sie soll nichts
  entscheiden, und zwei getrennte Abrufe könnten zwei Stände sehen.
- Der Kontext Gemeinschaft ist in Module geschnitten: `begriffe.ts` (Typen der Fachsprache und die
  Formprüfung), `stammdaten.ts`, `einheiten.ts`. `anwendung.ts` ist nur noch die Schnittstelle.
- Die Oberfläche hat jetzt zwei Seiten (`Anwendung.tsx`); die HTTP-Schicht kennt
  `/api/einheiten` und `/api/eigentuemer` und gibt nach jeder Änderung die vollständige Übersicht
  zurück.
- `Zahlenfeld` (`src/ui/Feld.tsx`) meldet eine unlesbare Eingabe als `null` und sperrt das
  Speichern, statt still den zuletzt brauchbaren Wert zu übernehmen: „12,5" Miteigentumsanteile
  sind keine 13. Der stumme Tippfehler ist der Fehler, gegen den dieses Ticket geschrieben ist.
- `test/hilfen/anwendung.ts` bringt `beispielEigentuemer` und `legeAchtEinheitenAn()` mit — die acht
  Einheiten des Hauses mit Anteilen, die sich zu 1000 ergänzen, als Aufbau für alle Verteilungstests.

Nicht umgesetzt, weil vom Ticket nicht verlangt: das Löschen von Einheiten und Eigentümern.
