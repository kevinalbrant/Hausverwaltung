# Bestätigte Ticketaufteilung

Die Aufteilung wurde vom Nutzer mit „passt so“ bestätigt. Die 15
Einzeltickets sind veröffentlicht; siehe [Ticketübersicht](./issues/README.md).
Die bestehende [Spezifikation](./spec.md) bleibt unverändert.

Die 15 vorgeschlagenen Tickets liefern jeweils einen vollständigen,
prüfbaren Ablauf über die nötigen Schichten. Speicherung, API, Oberfläche,
Nachweise und passende Tests gehören jeweils zum betroffenen Verhalten.
Der Bestandsschutz wird vor der ersten fachlichen Schemaänderung aufgebaut.
Neue Datenformen werden neben den alten eingeführt; eine globale mechanische
Umbenennung mit zwischenzeitlich kaputten Aufrufern ist nicht vorgesehen.

Nur tatsächlich benötigte Vorgänger sind als direkte Blocker aufgeführt.
Gemeinsame Dateien oder ähnliche Arbeiten allein sind keine Abhängigkeit.
Die vorhandenen Testzugänge GemeinschaftAnwendung und VermietungAnwendung
bleiben maßgeblich; nötige Migrationen werden nicht in ein späteres
Sammelticket verschoben.

## 01: Bestandsdaten vor Migrationen sichern

**Blockiert durch:** Keine; kann sofort beginnen.

**Ergebnis:** Beim Öffnen eines bisherigen Datenbestands wird vor einer anstehenden Migration eine konsistente Sicherung erstellt. Fehler werden verständlich gemeldet; ein erneuter Start verändert oder dupliziert nichts.

**Prüfbarer Abschluss:** Bestehende Fassungen und Altangaben bleiben unverändert lesbar; Sicherung einschließlich SQLite-WAL und Wiederherstellung sowie ein absichtlich fehlschlagender Migrationsschritt sind geprüft.

**Abgrenzung:** Vorbereitender Bestandsschutz über den vollständigen Öffnungsablauf. Noch keine flächige Umbenennung bestehender Datenfelder.

**User Stories der Spezifikation:** 61, 62, 63.

## 02: Jahreskontostände unabhängig erfassen

**Blockiert durch:** 01.

**Ergebnis:** Je Bankkonto und Jahr lassen sich Anfangs- und Endstand vom Kontoauszug eintragen und wieder anzeigen. Jahreskosten und Vorschüsse verändern diese Angaben nicht.

**Prüfbarer Abschluss:** Fehlend und null sind unterscheidbar; Vorjahresübernahme ist sichtbar, Abweichungen werden angezeigt und neue Abschlüsse frieren die verwendeten Bestände ein.

**Abgrenzung:** Neue Jahresbestände neben historischen berechneten Beständen einführen. Alte Werte werden nicht als bestätigte Kontoauszugswerte ausgegeben.

**User Stories der Spezifikation:** 48, 49, 50.

## 03: Rechnungen mit fachlichem Jahr erfassen

**Blockiert durch:** 02.

**Ergebnis:** Rechnungen werden mit Jahr, Kostenart und Betrag erfasst, geändert und gefiltert; genauer Zahlungstag und Beschreibung sind keine Pflichtangaben. Eine Rechnung für 2025 bleibt auch bei Zahlung 2026 in 2025.

**Prüfbarer Abschluss:** Zuordnung, Verteilung, Nachweise und Abschlussprüfung verwenden dasselbe Jahr; Altbuchungen behalten genaue Tage und werden nicht aus Freitext neu zugeordnet.

**Abgrenzung:** Die Trennung von Bankbeständen aus 02 muss bereits bestehen, damit die Jahreskosten keinen falschen tatsächlichen Geldfluss erzeugen.

**User Stories der Spezifikation:** 1, 2, 3, 4, 5, 6.

## 04: Feste Eurobeträge und vollständige Entwürfe

**Blockiert durch:** 01.

**Ergebnis:** Ein Schlüssel wird bewusst gewählt, MEA steht weiter hinten. Feste Eurobeträge werden je Einheit unverändert übernommen; Unter- und Überverteilung bleiben als Entwurf mit Restdifferenz sichtbar.

