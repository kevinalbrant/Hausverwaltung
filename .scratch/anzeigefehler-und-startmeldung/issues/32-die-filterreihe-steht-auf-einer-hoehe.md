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

**Blocked by:** None (can start immediately)

**Status:** ready-for-agent

- [ ] Die vier Beschriftungen der Filterreihe stehen auf einer Höhe
- [ ] Kein Filterfeld überlappt ein anderes
- [ ] Bei schmalem Fenster bricht die Reihe um und läuft nicht aus der Karte
- [ ] Der Knopf „Filter zurücksetzen" steht weiterhin rechts außen
- [ ] Keine feste Pixel- oder rem-Höhe auf den Feldern
- [ ] Die vorhandenen Tests laufen unverändert durch
