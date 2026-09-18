# 32 — Die Filterreihe steht auf einer Höhe

**What to build:** Über den Buchungen steht eine Reihe aus vier Feldern: „Von", „Bis", „Kostenart",
„Bankkonto". Sie soll eine Zeile sein und ist keine. Die Beschriftungen „Von" und „Bis" stehen auf
anderer Höhe als „Kostenart" und „Bankkonto", und das Datumsfeld „Bis" schiebt sich unter das Feld
daneben.

Zwei Ursachen liegen darunter. Die Reihe richtet ihre Beschriftungsblöcke an deren **Unterkante**
aus; Chromes Datumsfeld ist höher als ein Auswahlfeld, also liegen die Oberkanten — und damit die
Beschriftungen — verschieden. Und die Obergrenze für die Breite sitzt auf dem **Beschriftungsblock**
statt auf dem **Feld** darin, sodass das Feld über seinen Block hinauswachsen und das nächste
überlappen kann.

Nach diesem Ticket stehen die vier Beschriftungen auf einer Höhe, und kein Feld überlappt ein
anderes. In einem schmalen Fenster bricht die Reihe weiterhin sauber um, statt aus der Karte zu
laufen.

Welche Deklarationen das beheben, wird im Browser nachgemessen und nicht aus dem Stylesheet
erschlossen: die beiden Ursachen sind benannt, die Behebung gehört an den Bildschirm. Eine feste
Höhe auf den Feldern ist dabei ausdrücklich nicht der Weg — eine Zahl, die bei anderer Schriftgröße
wieder bricht, ist kein behobener Fehler, sondern ein vertagter.

Geprüft wird von Hand im Browser — die Oberfläche hat keine Tests und bekommt für diese Änderung
auch keine.

**Gemessen beim Bauen:** Die erste Ursache stimmte — Datumsfeld 40 Pixel hoch, Auswahlfeld 35, an
der Unterkante ausgerichtet standen die Beschriftungen auf 248 und 253. Die zweite nicht: nicht die
Obergrenze auf dem Beschriftungsblock war schuld, sondern dass ein `input` Innenabstand und Rahmen
nicht zu seiner Breite zählte und ein `select` schon — 163 gegen 142 Pixel bei gleichem Platz.
Behoben ist es an dieser Ursache und damit für jedes Feld der Oberfläche; die Felder aller
Formulare sind seither rund zwanzig Pixel schmaler und halten die Obergrenzen ein, die das
Stylesheet ihnen ohnehin zuschrieb.

**Blocked by:** None (can start immediately)

**Status:** resolved

- [x] Die vier Beschriftungen der Filterreihe stehen auf einer Höhe
- [x] Kein Filterfeld überlappt ein anderes
- [x] Bei schmalem Fenster bricht die Reihe um und läuft nicht aus der Karte
- [x] Der Knopf „Filter zurücksetzen" steht weiterhin rechts außen
- [x] Keine feste Pixel- oder rem-Höhe auf den Feldern
- [x] Die vorhandenen Tests laufen unverändert durch
