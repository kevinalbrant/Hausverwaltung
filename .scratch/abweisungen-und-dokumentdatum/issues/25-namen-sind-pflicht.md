# 25 — Namen sind Pflicht, Fließtext nicht

**What to build:** Eine Kostenart ohne Bezeichnung wird heute kommentarlos angelegt. Sie erscheint namenlos in Gesamtaufstellung und Einzelabrechnung, und daneben passt eine zweite aus lauter Leerzeichen — die Eindeutigkeit des Namens, die das Modell verlangt, hält eine leere Zeichenkette von einer aus drei Leerzeichen nicht auseinander. Beim dritten Versuch meldet die Anwendung „Es gibt bereits eine Kostenart „"." Dasselbe gilt für Einheit, Eigentümer, Bankkonto, Gemeinschaft und Mieter.

Nach diesem Ticket unterscheidet die Formprüfung zwei Arten von Text. Ein **Name** benennt einen Gegenstand und muss nach dem Beschneiden Zeichen enthalten: Bezeichnung der Kostenart, der Einheit und des Bankkontos, Name des Eigentümers, der Gemeinschaft und des Mieters. Er wird beschnitten gespeichert, damit die Eindeutigkeit nicht an einem Leerzeichen scheitert. **Fließtext** darf fehlen und bleibt, wie er ist: Anschreiben, Kopfzeile, Fußzeile — und die Bestandteile jeder Anschrift, denn eine Person lässt sich anlegen, bevor man weiß, wohin man ihr schreibt.

Die Unterscheidung kommt in die Kontextkarte: sie betrifft beide Kontexte, und im Code wohnt sie dort, was keinem von beiden gehört. Der Kommentar der Formprüfung, der heute das Gegenteil behauptet („ein leeres Textfeld ist erlaubt"), wird dabei berichtigt — er ist bislang die einzige Stelle, an der die Regel steht, und er sagt sie falsch.

Dazu die Folge der freien Anschrift: fehlt ein Bestandteil, wird die einzeilige Darstellung in der Einheitenliste ohne sein Trennzeichen geschrieben, statt ein einzelnes Komma zu zeigen. Der Anschriftenblock des Dokuments schneidet bereits richtig zu; die beiden bekommen **keine** gemeinsame Funktion — es sind zwei verschiedene Darstellungen derselben Angabe.

**Blocked by:** None (can start immediately)

**Status:** ready-for-agent

- [ ] Ein Name ohne Zeichen wird abgewiesen — leer wie aus lauter Leerzeichen —, beim Anlegen und beim Ändern
- [ ] Die Regel gilt für Kostenart, Einheit, Bankkonto, Eigentümer, Gemeinschaft und Mieter
- [ ] Namen werden beschnitten gespeichert; die Eindeutigkeit der Kostenartenbezeichnung greift auf dem beschnittenen Wert
- [ ] Anschreiben, Kopfzeile, Fußzeile und die Bestandteile einer Anschrift dürfen weiterhin leer bleiben
- [ ] Eine unvollständige Anschrift erscheint in der Einheitenliste ohne übriggebliebene Trennzeichen
- [ ] Die Kontextkarte benennt den Unterschied zwischen benennendem und freiem Feld
- [ ] Der irreführende Kommentar in der Formprüfung ist berichtigt
