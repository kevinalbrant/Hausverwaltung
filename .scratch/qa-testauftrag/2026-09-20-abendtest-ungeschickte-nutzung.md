# Testbericht: Ungeschickte Nutzung / Störtest — 2026-09-20 (Abend)

Test als unbedarfte Erstnutzerin, ausschließlich über das Frontend (Chrome, kein Dev-Tools-Zugriff,
keine API-Calls), gegen `http://127.0.0.1:4173`. Ziel: die Anwendung durch ungeschicktes,
absichtlich falsches und störendes Verhalten aus dem Tritt zu bringen — falsche Eingaben, Reload
mitten in der Bearbeitung, Doppelklicks, Escape/Zurück mitten im Dialog.

**Hinweis zur Testmethode:** Vor Testbeginn wurde `hausverwaltung.sqlite` gesichert. Für den
Doppelklick-Test (Punkt 3) wurde die Wirtschaftsperiode 2026 kurzzeitig mit Pflichtkommentar
geöffnet, da sowohl 2025 als auch 2026 bereits mit Fassung 1 abgeschlossen waren und sonst keine
neue Buchung möglich gewesen wäre. Nach Testende wurde die Datenbank aus der Sicherung
wiederhergestellt und der Server neu gestartet — der ursprüngliche Datenbestand (Summe der
Buchungen -41.005,00 €, beide Perioden mit Fassung 1 abgeschlossen) ist nachweislich unverändert.

## Zusammenfassung

Die in den letzten Commits behobenen Probleme (Straße/Ort/PLZ-Pflichtfelder, Fehlermeldung an den
Kopf des Dialogs) wurden verifiziert und funktionieren wie erwartet — auch unter ungeschickter
Bedienung (Klick auf verschobene Felder nach Reflow, Escape mitten in ungültiger Eingabe, Reload
mitten in unfertiger Eingabe). Reload mitten in der Bearbeitung verwirft unfertige Eingaben sauber,
ohne Absturz oder Datenverlust am gespeicherten Bestand. **Ein neuer, reproduzierbarer Fehler wurde
gefunden:** Ein Doppelklick auf „Speichern" im Buchungsdialog erzeugt zwei identische Buchungen.

## 1. Stammdaten (Gemeinschaft) — Feldvalidierung bestätigt

- **Postleitzahl „ABCDE"**: sofort rot umrandet, Meldung direkt am Feld „Bitte eine fünfstellige
  Postleitzahl eintragen." — korrekt, Speichern-Knopf bleibt deaktiviert.
- **Straße leeren**: sofort rot umrandet, „Bitte eine Straße eintragen.", Platzhaltertext
  „Musterstraße 7" erscheint als Orientierung. Korrekt.
- **Klick auf verschobenes Feld**: Nach Korrektur der Straße verschwand die Fehlermeldung darüber,
  wodurch sich die darunterliegenden Felder nach oben verschoben. Ein direkt danach ausgeführter
  Klick auf die (alte) PLZ-Feld-Position traf dadurch das Ort-Feld statt der PLZ. Keine
  Fehlfunktion der Anwendung — reines Reflow-Verhalten, wie es bei echten hastigen Nutzern
  vorkommen kann. Kein Handlungsbedarf, nur als Beobachtung festgehalten.
