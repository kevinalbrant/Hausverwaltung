# 18 — Formular-Haken

**What to build:** `aendere`, `schliessen` und der `hinweis`-Zustand stehen in zwölf Seiten wortgleich. Sie werden in einen Haken gezogen, und die drei Seiten werden darauf umgestellt, die als nächstes angefasst werden: **Verteilung** (Ticket 21), **Betriebskosten** (Ticket 23) und **Mietverhältnisse**. Für die verwaltende Person ändert sich nichts — die Seiten verhalten sich beim Öffnen, Speichern, Melden und Schließen wie zuvor.

Die Tickets 05, 06 und 07 haben das dreimal vertagt. Ticket 05 setzte die Bedingung „sobald jemand die fünfte Seite anlegt"; Ticket 06 stellte fest, dass sie eingetreten ist, und schrieb „gehört als eigenes Ticket vor die nächste neue Seite". Danach kamen die Seiten 6 bis 12. Dieses Ticket ist der Prefactor: es macht die Änderung leicht, damit 21 und 23 die leichte Änderung sein können.

**Nicht** Teil dieses Tickets: alle zwölf Seiten in einem Zug, und ein Testnetz für die Oberfläche. Die Spezifikation schließt automatisierte Tests für die Oberfläche aus, weil sie keine Entscheidungen enthält; eines nur für diesen Umbau zu bauen, kehrte eine dokumentierte Entscheidung um und hinterließe Tests, die niemand pflegt. Die übrigen neun Seiten ziehen nach, wenn sie ohnehin angefasst werden.

**Blocked by:** None — can start immediately

**Status:** ready-for-agent

- [x] Der wiederholte Formularzustand steht an einer Stelle statt in zwölf
- [x] `VerteilungSeite`, `BetriebskostenSeite` und `MietverhaeltnisseSeite` benutzen ihn
- [x] Das sichtbare Verhalten dieser drei Seiten ändert sich nicht — Öffnen, Speichern, Melden, Schließen wie zuvor
- [x] Die übrigen neun Seiten bleiben unverändert und funktionsfähig
- [x] Kein neuer Test; die bestehenden 248 bleiben grün

## Comments

Die Seitenauswahl folgt dem, was danach kommt, und nicht der Zahl der Wiederholungen. Nach Wiederholungszahl auszuwählen wäre willkürlich gewesen: der Haken zahlt sich dort aus, wo als Nächstes jemand ein Formular anfasst.
