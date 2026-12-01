# 02: Jahreskontostände unabhängig erfassen

**What to build:** Je Bankkonto und Jahr lassen sich Anfangs- und Endstand vom Kontoauszug eintragen und wieder anzeigen. Jahreskosten und Vorschüsse verändern diese Angaben nicht.

**Blocked by:** 01: Bestandsdaten vor Migrationen sichern.

**Status:** ready-for-agent

- [ ] Anfangs- und Endstand sind je Bankkonto und Wirtschaftsperiode über die Oberfläche erfassbar, änderbar, persistent und nach einem Neustart wieder abrufbar.
- [ ] Ein fehlender Bestand bleibt von einem ausdrücklich erfassten Bestand von null Euro unterscheidbar und wird nicht als tatsächliche Null angezeigt.
- [ ] Ein vom Vorjahresendstand vorgeschlagener Anfangsbestand ist als Übernahme erkennbar und änderbar; eine Abweichung wird sichtbar statt still berichtigt.
- [ ] Kostenbuchungen, Vorschüsse und Änderungen ihrer Jahreszuordnung verändern die übernommenen Bestände nicht.
- [ ] Die Bankübersicht unterscheidet Rücklagenkonten und laufende Konten und bezeichnet neue bestätigte Angaben als Bestände laut Kontoauszug.
- [ ] Historische berechnete Bestände und abgeschlossene Fassungen behalten ihre Zahlen und Herkunft; sie werden nicht zu angeblich bestätigten Kontoauszugswerten umetikettiert.
- [ ] Der Abschluss einer neuen Periode friert die verwendeten Jahresbestände ein; nachträgliche Eingaben verändern diese Fassung nicht.
- [ ] Speicherung, öffentliche Anwendungsauskunft, API und Jahresübersicht bilden denselben vollständigen Eingabe-/Korrekturablauf ab; neue Migrationen bauen auf dem Bestandsschutz aus 01 auf.

## Abgrenzung

Neue Jahresbestände neben historischen berechneten Beständen einführen. Alte Werte werden nicht als bestätigte Kontoauszugswerte ausgegeben.

Die erforderlichen Änderungen werden über alle jeweils betroffenen
Schichten vollständig integriert und geprüft. Soweit Schemaänderungen
nötig sind, erfolgen sie additiv; bereits veröffentlichte Migrationen und
alte Fassungen werden nicht verändert. Bestehende Dokumentausgaben dürfen
während der Umstellung keinen falschen Rechenweg oder unzutreffenden
Maßstab behaupten.

## Prüfung

Über GemeinschaftAnwendung Erfassung, Korrektur, Neustart und Abschluss prüfen. Eine spätere Kosten- beziehungsweise Vorschussänderung darf den erfassten Bestand nicht ändern. Zusätzlich einen bestehenden Datenbestand mit historischen berechneten Werten öffnen.

## Bezug zur Spezifikation

User Stories: 48, 49, 50.

Maßgeblich ist die bestätigte Spezifikation „Jahreserfassung, vollständige
Verteilung und nachvollziehbare Abrechnungen“. Die fachlichen Grenzen und
bestehenden öffentlichen Testzugänge bleiben erhalten.