**Prüfbarer Abschluss:** 8.000 Euro und dreimal 1.000 Euro zeigen 5.000 Euro offen; 2.000/2.500/3.500 ist vollständig. Abschluss und betroffene PDF-Ausgabe werden serverseitig gesperrt beziehungsweise nach Korrektur freigegeben.

**Abgrenzung:** In diesem Ablauf den gemeinsamen Vollständigkeitsstatus einführen und alte relative Gewichte als eigenen Altfall erhalten. Nicht auf die Jahresumstellung 03 warten: der Ablauf ist bereits mit vorhandenen Jahreskosten prüfbar.

**User Stories der Spezifikation:** 7, 8, 9, 10, 11, 12, 13, 14, 15, 23, 24, 25, 62.

## 05: Allgemein nach Verbrauch verteilen

**Blockiert durch:** 04.

**Ergebnis:** Für jede Kostenart werden eine Maßeinheit und direkt verbrauchte Mengen je Einheit erfasst. Daraus entstehen centgenaue Anteile mit Gesamtverbrauch und nachvollziehbarem Maßstab.

**Prüfbarer Abschluss:** 8.000 Euro und 50/75/75 ergeben 2.000/3.000/3.000 Euro. Dezimalmengen, Rundungsreste, Gutschriften, fehlende Mengen und Gesamtverbrauch null sind über Entwurf bis Abschluss geprüft.

**Abgrenzung:** Kein Zählerstandmodell und kein kombinierter Flächen-/Verbrauchsschlüssel. Mengen und Maßstäbe werden mit der Gemeinschaftsfassung eingefroren und der Vermietung über die Leseschnittstelle bereitgestellt.

**User Stories der Spezifikation:** 16, 17, 18, 19, 20, 21, 22, 23, 24, 25.

## 06: Personenzahlen mit Gültigkeitszeiträumen erfassen

**Blockiert durch:** 04.

**Ergebnis:** Personenzahlen werden ohne Mietverhältnis direkt je Einheit mit „gültig ab“ gepflegt; die Verteilung berücksichtigt Personentage.

**Prüfbarer Abschluss:** Zwei Personen bis Juni und drei ab Juli 2026 ergeben 914 Personentage. Schaltjahre, null Personen, fehlende Anfangsangaben und unveränderte alte Fassungen sind geprüft.

**Abgrenzung:** Den Vollständigkeitsstatus aus 04 ergänzen; keine Abhängigkeit von Vermietungsdaten oder dem Verbrauchsschlüssel einführen.

**User Stories der Spezifikation:** 26, 27, 28, 29, 30.

## 07: Vorschüsse dem zugehörigen Jahr zuordnen

**Blockiert durch:** 02.

**Ergebnis:** Ein tatsächlicher Vorschuss erhält sein zugehöriges Jahr, unabhängig vom bekannten Zahlungstag. Ein Dezembervorschuss 2025 mit Eingang Januar 2026 zählt zu 2025.

**Prüfbarer Abschluss:** Erfassung, Korrektur, Übersicht und Abrechnung stimmen überein; abgeschlossene Fassungen werden nur nach begründeter Öffnung berichtigt. Historische Zahlungen bleiben erhalten.

**Abgrenzung:** Auf der Banktrennung aus 02 aufbauen. Dieser vollständige Einzelzahlungsablauf liefert den Befehl für die spätere Sammelerfassung, ohne sie vorwegzunehmen.

**User Stories der Spezifikation:** 46, 47, 58.

## 08: Zwölf Vorschüsse gemeinsam erfassen

**Blockiert durch:** 07.

**Ergebnis:** Ein Monatsbetrag wird in einer bearbeitbaren Übersicht für Januar bis Dezember vorbereitet. Nur bestätigte tatsächliche Zahlungen werden übernommen; Monate lassen sich ändern oder auslassen.

**Prüfbarer Abschluss:** Zwölfmal 250 Euro ergeben 3.000 Euro; ein ausgelassener Monat ergibt 2.750 Euro. Vorhandene Zahlungen, wiederholte Übernahme und abweichende Monate erzeugen keine Duplikate.

