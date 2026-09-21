# 02: `begriffe.ts` nach Themen aufteilen

**What to build:** `src/gemeinschaft/begriffe.ts` (969 Zeilen) bündelt aktuell Typen, Validierung
und Konstanten für praktisch den gesamten Gemeinschaft-Kontext in einer Datei. Ein Entwickler, der
eine neue Kostenart-Regel ändert, soll künftig nicht dieselbe Datei öffnen müssen wie jemand, der
eine Eigentümer- oder Bankverbindungs-Regel ändert.

Die Datei wird nach fachlichen Themen aufgeteilt — Grenzen orientieren sich am bestehenden Inhalt,
z. B. (nicht bindend, tatsächliche Gruppierung nach dem, was beim Lesen der Datei zusammengehört):

- Stammdaten-Typen (Gemeinschaft, Anschrift, Bankverbindung, Dokumentangaben)
- Einheiten/Eigentümer-Typen
- Kostenart/Umlageschlüssel-Typen
- Reine Validierungsfunktionen

Jedes neue Modul liegt weiterhin unter `src/gemeinschaft/`. Aufrufstellen importieren entweder
direkt aus dem neuen, spezifischeren Modul, oder `begriffe.ts` bleibt als reine Re-Export-Fassade
bestehen, falls das den Diff kleiner hält — beide Wege sind zulässig, solange keine Aufrufstelle
mehr importieren muss, als sie tatsächlich braucht, wo das ohne großen Umbau möglich ist.

Keine Verhaltensänderung, keine neuen Typen oder Funktionen — reine Umstrukturierung.

**Blocked by:** None (can start immediately)

**Status:** resolved

- [x] `src/gemeinschaft/begriffe.ts` ist nicht mehr eine einzelne Datei mit allen Typen,
      Validierungen und Konstanten des Kontexts, sondern in mehrere thematisch abgegrenzte Module
      aufgeteilt.
- [x] Keine der bestehenden Typen, Funktionen oder Konstanten ändert Name, Signatur oder Verhalten.
- [x] Alle bestehenden Importe (innerhalb von `src/gemeinschaft/`, aus `src/server/http.ts`, aus
      `src/ui/`, aus `src/vermietung/leseschnittstelle.ts` sofern zutreffend) kompilieren
      unverändert oder wurden auf die neuen Modulpfade angepasst.
- [x] `npm run typecheck`, `npm run lint` und die volle Testsuite (`npm test`) laufen unverändert
      grün.
