# 13: Löschen-Knöpfe gegen Doppelklick absichern

**What to build:** Ein schneller Doppelklick auf einen „Löschen"-Knopf (nach Bestätigung der
nativen Browser-Nachfrage) löst nur eine Löschung aus, nicht eine zweite Anfrage auf ein bereits
gelöschtes Objekt. Betrifft die Löschen-Aktionen auf den Übersichtsseiten (Buchungen, Einheiten,
Kostenarten, Mietverhältnisse, Vorschüsse, Jahresabrechnung), die anders als die
Bearbeitungsfenster aus den Tickets 01–12 keinen Vollständigkeits-Knopfzustand haben, sondern
direkt über eine native Bestätigung plus Anfrage laufen. Teil dieses Tickets ist die Entscheidung,
ob sich dieselbe Sperr-Logik aus Ticket 01 dafür eignet, oder ob die native Bestätigung ein eigenes
Muster braucht (z. B. den auslösenden Knopf schon vor der Bestätigung zu sperren).

**Blocked by:** 01

**Status:** ready-for-agent

- [ ] Ein schneller Doppelklick auf einen Löschen-Knopf (inkl. zweimaligem Bestätigen, falls das
      Test-Setup das zulässt) löscht nur einmal und erzeugt keinen Fehler durch eine zweite
      Anfrage auf ein bereits gelöschtes Objekt.
- [ ] Die Entscheidung, ob die Sperr-Logik aus Ticket 01 wiederverwendet oder ein eigenes Muster
      gebaut wurde, ist begründet festgehalten (z. B. im PR oder als Kommentar am Ticket).
- [ ] `npm run typecheck` und `npm test` sind grün.