**Abgrenzung:** Den Jahreszuordnungs- und Einzelzahlungsweg aus 07 wiederverwenden; keine getrennte Zahlungsbuchhaltung für die Sammelerfassung anlegen.

**User Stories der Spezifikation:** 41, 42, 43, 44, 45.

## 09: Rücklagenzuführung als Jahresbetrag verteilen

**Blockiert durch:** 04.

**Ergebnis:** Die tatsächliche Jahreszuführung zur Erhaltungsrücklage wird separat eingegeben und nach einem ausdrücklich gewählten Schlüssel verteilt.

**Prüfbarer Abschluss:** Die Zuführung wird weder aus Kontostandsdifferenzen abgeleitet noch zusätzlich aus alten Umbuchungen angesetzt. Rücklagenfinanzierte Ausgaben führen nicht zur zweiten Eigentümerbelastung; Entwurf, Abschluss und Fassung sind geprüft.

**Abgrenzung:** Den gemeinsamen Schlüssel- und Vollständigkeitsweg aus 04 verwenden. Kein künstlicher Blocker durch die reine Jahreskontostandsanzeige aus 02.

**User Stories der Spezifikation:** 51, 52, 53.

## 10: Optionalen Bereich „Mieter & Zeiträume“ vereinfachen

**Blockiert durch:** 01.

**Ergebnis:** Die Vermietung lässt sich als optionaler Bereich nutzen. Die Oberfläche beschränkt sich auf Mieter, Zeiträume und benötigte Vorauszahlungen; Kaltmiete entfällt aus der Eingabe, vorhandene Angaben bleiben erhalten.

**Prüfbarer Abschluss:** Gemeinschaftsverwaltung funktioniert ohne Mietverhältnis. Laufende und aufeinanderfolgende Mietverhältnisse bleiben erfassbar, Überschneidungen sichtbar und nicht verbrauchsabhängige Kosten weiterhin zeitanteilig aufteilbar.

**Abgrenzung:** Keine Verbrauchsweiterverteilung vorwegnehmen. Der optionale Zustand und etwaige neue Eingabeverträge werden kompatibel eingeführt und erhalten vorhandene Daten.

**User Stories der Spezifikation:** 31, 32, 33, 37.

## 11: Verbrauch auf Mieterzeiträume aufteilen

**Blockiert durch:** 05.

**Ergebnis:** Für Verbrauchskosten werden Mengen je Nutzung einschließlich der Zeiten ohne Mietverhältnis eingegeben. Der eingefrorene Einheitsbetrag wird nach diesen Mengen weiterverteilt.

**Prüfbarer Abschluss:** 100 m³ mit Nutzungen 30/70 ergeben entsprechende Anteile. Fehlende oder abweichende Mengen und Überschneidungen sperren nur die betroffene Betriebskostenabrechnung, nicht den Gemeinschaftsabschluss.

**Abgrenzung:** Die Leseschnittstelle aus 05 und die bestehende Nutzungsaufteilung verwenden. Kein Rückgriff auf Hausgesamtkosten für eine neue zweite Verteilung; keine Abhängigkeit von der rein optionalen Navigation aus 10.

**User Stories der Spezifikation:** 34, 35, 36, 37.

## 12: Externe Beträge integrieren und Heizkostenbereich ablösen

**Blockiert durch:** 10, 11.

**Ergebnis:** Fertige externe Beträge werden in der gemeinsamen Kostenerfassung je Einheit und bei Bedarf je Nutzung übernommen. Der eigene Heizkostenbereich wird durch diesen Ablauf ersetzt.

**Prüfbarer Abschluss:** Ein Betrag gelangt genau einmal in die Betriebskostenabrechnung. Historische Heizkosten bleiben zugänglich, Quellen und Zuordnung sichtbar; unklare Übernahmen bleiben korrigierbare Entwürfe statt zusätzlicher Belastungen.

**Abgrenzung:** Die vereinfachte Navigation aus 10 und den gemeinsamen Weiterverteilungs-/Validierungsweg für Nutzungen aus 11 erweitern. Der neue Verbrauchsschlüssel bleibt allgemein; keine vollständige eigene Heizkostenberechnung.

**User Stories der Spezifikation:** 38, 39, 40, 64.

