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

**Status:** resolved

- [x] Ein schneller Doppelklick auf einen Löschen-Knopf (inkl. zweimaligem Bestätigen, falls das
      Test-Setup das zulässt) löscht nur einmal und erzeugt keinen Fehler durch eine zweite
      Anfrage auf ein bereits gelöschtes Objekt.
- [x] Die Entscheidung, ob die Sperr-Logik aus Ticket 01 wiederverwendet oder ein eigenes Muster
      gebaut wurde, ist begründet festgehalten (z. B. im PR oder als Kommentar am Ticket).
- [x] `npm run typecheck` und `npm test` sind grün.

## Comments

Geprüft statt neu gebaut: Auf allen betroffenen Übersichtsseiten außer der Jahresabrechnung läuft
jede Löschung bereits durch dieselbe `geschuetzt`-Funktion aus `useSpeichernSperre`
(direkt oder über `useFormular`, das sie kapselt) — Buchungen, Einheiten, Kostenarten,
Mietverhältnisse und Vorschüsse rufen ihre Löschen-Aktionen alle über ein gemeinsames `aendere`
auf. `geschuetzt` setzt seine Ref-Sperre synchron, bevor der erste `await` greift; ein zweiter
Klick — selbst wenn er die native `confirm()`-Nachfrage ein zweites Mal auslöst — trifft beim
Aufruf von `aendere` bereits auf die gesetzte Sperre und wird ohne zweite Anfrage abgewiesen. Ein
eigenes Muster für die native Bestätigung war deshalb nicht nötig; die Sperre aus Ticket 01 deckt
diesen Fall bereits ab, weil sie nicht an ein sichtbares „läuft"-Attribut gebunden ist, sondern an
den synchron geprüften Ref.

Einzige echte Lücke: „Wirtschaftsperiode abschließen" in der Jahresabrechnung — dieselbe Art
Aktion (native Bestätigung, dann eine schreibende Anfrage, kein Vollständigkeits-Knopfzustand),
aber ohne jede Sperre. Dort wird jetzt derselbe `geschuetzt`-Zustand verwendet, den die Seite
bereits für das Öffnen einer Periode hält (beide Knöpfe sind nie gleichzeitig sichtbar); der Knopf
zeigt während der Anfrage zusätzlich „Schließt ab …" und ist gesperrt.
