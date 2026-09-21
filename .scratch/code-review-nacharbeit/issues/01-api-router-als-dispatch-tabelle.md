# 01: API-Router als Dispatch-Tabelle

**What to build:** `beantworteApi` in `src/server/http.ts` beantwortet dieselben Endpunkte mit
demselben Verhalten wie heute, aber über eine `bereich+methode → Handler`-Nachschlagetabelle statt
über 53 sequentielle `if (bereich === … && methode === …)`-Blöcke. Ein Entwickler, der einen neuen
Endpoint hinzufügt, trägt künftig einen Eintrag in die Tabelle ein, statt die richtige Stelle in
einer 550-Zeilen-Kette zu suchen.

Jeder bestehende Handler-Block hat dasselbe Skelett (Bedingung prüfen → Anwendungsfunktion
aufrufen → `sendeJson`/`liesJson` verwenden) — dieses Skelett wandert unverändert in die
Handler-Funktionen der Tabelle, nur die Fallunterscheidung ändert sich. Fehlerbehandlung
(`Eingabefehler` → 400, sonst 500) bleibt wie heute im aufrufenden `catch` in `erzeugeServer`.

Kein neuer Endpoint, keine Verhaltensänderung — reine Umstrukturierung.

**Blocked by:** None (can start immediately)

**Status:** resolved

- [x] Alle bisherigen API-Endpunkte (siehe bestehende Tests unter `test/`) antworten mit
      identischem Status, Body und Fehlerverhalten wie vor der Umstellung.
- [x] `beantworteApi` enthält keine `if (bereich === … && methode === …)`-Kette mehr, sondern eine
      Tabelle/Map, die `bereich`+`methode`(+ggf. `ohneKennung`/`mitKennung`) auf einen Handler
      abbildet.
- [x] Ein unbekannter `bereich`/`methode`-Kombination liefert weiterhin denselben
      Fehlerstatus/-body wie heute (404 bzw. den bisherigen Fallback am Ende der Funktion).
- [x] Bestehende Server-/API-Tests laufen unverändert grün, keine neuen Tests nötig, da sich nur
      die interne Struktur ändert und das Verhalten durch die bestehende Suite abgedeckt ist.
- [x] `npm run typecheck` und `npm run lint` laufen fehlerfrei.
