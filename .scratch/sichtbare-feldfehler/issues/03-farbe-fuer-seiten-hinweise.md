# 03: Farbliche Hervorhebung aller unfarbigen Fehlerhinweise

**What to build:** Jede Stelle, an der außerhalb eines Bearbeitungsfensters eine fehlgeschlagene
Aktion nur als gewöhnlicher grauer Text erscheint — auf den Übersichtsseiten (Buchungen,
Einheiten, Kostenarten, Betriebskosten, Verteilung, Heizkosten, Mietverhältnisse, Vorschüsse) und
im Gemeinschaft-Formular — bekommt dieselbe auffällige Warnfärbung, die im Programm für
Abweichungen bereits existiert (dieselbe, die die Fenstermeldung aus Ticket 02 und das
Zahlenfeld schon nutzen). Wo dieselbe Textzeile abwechselnd als Ladehinweis („Wird geladen …")
und als Fehlermeldung dient, wird die Färbung nur angewendet, wenn tatsächlich ein Fehler
ansteht — der Ladehinweis selbst bleibt unauffällig grau.

**Blocked by:** None (can start immediately)

**Status:** ready-for-agent

- [ ] Auf jeder betroffenen Übersichtsseite führt eine fehlgeschlagene Aktion außerhalb eines
      Bearbeitungsfensters (z. B. das Löschen einer noch referenzierten Kostenart) zu einer
      farblich hervorgehobenen Meldung, nicht mehr zu grauem Fließtext.
- [ ] Im Gemeinschaft-Formular führt eine abgelehnte Eingabe (z. B. eine ungültige IBAN) zu einer
      farblich hervorgehobenen Meldung am Ende des Formulars.
- [ ] Der Ladehinweis „Wird geladen …" bleibt auf jeder betroffenen Seite weiterhin unauffällig
      grau, auch dort, wo er dieselbe Textzeile wie eine echte Fehlermeldung teilt.
- [ ] Keine bestehende Funktionalität der betroffenen Seiten ändert sich sonst.
