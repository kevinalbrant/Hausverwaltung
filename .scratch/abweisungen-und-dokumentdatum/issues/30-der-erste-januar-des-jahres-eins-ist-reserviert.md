# 30 — `0001-01-01` ist reserviert

**What to build:** Der Tag `0001-01-01` hat in diesem System eine Bedeutung: er ist der Stichtag der ersten **Eigentumszuordnung** einer Einheit und heißt „seit jeher" — wann sie ihrem ersten Eigentümer zugefallen ist, weiß die Verwaltung nicht, und ein erfundener Tag behauptete es. Derselbe Tag ließ sich beim Durchspielen als Datum einer Buchung erfassen. Sie wurde angenommen, fiel in keine Wirtschaftsperiode und wirkte trotzdem auf den Kontostand: ein Betrag, der in keiner Abrechnung auftaucht und die Vermögensübersicht verschiebt.

Nach diesem Ticket wird `0001-01-01` als Datum einer Buchung, einer Umbuchung und eines Vorschusses abgewiesen. Eine Geldbewegung an diesem Tag hat es nicht gegeben, und ein Betrag, der auf dem Kontostand steht, aber in keiner Periode erscheint, ist genau die stumme Abweichung, gegen die dieses System gebaut ist.

Abgewiesen wird nur dieser eine Tag. Ein Datum weit in der Vergangenheit oder Zukunft bleibt erfassbar — wer sich vertippt, sieht es in der Liste, und eine Plausibilitätsgrenze wäre eine Regel, die eine echte Nachbuchung irgendwann trifft.

Die Formprüfung prüft bisher nur die Form eines Tages: vier Ziffern, zwei, zwei, und dass es ihn im Kalender gibt. Dass ein bestimmter Tag für eine bestimmte Bedeutung vergeben ist, ist eine fachliche Aussage und gehört dorthin, wo die Geldbewegungen geprüft werden.

**Blocked by:** None (can start immediately)

**Status:** ready-for-agent

- [ ] `0001-01-01` wird als Datum einer Buchung abgewiesen, beim Erfassen wie beim Ändern
- [ ] Dasselbe gilt für Umbuchung und Vorschuss
- [ ] Die Meldung sagt, dass der Tag der Eigentumszuordnung vorbehalten ist
- [ ] Jedes andere gültige Datum bleibt erfassbar, auch weit in Vergangenheit und Zukunft
- [ ] Die erste Eigentumszuordnung einer Einheit trägt den Tag unverändert weiter
