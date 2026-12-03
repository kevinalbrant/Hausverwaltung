# Handoff: Buchungen, Konto und zentrales Abrechnungsjahr

Stand: 03.12.2026. Ziel des nächsten Agenten: das bestätigte Zielbild vollständig implementieren und prüfen.

Diese Übergabe wurde nach Verlust der temporären Datei aus dem Gespräch dauerhaft im Projekt wiederhergestellt. Alle Codepfade unten beziehen sich auf die Repositorywurzel.

## Auftrag und Autorisierung

Der Nutzer hat ein Grilling-Interview abgeschlossen, die Entscheidungen unten bestätigt und auf die abschließende Gesamtzusammenfassung ausdrücklich geantwortet: „ja ich bestätige das“. Anschließend hat er eine Übergabe für einen anderen Agenten beauftragt. Der Folgeagent soll die Umsetzung übernehmen; keine erneute Grundsatzbefragung oder Zustimmung zum bereits vereinbarten Umfang erforderlich.

Die bisherige Sitzung hat recherchiert, interviewt und die Übergabe erstellt. Anwendungsdateien wurden dabei nicht geändert, Tests nicht ausgeführt und keine Commits erstellt. Veröffentlichung, Installer und Auslieferung wurden für diesen Folgeauftrag nicht beauftragt. Den tatsächlichen Arbeitsbaum beim Start prüfen und vorhandene Änderungen erhalten; aus diesen Angaben keinen sauberen Arbeitsbaum ableiten.

## Bestätigte Anforderungen

### Buchungen und Filter

- Den Navigationsbereich „Rechnungen“ wieder „Buchungen“ nennen. Seitenkopf und allgemeine Aktionen konsistent für Einnahmen und Ausgaben benennen; fachliche Verweise auf tatsächliche Rechnungen dürfen bleiben.
- Bankkontoverwaltung, Kontostände und Umbuchungen vollständig in den neuen Bereich „Konto“ auslagern. Buchungen bleiben der Ort zum Erfassen und Bearbeiten von Einnahmen und Ausgaben.
- Das zentrale Jahr ist der feste Zuordnungsjahrfilter. Kein eigener Jahresfilter und keine zusätzliche Ansicht „Alle Jahre“ für Buchungen.
- Kompakte, ausgerichtete Filterzeile für Kostenart und Bankkonto; Zahlungstag von/bis unter „Weitere Filter“ ausklappbar anbieten. Zurücksetzen löscht ausschließlich Zusatzfilter und behält das zentrale Jahr.
- Neue Buchungen bekommen das zentrale Jahr als Zuordnungsjahr vorbelegt; vorhandene Buchungen behalten ihre Angaben.
- Nutzer-Screenshot: unübersichtlicher mehrzeiliger Block mit Zuordnungsjahr, Zahlungstag von/bis, Kostenart, Bankkonto und einem zwischen den Feldern stehenden Hinweis zur Jahreslogik von Umbuchungen. Zentrale Jahreswahl und ausgelagerte Umbuchungen beseitigen auch diesen Hinweis im Buchungsfilter. Breite und schmale Ansicht visuell prüfen.

### Konto und Jahresberechnung

- Eigener Navigationsbereich „Konto“ für Bankkonten anlegen/bearbeiten/löschen, Umbuchungen und Jahreskontostände.
- Je Bankkonto im zentral ausgewählten Jahr Anfangsbestand erfassen und Jahresbewegungen mit berechnetem Endbestand zeigen: Anfangsbestand + Einnahmen − Ausgaben. Interne Umbuchungen gehen je Konto mit der passenden Richtung ein; Vorschüsse als bestehende Geldbewegungsart berücksichtigen.
- Anfangsbestand je Konto und Jahr führen. Einen vorhandenen Endbestand laut Vorjahreskontoauszug als Vorschlag zur ausdrücklichen Übernahme anbieten; Abweichung zulassen. Keine automatische Übernahme.
- Fehlender Anfangsbestand ist nicht 0 €. „Anfangsbestand fehlt“ zeigen und noch keinen vollständigen berechneten Endbestand behaupten. Ein bestätigter Nullbestand ist gültig.
- Bereits erfassbaren Endbestand laut Kontoauszug separat zum Abgleichen erhalten; berechneten und übernommenen Endbestand nicht vermischen oder gegenseitig überschreiben.

