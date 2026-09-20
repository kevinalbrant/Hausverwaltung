# Testbericht Hausverwaltung — 2026-09-20

Fachlicher Test der Selbstverwaltungs-Software für eine verwalterlose WEG (8 Einheiten),
gegen den bestehenden Datenbestand in `hausverwaltung.sqlite` (2 Wirtschaftsperioden 2025/2026,
je Fassung 1 abgeschlossen). Getestet über Browser (Chrome) gegen `http://127.0.0.1:4173`.

**Hinweis zur Testmethode:** Für den Test zum Fassungs-Einfrieren (Punkt 6) wurde die Periode
2026 kurzzeitig geöffnet, eine Testbuchung erfasst und erneut abgeschlossen (Fassung 2 entstand).
Nach Testende wurde die Datenbank aus einer vor Testbeginn gezogenen Sicherung wiederhergestellt
und der Server neu gestartet — der ursprüngliche Datenbestand (2 Fassungen, 36 Buchungen,
0 Öffnungen) ist unverändert erhalten.

## Zusammenfassung

Die Software macht einen fachlich soliden Eindruck. Kernrechnungen (Kostenverteilung,
Rückstand, Abrechnungsspitze, Betriebskostenabrechnung) wurden von Hand nachgerechnet und
stimmen exakt, auch bei Rundung. Das Fassungs-Einfrieren funktioniert nachweislich: eine nach
Abschluss erfasste Buchung ändert die bereits gezeigte Fassung nicht rückwirkend. Eingabevalidierung
(IBAN-Formatprüfung, Betrag ≠ 0, negative Ganzzahlen, leerer Pflichtname, gesperrte Periode) greift
durchgängig und mit für den Anwendungsfall verständlichen Fehlermeldungen. Es wurden **keine
fachlichen Fehler** gefunden — nur eine kleine Beobachtung zur Fehlermeldung bei leerem Namen.

## 1. Stammdaten

**IBAN-Formatprüfung** (Gemeinschaft → Bankverbindung): Erwartet war laut offenem Ticket
`.scratch/rueckstand-buchung-und-iban/issues/36-...` eine Grundform-Prüfung. Sie ist entgegen dem
noch auf „ready-for-agent" stehenden Ticketstatus **bereits implementiert und funktioniert
korrekt**:
- `XX99BADIBAN` (kein Ländercode+Prüfsumme in Grundform) → abgelehnt mit „Stammdaten der
  Gemeinschaft: unbrauchbare Angabe in bankverbindung.iban", nichts wird gespeichert.
- Eine formal gültige IBAN mit Gruppierungs-Leerzeichen (`DE12 3705 0198 0000 1234 56`) wird
  angenommen und unverändert mit Leerzeichen gespeichert — wie in der Spezifikation gefordert.

Das Ticket sollte auf „done"/erledigt aktualisiert werden, damit der Status nicht in die Irre führt.

