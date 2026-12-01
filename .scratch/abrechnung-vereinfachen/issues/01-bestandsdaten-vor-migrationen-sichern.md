# 01: Bestandsdaten vor Migrationen sichern

**What to build:** Beim Öffnen eines bisherigen Datenbestands wird vor einer anstehenden Migration eine konsistente Sicherung erstellt. Fehler werden verständlich gemeldet; ein erneuter Start verändert oder dupliziert nichts.

**Blocked by:** None (can start immediately).

**Status:** ready-for-agent

- [ ] Vor einer anstehenden Migration einer bestehenden Dateidatenbank wird eine konsistente und wiederherstellbare Sicherung erstellt; eine neue leere Datenbank und reine In-Memory-Tests benötigen keine künstliche Bestandssicherung.
- [ ] Die Sicherung berücksichtigt noch nicht in die Hauptdatei geschriebene SQLite-Änderungen und lässt sich erneut über den vorhandenen Anwendungseinstieg öffnen.
- [ ] Die Sicherung wird abgeschlossen, bevor der erste migrationsbedingte Schreibzugriff den Bestand verändert; Sicherung und produktive Datenbank sind unterscheidbar.
- [ ] Eine fehlgeschlagene Sicherung verhindert den Beginn der Migration und erzeugt eine verständliche Meldung mit dem nötigen nächsten Schritt.
- [ ] Ein absichtlich fehlgeschlagener Migrationsschritt hinterlässt eine nutzbare Sicherung und keinen als erfolgreich geöffneten Teilbestand.
- [ ] Erneutes Öffnen eines erfolgreich aktualisierten Bestands führt bereits angewendete Migrationen nicht noch einmal aus und dupliziert keine Daten.
- [ ] Bestehende Buchungstage, relative Gewichte, Vorschüsse, Umbuchungen, Heizkostenangaben und abgeschlossene Fassungen bleiben über die Anwendung lesbar; veröffentlichte Migrationen werden nicht verändert.
- [ ] Der vollständige Öffnungs-/Fehlerablauf und die Wiederherstellung sind an temporären alten Datenbankständen geprüft; Desktop und bisherige weitere Einstiegspunkte verwenden denselben Bestandsschutz.

## Abgrenzung

Vorbereitender Bestandsschutz über den vollständigen Öffnungsablauf. Noch keine flächige Umbenennung bestehender Datenfelder.

Die erforderlichen Änderungen werden über alle jeweils betroffenen
Schichten vollständig integriert und geprüft. Soweit Schemaänderungen
nötig sind, erfolgen sie additiv; bereits veröffentlichte Migrationen und
alte Fassungen werden nicht verändert. Bestehende Dokumentausgaben dürfen
während der Umstellung keinen falschen Rechenweg oder unzutreffenden
Maßstab behaupten.

## Prüfung

Die bestehenden Öffnungs- und Übernahmeschnittstellen mit einer alten Datenbankdatei verwenden. Fehler gezielt vor beziehungsweise während der Migration auslösen und anschließend Wiederherstellung und fachliche Abfragen prüfen. Keine echten Nutzerdaten für den Test verändern.

## Bezug zur Spezifikation

User Stories: 61, 62, 63.

Maßgeblich ist die bestätigte Spezifikation „Jahreserfassung, vollständige
Verteilung und nachvollziehbare Abrechnungen“. Die fachlichen Grenzen und
bestehenden öffentlichen Testzugänge bleiben erhalten.