- **Speichern-Versuch mit zwei ungültigen Feldern gleichzeitig** (PLZ „ABCDE" + Straße leer):
  Speichern-Knopf bleibt deaktiviert, Klick bewirkt nichts, keine der beiden Meldungen verschwindet.
  Korrekt.
- **Reload mitten in unfertiger Eingabe** (Name auf „GANZ ANDERER NAME UNGESPEICHERT" geändert,
  nicht gespeichert, dann Seite neu geladen): Änderung ist nach Reload spurlos weg, alte gespeicherte
  Werte stehen wieder da. Kein Absturz, keine weiße Seite. Erwartetes Verhalten, da es keinen
  Autosave gibt.

## 2. Einheiten — Mehrfeld-Validierung bestätigt

- **Bezeichnung leeren + Miteigentumsanteil auf „-115" gleichzeitig**: beide Felder werden
  unabhängig voneinander rot markiert mit je eigener Meldung am Feld selbst
  („Bitte einen Namen eintragen." / „Bitte eine ganze Zahl ab 0 eintragen."), Speichern-Knopf
  bleibt deaktiviert. Das ist ein klarer Fortschritt gegenüber dem Stand vom Vormittag (siehe
  `.scratch/qa-testauftrag/2026-09-20-testbericht.md`), wo nur `Zahlenfeld` Feldbezug hatte — jetzt
  gilt das auch für serverseitig geprüfte Textfelder wie `Bezeichnung`.
- **Escape mitten in der (ungültigen, ungespeicherten) Bearbeitung**: Dialog schließt sauber, Whg 1
  bleibt unverändert (115, Thomas Berger). Kein Datenverlust am gespeicherten Bestand, kein
  hängender Zustand.

## 3. Buchungen — Doppelklick erzeugt doppelte Buchung (Fehler)

**Was ich gemacht habe:** Im Dialog „Neue Buchung" alle Felder gültig ausgefüllt (Datum in der
offenen Periode 2026, Betrag 111 €, Text „Doppelklick-Test-2") und mit einem schnellen Doppelklick
auf „Speichern" geklickt (wie es bei ungeduldiger Bedienung leicht passiert).

**Was ich erwartet habe:** Genau eine neue Buchung, oder dass der zweite Klick wirkungslos bleibt,
weil der Dialog nach dem ersten Klick bereits schließt oder der Knopf gesperrt wird.

**Was tatsächlich passiert ist:** Es wurden **zwei identische Buchungen** angelegt (`20.09.2026,
Doppelklick-Test-2, Grundsteuer, Girokonto, -111,00 €` — zweimal, Summe der angezeigten Buchungen
sprang von -41.005,00 € auf -41.227,00 € statt auf -41.116,00 €).

**Fundstelle:** `src/ui/BuchungFormular.tsx:158` — der Speichern-Knopf ist nur
`disabled={!vollstaendig}`, also allein an die Feldvollständigkeit gekoppelt, nicht an einen
„wird gerade gespeichert"-Zustand. Der `onSubmit`-Handler (Zeile 68–79) ruft
`void eigenschaften.speichern(...)` auf — das ist asynchron (`Promise<void>`, siehe
`BuchungenSeite.tsx:82` `buchungSpeichern` → `aendere` in Zeile 65), und der Dialog schließt erst,
wenn die Antwort da ist (`setBearbeitung(null)` in Zeile 78). Zwischen erstem Klick und Antwort
bleibt der Knopf aktiv anklickbar — ein zweiter Klick (oder Doppelklick, oder zweimal Enter) in
diesem kurzen Fenster löst eine zweite, identische Anfrage aus.

**Tragweite:** Da `Dialog`, `aendere`/`speichern`-Muster und der `disabled`-Ausdruck ausschließlich
an `vollstaendig` gekoppelt sind, dürfte derselbe Fehler in allen anderen Dialog-Formularen mit
demselben Muster auftreten (Einheit, Kostenart, Umbuchung, Bankkonto, Mietverhältnis, Vorschuss, …).
Ich habe das nur für Buchungen tatsächlich reproduziert, nicht für jedes Formular einzeln getestet
— die Fundstelle im gemeinsamen Speichern-Fluss macht eine Einzelprüfung aber unnötig.

**Empfehlung:** Speichern-Knopf zusätzlich während der laufenden Anfrage sperren (z. B. eigener
„wird gespeichert"-Zustand, der `disabled` mit UND verknüpft und erst nach Abschluss der Anfrage
wieder freigibt).

## 4. Gesperrte Periode — Fehlermeldung jetzt sofort sichtbar (Fix bestätigt)

Buchung mit Datum in der abgeschlossenen Periode 2025 über „Neue Buchung" versucht zu speichern:
Die Meldung „Buchung: die Wirtschaftsperiode 2025 ist mit Fassung 1 abgeschlossen. Öffnen Sie sie
mit einem Kommentar, wenn Sie daran etwas ändern wollen." erscheint jetzt **direkt oben im
Dialogfenster**, ohne Scrollen sichtbar — das behebt das im Testbericht vom Vormittag beschriebene
Problem (Meldung unterhalb der Knöpfe, in langen Dialogen unsichtbar) vollständig. Keine Buchung
wurde erzeugt.

## 5. Datumsfeld — Stolperfalle bei ungewohnter Eingabe (Beobachtung, kein Fehler der Anwendung)

Beim Versuch, ins native Datumsfeld (`<input type="date">`, Anzeige `tt.mm.jjjj`) das Datum in der
Schreibweise „01/15/2025" (Monat/Tag/Jahr, wie in den USA üblich) einzutippen, interpretierte der
Browser die Tastatureingaben segmentweise falsch und setzte am Ende „01.12.2025" statt des
gemeinten 15. Januars — ohne jede Warnung. Das ist Verhalten des nativen Browser-Eingabeelements,
kein Fehler der Anwendung selbst. Da die einzige Nutzerin der Software aber möglicherweise nicht an
das deutsche Tages-zuerst-Format gewöhnt ist, könnte ein falsches, unbemerktes Datum in einer
Buchung entstehen. Kein Handlungsbedarf, nur als Hinweis: beim Ausfüllen des Datumsfelds lohnt ein
kurzer Blick auf den tatsächlich eingetragenen Wert.

## 6. Löschen-Aktionen — nicht per Browser-Automatisierung getestet

`Löschen`-Schaltflächen (Einheit, Eigentümer, Mietverhältnis, Bankkonto, Buchung, Kostenart, …)
lösen laut Quellcode (`confirm(...)` in `EinheitenSeite.tsx`, `BuchungenSeite.tsx`,
`KostenartenSeite.tsx`, `MietverhaeltnisseSeite.tsx`, `VorschuesseSeite.tsx`,
`JahresabrechnungSeite.tsx`) native Browser-Bestätigungsdialoge aus, die die Browser-Automatisierung
blockieren würden. Diese wurden deshalb aus Sicherheitsgründen der Testmethode nicht angeklickt und
folglich nicht getestet. Empfehlung an eine menschliche Testperson: Löschen-Flows manuell
gegenprüfen, insbesondere ob doppeltes/schnelles Klicken hier ähnliche Doppelausführung auslösen
kann wie bei „Speichern" (Punkt 3).

## Offene Punkte / Empfehlungen

1. **(Fehler, siehe Punkt 3)** Speichern-Knopf in Dialog-Formularen gegen Doppelklick/Doppel-Enter
   absichern — betrifft mindestens `BuchungFormular.tsx`, vermutlich alle Formulare mit demselben
   `speichern`-Muster.
2. Datumsfeld: keine Änderung nötig, aber evtl. bei Gelegenheit ein Format-Hinweis direkt am Feld,
   falls die Nutzerin öfter Probleme mit der Eingabe hat.