**Entscheidende Änderung aus Q9/Q11:** Das Programm wird vor allem einmal jährlich benutzt. Ein Zahlungsdatum bleibt optional. Buchungen ohne Zahlungsdatum müssen bereits im Jahreskontostand zählen:

1. Zahlungsdatum vorhanden → dessen Kalenderjahr bestimmt die Kontobewegung.
2. Zahlungsdatum fehlt → das gespeicherte Zuordnungsjahr bestimmt die Kontobewegung.

Beispiele: Buchung mit Zuordnungsjahr 2025 ohne Zahlungsdatum zählt im Konto 2025; dieselbe Buchung mit Zahlungstag im Februar 2026 zählt im Konto 2026. In der Kostenverteilung/Buchungsansicht gehört sie in beiden Fällen zu 2025. Keinen fiktiven Zahlungstag speichern. Den ausdrücklich abgelehnten Vorschlag, undatierte Buchungen aus dem Kontostand auszuschließen oder das Zahlungsdatum verpflichtend zu machen, nicht umsetzen.

Die neue Ausweichregel bezieht sich ausdrücklich auf Buchungen. Bestehende Regeln für datierte Umbuchungen und Vorschüsse samt deren separater Jahreszuordnung beachten; der Nutzer hat keine pauschale Neudefinition aller Vorgangsarten beschlossen.

### Zentrales Abrechnungsjahr

- Dauerhaft sichtbare Jahresauswahl im Anwendungskopf. Gemeinsamer Jahreskontext für alle jahresbezogenen Ansichten, insbesondere Buchungen, Konto, Verteilung, Personenansicht, Wirtschaftsplan, Vorschüsse und Jahresabrechnung.
- Auswahl bei Navigation und Neuladen behalten. Neue Abrechnungsjahre zentral anlegen können, nicht nur innerhalb „Verteilung“.
- Einheiten, Kostenarten, Bankkonten und andere Stammdaten bleiben jahresübergreifend vorhanden. Jahreswechsel/Jahresanlage erhalten alle vorhandenen Daten. Der Nutzer hat dies ausdrücklich betont.
- Tatsächlich jahresbezogene Werte wie Verbrauch und Kontobestände behalten ihre Jahreszuordnung. Eine zentrale Auswahl setzt den Kontext; sie erzeugt keine Jahreskopien von Stammdaten.
- Leerzustand ohne Periode und eine ungültige gespeicherte Auswahl sinnvoll behandeln. Seitenspezifische Fassungsauswahl bei Jahreswechsel passend zurücksetzen.

### Verbrauch

- Tatsächliche Verbrauchsmengen direkt eingeben, keine Anfangs-/Endzählerstände und keine bloßen relativen „Anteile“.
- Erfassung je Einheit × Kostenart × Abrechnungsjahr. Die Gesamtkosten einer Kostenart werden proportional zu diesen Mengen verteilt, nicht je einzelner Rechnung.
- Maßeinheiten wie MWh, kWh und m³ verständlich anzeigen und erfassbar machen. Beim Umlageschlüssel „Verbrauch“ müssen Mengeneingabe und Maßeinheit unmittelbar erkennbar/zugänglich sein.
- Modell und Mengenrechnung existieren bereits. Aufgabe ist vor allem Auffindbarkeit und Darstellung. Vorhandene Mengen, Dezimalgenauigkeit, Null-/Fehlend-Unterscheidung, Rundung und Fassungen weiterverwenden; kein zweites Verbrauchsmodell bauen.

### Personenpflege bei Einheiten

