# 26 — Löschen für Einheit, Eigentümer, Mietverhältnis und Bankkonto

**What to build:** Löschen gibt es für Kostenart, Buchung, Umbuchung, Vorschuss, Heizkostenbetrag und geleistete Vorauszahlung — nicht für Einheit, Eigentümer, Mietverhältnis und Bankkonto. Eine versehentlich angelegte Einheit ist durch die Anwendung nicht mehr fortzuschaffen; wer sich vertippt, lebt mit der Zeile oder öffnet die Datenbankdatei.

Nach diesem Ticket tragen alle vier dieselbe Regel wie die Kostenart: löschbar, solange nichts darauf verweist. Die Prüfung bleibt bei der Datenbank, deren Fremdschlüssel jeden Verweis kennen — auch die, die erst spätere Migrationen mitbringen —, und ein Anstoß wird in einen Eingabefehler übersetzt, der sagt, dass etwas verweist. Eine hier gepflegte Liste der verweisenden Tabellen veraltete genau dann, wenn sie gebraucht würde. Die Oberfläche fragt vorher, wie bei Buchung, Kostenart und Vorschuss schon.

Die **Eigentumszuordnung** ist dabei kein Verweis. Sie wird datiert geführt, weil sie sich ändert — nicht, weil sie ohne ihre Einheit bestünde; jede Einheit trägt seit ihrem Anlegen mindestens eine, und als Verweis gezählt machte sie ausnahmslos jede Einheit unlöschbar, auch die vor einer Minute entstandene. Sie wird deshalb mit ihrer Einheit gelöscht. Das ist **ADR-0014**, weil ein späterer Leser sonst stolpert: sie sieht überall sonst aus wie ein eigener Gegenstand.

Was jeweils verweist, ist damit: bei der **Einheit** Buchung, Vorschuss, Personenzahl, fester Anteil, Mietverhältnis und Heizkostenbetrag; beim **Eigentümer** die Einheit, die ihm gehört, und der Vorschuss von ihm; beim **Mietverhältnis** Heizkostenbetrag und geleistete Vorauszahlung; beim **Bankkonto** Buchung, Umbuchung und Vorschuss.

**Blocked by:** None (can start immediately)

**Status:** ready-for-agent

- [ ] Einheit, Eigentümer, Mietverhältnis und Bankkonto sind löschbar, solange nichts darauf verweist
- [ ] Ein Löschversuch auf einen Gegenstand mit Verweis wird mit einem Eingabefehler abgewiesen, der den Grund nennt
- [ ] Die Eigentumszuordnungen einer Einheit werden mit ihr gelöscht und gelten nicht als Verweis
- [ ] Eine Einheit mit Buchung, Vorschuss, Personenzahl, festem Anteil, Mietverhältnis oder Heizkostenbetrag bleibt bestehen
- [ ] Die Prüfung liegt bei den Fremdschlüsseln und nicht in einer gepflegten Liste
- [ ] Die Oberfläche fragt vor jedem der vier Löschvorgänge
- [ ] ADR-0014 begründet, warum die Eigentumszuordnung mit ihrer Einheit stirbt
