# 08 — Erhaltungsrücklage

**What to build:** Die Erhaltungsrücklage ist gleichzeitig ein Vermögensbestand und ein Kostenposten, und beides sauber zu trennen ist der häufigste Fehler in selbstgebauten Abrechnungen. Nach diesem Ticket kann die verwaltende Person:

- eine **Umbuchung** zwischen zwei eigenen Bankkonten erfassen — die Zuführung zur Rücklage wird dadurch ein sichtbarer Vorgang und keine Kosten aus dem Nichts;
- eine **Entnahme** aus der Rücklage für eine Erhaltungsmaßnahme buchen, ohne dass der Betrag ein zweites Mal auf die Eigentümer verteilt wird — die Eigentümer haben ihn über die Zuführungen früherer Jahre bereits bezahlt;
- den **Stand der Erhaltungsrücklage** in der Vermögensübersicht gesondert ausgewiesen sehen, gleichzeitig aber als Teil des Gesamtvermögens.

Der Ausschluss von der Umlage kommt aus dem Umlage-Merkmal der Buchung, das aus dem Kontozweck vorbelegt wurde (Ticket 04). Dieses Ticket stellt sicher, dass die Wirkung bis in die Abrechnung durchschlägt.

**Blocked by:** 07

**Status:** ready-for-agent

- [ ] Eine Umbuchung zwischen zwei eigenen Bankkonten ist als ein Vorgang erfassbar und erzeugt einen Ab- und einen Zufluss
- [ ] Umbuchungen gehen nie in die Kostenverteilung ein, unabhängig vom Umlage-Merkmal
- [ ] Die Zuführung zur Erhaltungsrücklage erscheint in der Jahresabrechnung als Kostenposten
- [ ] Eine Entnahme aus der Rücklage erscheint nicht erneut in der Kostenverteilung
- [ ] Die Vermögensübersicht weist den Stand der Erhaltungsrücklage gesondert aus und zählt ihn zugleich ins Gesamtvermögen
- [ ] Ein Test deckt den Fall ab: Zuführung in Jahr 1, Entnahme für eine Maßnahme in Jahr 2, keine Doppelbelastung der Eigentümer