- Personenanzahl und Gültigkeitszeiträume innerhalb „Einheiten“ pflegen, ohne erforderliches Mietverhältnis oder aktivierten Vermietungsbereich.
- Beispiel: zwei Personen bis 30. Juni, drei ab 1. Juli. Personentage automatisch berechnen und im Kontext des zentralen Jahres verständlich anzeigen.
- Vorhandenen jahresübergreifenden „gültig ab“-Verlauf weiterverwenden: eine Angabe gilt bis zur nächsten Änderung, derselbe Stichtag dient einer Berichtigung. Kein neues jährliches Personenstammdatenmodell nötig.
- In Verteilung bleibt der errechnete Maßstab nachvollziehbar; die eigentliche Pflege zieht zu Einheiten. Bestehende manuelle Daten und ausdrückliche Übernahme von Mietervorschlägen erhalten.

## Vorhandene Dokumentation und Konflikte

Zuerst [CLAUDE.md](../../CLAUDE.md) und die dort verlinkten Projektanweisungen lesen. Ein Rechercheagent fand keine AGENTS.md im Repository oder seinen geprüften Elternverzeichnissen; beim Start geltende Anweisungen prüfen. Projektkonventionen: [Domain-Dokumentation](../../docs/agents/domain.md) und [lokaler Issue-Tracker](../../docs/agents/issue-tracker.md). Neue Specs/Tickets gegebenenfalls unter `.scratch/<feature-slug>/` ablegen.

Bestehende Fachlichkeit ist bereits in folgenden Artefakten dokumentiert; deren Inhalte nicht neu erfinden:

- [Bisherige Spezifikation](../abrechnung-vereinfachen/spec.md) und zugehörige Tickets für [Jahreskontostände](../abrechnung-vereinfachen/issues/02-jahreskontostaende-unabhaengig-erfassen.md), [fachliches Buchungsjahr](../abrechnung-vereinfachen/issues/03-rechnungen-mit-fachlichem-jahr-erfassen.md), [Verbrauch](../abrechnung-vereinfachen/issues/05-allgemein-nach-verbrauch-verteilen.md), [Personenzahlen](../abrechnung-vereinfachen/issues/06-personenzahlen-mit-gueltigkeitszeitraeumen-erfassen.md) und [Vorschussjahr](../abrechnung-vereinfachen/issues/07-vorschuesse-dem-zugehoerigen-jahr-zuordnen.md).
- [Frühere Filterbehebung](../anzeigefehler-und-startmeldung/issues/32-die-filterreihe-steht-auf-einer-hoehe.md): gemessene Filterprobleme und Layoutbehebung; vorhandene CSS-Ursachenbehebung erhalten.
- [ADR 0011](../../docs/adr/0011-der-kontostand-summiert-drei-vorgangsarten.md): Buchungen, Umbuchungen und Vorschüsse.
- [ADR 0018](../../docs/adr/0018-kosten-nach-fachlichem-zuordnungsjahr.md), [ADR 0019](../../docs/adr/0019-bankkontostaende-laut-jahreskontoauszug.md) und [ADR 0020](../../docs/adr/0020-vorschuesse-nach-zugehoerigem-jahr.md): Kostenjahr und bisherige Trennung von Kontoauszug und Bewegungen.

**ADR-Konflikt ausdrücklich behandeln:** Die neue Jahreskontoberechnung und die Ersatzjahresregel für undatierte Buchungen ergänzen/ändern bisher dokumentierte Entscheidungen in ADR 0018/0019. Diese Änderung ist vom Nutzer bewusst bestätigt und darf umgesetzt werden. Die Weiterentwicklung nachvollziehbar dokumentieren, statt die alten Regeln stillschweigend zu überschreiben oder wegen ihnen erneut nach Zustimmung zu fragen. Historische Fassungen, manuelle Kontoauszugsbestände und Rücklagenzuführung behalten ihre eigene Bedeutung.

Für die heute geänderten Anforderungen ist diese Übergabe maßgeblich; ältere Aussagen zur Platzierung der Personenpflege und zur ausschließlichen Trennung von Anfangsbestand/Bewegungen sind insoweit überholt. Historische Tickets können noch „ready-for-agent“ melden, obwohl zugehörige Funktionen bereits existieren: tatsächlichen Implementierungsstand im Code prüfen.