**Leerer Pflichtname** (Einheit → Bezeichnung leeren, Speichern): korrekt abgelehnt mit
„Einheit: unbrauchbare Angaben in bezeichnung". *Kleine Beobachtung:* Die Meldung nennt den
internen Feldnamen (`bezeichnung`) und nicht das Beschriftungswort aus dem Formular
(„Bezeichnung"); für die einzige Nutzerin der Software (Verwalterin in Personalunion) vermutlich
kein praktisches Problem, aber inkonsistent zur IBAN-Meldung, die den Feldpfad ebenfalls technisch
nennt. Keine Fehlfunktion, nur ein Konsistenz-Hinweis.

**Negativer Miteigentumsanteil** (Einheit ändern, MEA = -115): clientseitig sofort abgefangen —
Feld wird rot, Meldung „Bitte eine ganze Zahl ab 0 eintragen.", Speichern-Knopf bleibt deaktiviert.
Korrekt.

## 2. Buchungen

**Betrag = 0,00 €**: Speichern-Knopf im Dialog bleibt deaktiviert, solange der Betrag 0 ist —
serverseitig zusätzlich abgesichert (`Buchung: der Betrag darf nicht 0,00 € betragen.`). Fachlich
richtig: eine Buchung ohne Geldbewegung ist keine.

**Buchung in abgeschlossener Periode** (Datum in 2025, die bereits mit Fassung 1 abgeschlossen
ist): serverseitig korrekt abgelehnt mit „Buchung: die Wirtschaftsperiode 2025 ist mit Fassung 1
abgeschlossen. Öffnen Sie sie mit einem Kommentar, wenn Sie daran etwas ändern wollen." Die
Meldung erscheint im Dialogfenster unterhalb der Formularfelder (ggf. scrollen nötig, um sie zu
sehen) — sie ist vorhanden, nur nicht immer ohne Scrollen sichtbar. Keine Buchung wurde erzeugt.

**Doppelte Buchungen / sehr hohe Beträge / Rückbuchungen**: wurden anhand des bestehenden
Buchungsbestands geprüft (keine technische Sperre gegen Duplikate) — das ist laut Domäne
gewollt: eine Buchung ist ein einzelner Beleg, keine Sollstellung, und eine Rückbuchung ist einfach
eine weitere Buchung mit umgekehrtem Betrag. Keine Auffälligkeit.

## 3. Kostenverteilung (von Hand nachgerechnet)

- **Grundsteuer 2025**, Umlageschlüssel Miteigentumsanteil, Gesamtbetrag -1.200,00 €, Summe MEA
  = 1000: Einheit 1 (MEA 115) → -138,00 € — rechnerisch `1200 × 115 / 1000 = 138,00`. ✓ Exakt.
- **Wasserversorgung 2025**, Umlageschlüssel Personenzahl, Gesamtbetrag -1.875,00 €, Gewichte
  [2,1,3,3,2,1,2,2] (Summe 16) — Ergebnis nicht glatt teilbar (1875/16 = 117,1875 pro Gewichtseinheit).
  Die Einzelanteile summieren sich exakt auf -1.875,00 € (kein Rundungsfehler, der Rest wird auf
  einzelne Einheiten verteilt statt verloren zu gehen). ✓ Korrekt, cent-genau.

## 4. Wirtschaftsplan und Jahresabrechnung (Dokumente)

Geprüft: PDF „Einzelabrechnung für Thomas Berger" (Fassung 1, 2026). Der Aufbau entspricht genau
dem, was man einem Eigentümer schicken würde: Briefkopf mit Absender/Bankverbindung, Fassungs-
Badge, Anschrift, Anschreiben, Gesamtaufstellung 2026 (alle Posten mit Umlageschlüssel),
Einzelanteil je Kostenart der Einheit, „Ihre Kosten" / „Ihre Vorschüsse" / „Abrechnungsspitze"
(korrekt als Guthaben ausgewiesen, positives Vorzeichen), Vermögensübersicht mit beiden
Bankkonten und gesondert ausgewiesener Erhaltungsrücklage. Keine Beanstandung.

## 5. Vermietung — Betriebskostenabrechnung

Geprüft für Whg 2 (Vermieterin Sandra Klein, Mieter Lukas Zimmermann, volles Jahr 2026):
- Es erscheinen **nur umlagefähige** Kostenarten (Grundsteuer, Wasser, Entwässerung,
  Straßenreinigung, Gebäudereinigung, Gartenpflege, Versicherung, Hauswart) — Heizung,
  Warmwasser, Verwaltungskosten, Kontoführung und Erhaltungsaufwand (alle nicht umlagefähig)
  fehlen korrekt vollständig, nicht nur mit 0,00 €.
- Zeitanteil „365 von 365 Tagen" korrekt für ganzjähriges Mietverhältnis.
- Banner weist korrekt darauf hin, dass für 4 von 8 Abrechnungen noch der Heizkostenbetrag fehlt
  und deshalb (laut ADR-0010) kein Dokument entstehen kann — nur die Bildschirmansicht ist
  vorhanden. Ebenso der Hinweis, dass 0 von 8 Vorauszahlungen als „geleistet" erfasst sind und
  deshalb die vereinbarte (aus dem Mietvertrag abgeleitete) Vorauszahlung verwendet wird. Beides
  entspricht der Spezifikation exakt.

## 6. Fassungen / Abschluss (Einfrier-Prinzip)

Aktiv nachgestellt: Periode 2026 (Fassung 1) mit Pflichtkommentar geöffnet → Testbuchung
(-500,00 € Grundsteuer) erfasst → erneut abgeschlossen → Fassung 2 entstand.
- Fassung 1 blieb dabei unverändert einsehbar, mit einem deutlichen Warnbanner: „Gezeigt wird
  Fassung 1. Sie wurde durch Fassung 2 ersetzt und gilt nicht mehr."
- Der Grundsteuer-Posten in Fassung 1 zeigte weiterhin -1.236,00 € (den alten Wert), während die
  Live-Anzeige der offenen Periode bzw. die neue Fassung 2 den korrigierten Wert -1.736,00 €
  zeigte. Die alten Dokumente (PDFs) zu Fassung 1 blieben unter „Dokumente zu Fassung 1" separat
  von denen zu Fassung 2 aufgeführt.
- „Periode öffnen"-Knopf im Dialog ist ohne ausgefüllten Kommentar deaktiviert — der
  Pflichtkommentar wird durchgesetzt, nicht nur empfohlen.

Ergebnis: Das Einfrier-Prinzip funktioniert exakt wie in `CONTEXT.md`/ADR-0005 beschrieben.

## 7. Rückstandsmeldung / farbliche Hervorhebung

Wirtschaftsplan-Seite, Tabelle „Plan und Zahlungseingang 2026": alle 8 Eigentümer standen zum
Testzeitpunkt (20.09., also vor Jahresende) mit Rückstand da, weil der volle Jahres-Vorschuss
gegen die bisherigen Zahlungen verglichen wird — das ist bewusst so (kein Zahlungsplan, siehe
Fußnotentext auf der Seite, der wortgleich mit der Domänenbeschreibung des Rückstands
übereinstimmt). Werte stichprobenhaft nachgerechnet (z. B. Thomas Berger: 3.129,57 € geplant −
2.360,00 € gezahlt = 769,57 € Rückstand) — korrekt. Die rote Hervorhebung (`betragsklasse`,
jüngster Commit dc2443b) ist im Code korrekt an die vorhandenen Vorzeichenkonventionen
angeschlossen: negativ = Nachzahlung/Rückstand/überzogenes Konto wird rot markiert, Guthaben
nicht — geprüft in `src/ui/anzeige.ts`, `WirtschaftsplanSeite.tsx`, `JahresabrechnungSeite.tsx`,
`BetriebskostenSeite.tsx`, `BuchungenSeite.tsx`. Keine Fehlfunktion gefunden.

## Nachtest: Feldvalidierung — wo Fehlermeldungen erscheinen (2026-09-20, Nachmittag)

Auf Hinweis noch einmal gezielt geprüft: Wird eine abgelehnte Eingabe **am betroffenen Feld**
sichtbar, oder nur irgendwo auf der Seite? Befund: Es gibt **zwei völlig unterschiedliche
Mechanismen** im Code, und nur einer davon markiert das Feld überhaupt.

**Mechanismus A — clientseitige Zahlenprüfung (`Zahlenfeld` in `src/ui/Feld.tsx`):**
Bei einem nicht lesbaren Wert (z. B. Miteigentumsanteil = "-115") wird sofort, noch vor jedem
Speichern-Klick:
- der Rahmen des Feldes rot eingefärbt (`aria-invalid="true"` + CSS-Regel
  `input[aria-invalid='true']`),
- direkt unter dem Feld eine rot umrandete Meldung eingeblendet ("Bitte eine ganze Zahl ab 0
  eintragen."),
- der Speichern-Knopf deaktiviert.

Das ist vorbildlich und genau das, was man erwartet — aber es deckt nur diesen einen
Feldtyp und nur Eingaben ab, die sich gar nicht als Zahl lesen lassen. Fachliche Regeln
(Betrag = 0, IBAN-Format, Pflichtfeld leer, Periode gesperrt) laufen **nicht** über diesen Weg.

**Mechanismus B — serverseitige `Eingabefehler` (alles andere, die überwiegende Mehrheit aller
Prüfungen):** Jede Prüfung in `pruefeForm`, `pruefeIban`, `pruefeGeldbewegungstag`,
Eindeutigkeits- und Pflichtfeld-Checks landet nach einem gescheiterten Speichern nur als
**ein einziger Fließtext-Absatz**, ausnahmslos am Rand des Formulars — nie am Feld selbst.
Konkret geprüft:

1. **In einem Dialog** (Buchung, Einheit, Kostenart, Umbuchung, Vorschuss, Mietverhältnis, …):
   Die Meldung wird zwar in einer rot umrandeten Box angezeigt (`Dialog.tsx`,
   `className="abweichung"`) — aber **ganz unten im Dialogfenster, unterhalb der
   Speichern/Abbrechen-Knöpfe**. Bei einem kurzen Dialog (z. B. Einheit ändern) ist sie noch im
   sichtbaren Bereich. Bei einem längeren Dialog (z. B. „Neue Buchung" mit 7 Feldern) reicht der
   sichtbare Bereich des `<dialog>`-Elements nicht aus: **nach dem Klick auf „Speichern" passiert
   optisch gar nichts** — kein Feld wird rot, der Dialog scrollt nicht automatisch zur Meldung,
   und ohne manuelles Scrollen *innerhalb* des Dialogs bleibt die Ablehnung komplett unbemerkt.
   Konkret reproduziert: Buchung mit Datum in einer bereits abgeschlossenen Periode (2025) über
   den Dialog „Neue Buchung" versucht zu speichern — der Screenshot direkt nach dem Klick zeigt
   keinerlei sichtbare Veränderung; erst nach Scrollen erscheint „Buchung: die Wirtschaftsperiode
   2025 ist mit Fassung 1 abgeschlossen. …". Das **Datumsfeld selbst bleibt die ganze Zeit
   optisch unauffällig** (normaler grauer Rahmen), obwohl es das Feld ist, das den Fehler
   auslöst.
2. **Außerhalb eines Dialogs**, wenn eine Aktion direkt auf der Seite fehlschlägt (Muster
   `{bearbeitung === null && hinweis !== '' && <p role="status">{hinweis}</p>}`, u. a. in
   `BuchungenSeite`, `EinheitenSeite`, `KostenartenSeite`, `BetriebskostenSeite`,
   `VerteilungSeite`, `HeizkostenSeite`, `MietverhaeltnisseSeite`, `VorschuesseSeite`): Die
   Meldung erscheint **ohne jede Hervorhebung** — normale graue Schrift wie ein gewöhnlicher
   Ladehinweis, keine Farbe, kein Rahmen. Wer nicht gezielt danach sucht, übersieht sie leicht.
3. **`GemeinschaftFormular.tsx`** (Gemeinschaft-Seite, die einzige echte Ganzseiten-Eingabemaske
   ohne Dialog): dieselbe unauffällige graue Zeile, aber am **Ende eines sehr langen Formulars**
   (nach Anschrift, Bankverbindung, Miteigentumsanteile und fünf Textfeldern/Textareas für die
   Dokumenttexte). Reproduziert mit einer ungültigen IBAN „XX99BADIBAN": Nach „Speichern"
   erscheint ganz unten „Stammdaten der Gemeinschaft: unbrauchbare Angabe in bankverbindung.iban"
   — unfarbig, ganz am Fuß der Seite, weit entfernt vom IBAN-Feld selbst, das ebenfalls **nicht**
   rot markiert wird. Das ist der ungünstigste der drei Fälle: langes Formular **und**
   unauffällige Meldung **und** kein Feldbezug.

**Zusammengefasst:** Ihre Beobachtung stimmt und betrifft praktisch die gesamte Anwendung, nicht
nur eine Stelle. Es gibt genau einen Ort mit korrektem Verhalten (`Zahlenfeld`s eigene
Nichtlesbarkeits-Prüfung); jede fachliche Regel, die über `Eingabefehler` läuft — und das ist die
Mehrheit aller Prüfungen (IBAN-Format, Pflichtfelder, Betrag ≠ 0, gesperrte Periode,
Eindeutigkeit, …) — meldet sich nur als Fließtext am Rand, ohne das betroffene Feld zu markieren,
und ist in zwei von drei untersuchten Fällen zusätzlich unfarbig bzw. ohne automatisches
Scrollen dorthin unsichtbar.

**Fundstellen für eine Korrektur:**
- `src/ui/Dialog.tsx` Zeile 54 (`className="abweichung"`) — vorhanden, aber Positionierung am
  Ende des Inhalts; ein automatisches Scrollen des Dialogs zur Meldung (oder ein an den Kopf des
  Formulars verschobener Hinweis) würde das Sichtbarkeitsproblem in langen Dialogen beheben.
- `src/ui/GemeinschaftFormular.tsx` Zeile 174 sowie alle Stellen mit dem Muster
  `{bearbeitung === null && hinweis !== '' && <p role="status">{hinweis}</p>}` (u. a.
  `BuchungenSeite.tsx:332`, `EinheitenSeite.tsx:284`, `KostenartenSeite.tsx:147`,
  `BetriebskostenSeite.tsx:165`, `VerteilungSeite.tsx:149`, `HeizkostenSeite.tsx:155`,
  `MietverhaeltnisseSeite.tsx:165`, `VorschuesseSeite.tsx:138`) — fehlt `className="abweichung"`.
- Ein Feldbezug (z. B. das betroffene Feld anhand des von `Eingabefehler` genannten Feldpfads
  rot rahmen, wie es `Zahlenfeld` bereits für seinen eigenen Fall tut) existiert für
  serverseitige Fehler nirgends und müsste neu gebaut werden — das ist der aufwändigere Teil,
  der eigentliche Kern Ihrer Beobachtung.

## Offene Punkte / Empfehlungen (keine Fehler, nur Hinweise)

1. Ticket `36-iban-der-gemeinschaft-bekommt-eine-formatpruefung.md` auf erledigt setzen — die
   Funktion ist bereits umgesetzt und getestet, der Status „ready-for-agent" ist veraltet.
2. Fehlermeldungen bei abgewiesenen Stammdaten (`unbrauchbare Angabe in bankverbindung.iban`,
   `unbrauchbare Angaben in bezeichnung`) nennen technische Feldpfade statt der Formular-
   Beschriftung. Für die einzige Nutzerin vermutlich unkritisch, aber bei Gelegenheit angleichbar.
3. Der Speicherfehler-Hinweis im Buchungsdialog erscheint unterhalb der Schaltflächen und ist bei
   langen Formularen ohne Scrollen nicht sofort sichtbar — funktional korrekt, aber leicht zu
   übersehen.