## 13: Eigentümerdokumente mit vollständigen Rechenwegen ausgeben

**Blockiert durch:** 03, 05, 06, 07, 09.

**Ergebnis:** Gesamtabrechnung, Einzelabrechnung und Wirtschaftsplan zeigen die passenden Ausgangsbeträge, Schlüsselwerte, Einheiten, Jahreskontostände und Zahlungssalden; der Plan enthält Jahresvorschuss und Monatsrate.

**Prüfbarer Abschluss:** MEA erscheint nur an tatsächlich nach MEA verteilten Positionen. Alte Fassungen bleiben zutreffend beschriftet, fremde Einzelabrechnungsdaten bleiben geschützt und erzeugte mehrseitige PDFs werden visuell geprüft.

**Abgrenzung:** Die jeweiligen früheren Tickets liefern bereits gültige Rechenergebnisse und minimale Dokumentverträglichkeit. Dieses Ticket macht die drei Eigentümerdokumente als vollständige Ausgabe konsistent und prüfbar, statt Rechenlogik erst hier nachzuholen.

**User Stories der Spezifikation:** 54, 56, 57, 58, 59, 63.

## 14: Betriebskostenabrechnung nachvollziehbar und unveränderlich ausgeben

**Blockiert durch:** 12.

**Ergebnis:** Das Mieter-PDF zeigt Hausgrundlage, Einheitsbetrag, verwendete Mengen oder Nutzungstage, externe Quellen, Vorauszahlungen und den Mieteranteil. Der verwendete Ausgabestand bleibt für Nachdrucke nachvollziehbar.

**Prüfbarer Abschluss:** Ein später geänderter Verbrauch erklärt keinen älteren Ausgabestand. MEA, Vorauszahlungsart, Saldo, Adressaten, Vollständigkeitssperre und mehrseitiger PDF-Druck sind anhand echter Ausgaben geprüft.

**Abgrenzung:** Gemeinschaftsfassung und zusätzliche Nutzungsangaben gemeinsam nachweisen. Keine zweite umfangreiche Dokumentplattform und keine neue PDF-Art; das Eigentümerlayout aus 13 ist kein funktionaler Blocker.

**User Stories der Spezifikation:** 55, 56, 58, 59, 63.

## 15: Windows-Updatepaket und Gesamtablauf prüfen

**Blockiert durch:** 08, 13, 14.

**Ergebnis:** Ein neuer Windows-Installer aktualisiert die vorhandene App mit Sicherung und Migration des bisherigen Datenbestands. Eine kurze Anleitung erklärt Update, Datenübernahme und neue Eingaben.

**Prüfbarer Abschluss:** Vollständiger Ablauf mit neuem und migriertem Bestand, erneuter Start ohne doppelte Migration, unveränderte Alt-Fassungen, erzeugte PDFs und Update über eine bestehende Windows-Installation sind nachgewiesen; Build, Fachtests, Typprüfung und Lintprüfung sind dokumentiert.

**Abgrenzung:** Jedes frühere Ticket enthält seine eigenen Migrationen und Tests. Hier wird der integrierte Weg und das echte Update geprüft. Release-Veröffentlichung und Installation auf dem fremden Nutzer-PC sind keine automatisch ausgeführten Schritte.

**User Stories der Spezifikation:** 60, 61, 62, 63, 64, 65.

## Prüfung des Vorschlags

- Alle 65 User Stories sind mindestens einem Ticket zugeordnet.
- Alle Blocker liegen vor dem jeweiligen Ticket; es gibt keine Zyklen.
- Es sind nur unmittelbare, nicht bereits indirekt abgedeckte Blocker aufgeführt.
- Nach 01 sind 02, 04 und 10 unabhängig startbar.
- Jedes bestätigte Ticket liegt als eigene Datei vor, jeweils mit Status `ready-for-agent`, expliziten Blockern und prüfbaren Akzeptanzkriterien.
- Die Spezifikation wird durch das Veröffentlichen der Tickets weder geschlossen noch geändert.

Ticketgröße und Abhängigkeiten wurden wie vorgeschlagen bestätigt; es wurden keine Tickets zusammengelegt oder weiter aufgeteilt.