## Code-Wegweiser

Rechercheanker aus der ursprünglichen Übergabe; Zeilennummern können sich verändern. Alle hier genannten Pfade sind relativ zur Repositorywurzel.

| Thema | Einstieg |
| --- | --- |
| Navigation und Seitenwechsel | `src/ui/Anwendung.tsx:19`, `:138`; bisher eigener lokaler Jahreszustand je Seite |
| Buchungen einschließlich bisheriger Konto-/Umbuchungs-UI | `src/ui/BuchungenSeite.tsx:160`, Filter `:166`, Umbuchungen `:302`, Kontoanlage `:324` |
| Neue Buchung, bisher Zuordnungsjahr null | `src/ui/BuchungFormular.tsx:37` |
| Jahresauswahl und Anlage | `src/ui/Periodenauswahl.tsx`, `src/ui/PeriodeFormular.tsx`, `src/ui/VerteilungSeite.tsx:220` |
| Weitere Jahresansichten | `src/ui/WirtschaftsplanSeite.tsx`, `src/ui/VorschuesseSeite.tsx`, `src/ui/JahresabrechnungSeite.tsx`; weitere aktive Jahresauswahlen suchen |
| Bestandsbearbeitung bisher unter Jahresabrechnung | `src/ui/JahresabrechnungSeite.tsx:176`, `src/ui/JahreskontostaendeFormular.tsx` |
| Bestandsmodell, Übernahme, Periodensperren | `src/gemeinschaft/jahreskontostaende.ts`, `src/gemeinschaft/jahreskontostaende-begriffe.ts` |
| Bisheriger kumulierter Stand mit optionalem Stichtag | `src/gemeinschaft/bankkonten.ts:40`; noch keine Jahresberechnung mit Anfangsbestand |
| Buchungsfilter/Jahressemantik | `src/gemeinschaft/buchungen.ts`, `src/gemeinschaft/umbuchungen.ts`; Kontostand bisher unabhängig von Listenfiltern |
| Verbrauch sichtbar machen | `src/ui/VerteilungSeite.tsx:493`, `src/ui/Verbrauchsformular.tsx:59`; Mengenaktion bisher erst nach Schlüsselwahl Verbrauch |
| Verbrauch und Verteilung | `src/gemeinschaft/umlageschluessel.ts`, `src/gemeinschaft/verteilungsuebersicht.ts`; `test/gemeinschaft/verteilung.test.ts`, MWh-Beispiel bei `:469` |
| Personenpflege umziehen | `src/ui/VerteilungSeite.tsx:646`, `src/ui/PersonenzahlFormular.tsx`, `src/ui/EinheitenSeite.tsx`, `src/gemeinschaft/personenzahlen.ts` |
| Integration/API | `src/gemeinschaft/anwendung.ts`, `src/server/http.ts`, `src/ui/api.ts` |
| Migration/Bestandsschutz | `src/datenbank/migrationen.ts`, `test/datenbank/bestandsschutz.test.ts`, `test/datenbank/migrationen.test.ts` |
| UI-Muster | `src/ui/stil.css`, `src/ui/Feld.tsx`, `src/ui/useSpeichernSperre.ts` |

## Umsetzung und Abschlusskriterien

1. Bestehende Aufrufer der Kontoberechnung prüfen. Die neue Jahresansicht so integrieren, dass eine Änderung der kumulierten Hilfsfunktion nicht unbeabsichtigt andere Abrechnungen verändert. Bestehende Verbrauchs- und Personenfunktionen wiederverwenden.
2. Zentralen Jahreskontext samt Persistenz, Periodenanlage und sicherem Wechsel einführen. Alle aktiven jahresbezogenen Seiten daran anschließen; Stammdaten und Bestandsdaten erhalten.
3. Kontoansicht samt Anfangsbestand, Jahresbewegungen, Kontoauszugsabgleich und Umbuchungen integrieren. Bestandsbearbeitung aus Jahresabrechnung in Konto verlegen; Jahresabrechnung darf gespeicherte Bestände weiter auswerten/anzeigen.
4. Buchungen vereinfachen/umbenennen, Verbrauchseingabe sichtbar machen und Personenpflege bei Einheiten integrieren. Bestehende Lade-/Fehlerzustände, Sperren abgeschlossener Perioden und Schutz vor doppeltem Speichern erhalten.
5. Relevante Fachtests ergänzen und vollständige Prüfungen anhand der aktuellen Skripte und Laufzeitvoraussetzungen in [package.json](../../package.json) ausführen. App im Browser auf breiter und schmaler Ansicht sowie beim Jahreswechsel prüfen.
6. Erledigt ist der Auftrag, wenn die bestätigten Abläufe über UI, API und Fachmodell zusammen funktionieren und Jahreswechsel/Umzug keine bestehenden Daten oder Fassungen verlieren/verändern. Änderungen, Prüfergebnisse und reale Einschränkungen dem Nutzer knapp berichten.

Wichtige zusätzliche Prüffälle:

- Anfang 1.000 €, Einnahme 200 €, Ausgabe 100 € → berechneter Endbestand 1.100 €. Fehlender Anfang bleibt fehlend; Anfang 0 € ist gültig.
- Beide Q11-Jahresfälle; eine Buchung zählt weder doppelt noch gar nicht. Zusatzfilter der Buchungsliste verändern die Jahressumme des Kontos nicht.
- Umbuchung belastet Quelle und erhöht Ziel genau einmal; Vorschüsse zählen als bestehende Geldbewegungen. Keine zusätzliche Buchung derselben Zahlung erzeugen.
- Vorjahreskontoauszugsendbestand nur nach Bestätigung übernehmen; manuelle Abweichung und Endbestand laut Kontoauszug bleiben erhalten.
- Jahr ändern, Seite wechseln, neu laden: dieselbe Auswahl; neue Buchung vorbelegt; Filterreset erhält Jahr; Stammdaten bleiben sichtbar.
- Verbrauch z. B. 2,4/3,1 MWh speichern, wieder öffnen und Kostenanteile nachvollziehen; vorhandene Regeln für fehlend/null und gesperrte Perioden erhalten.
- Personenänderungen aus Einheiten wirken in Verteilung; bestehende Tests für 914 Personentage, Schaltjahr, fehlenden Jahresanfang und abgeschlossene Jahre bleiben gültig.
- Alte Fassungen unverändert nachlesen; Bestandsdaten werden weder in neue Jahreskopien verschoben noch neu gedeutet.

## Suggested skills

Passende Skills über das Skill-Tool aufrufen; wenn die Umgebung nur SKILL.md-Zugriff anbietet, die entsprechenden Anweisungen lesen:

- **impeccable:impeccable** für Jahresauswahl, kompakte Filter, Kontobereich und Mengeneingabe; bestehende Designsprache aufnehmen und im Browser prüfen.
- **mattpocock-skills:domain-modeling** für die bestätigten Kontoregeln und die Dokumentation des ADR-Konflikts.
- **mattpocock-skills:tdd**, optional für neue Jahreskontoberechnung und fachliche Regressionstests; reine Layoutänderungen benötigen keine spiegelnden Implementierungstests.
- **mattpocock-skills:diagnosing-bugs**, falls ein konkreter Fehler oder eine Regression auftritt.
- Weitere durch die aktuelle Umgebung für die Implementierung vorgeschriebene Skills beachten.

Grilling ist abgeschlossen; kein weiterer Interviewdurchlauf erforderlich.

## Umgebungsnotiz aus der ursprünglichen Übergabesitzung

`git status --short` konnte damals nicht ausgeführt werden: System-Git meldete fehlende Xcode Command Line Tools. Deshalb wurde der damalige Arbeitsbaumstatus nicht verifiziert. Auch der damalige Systemaufruf `python3` scheiterte am Xcode-Hinweis. Keine Installation oder Änderung der Entwicklungsumgebung versucht. Diese Angaben sind historische Beobachtungen, keine Aussage über die Umgebung des Folgeagenten. Tests und Build wurden in der Übergabesitzung nicht ausgeführt.
