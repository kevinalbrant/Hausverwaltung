# 15: Windows-Updatepaket und Gesamtablauf prüfen

**What to build:** Ein neuer Windows-Installer aktualisiert die vorhandene App mit Sicherung und Migration des bisherigen Datenbestands. Eine kurze Anleitung erklärt Update, Datenübernahme und neue Eingaben.

**Blocked by:** 08: Zwölf Vorschüsse gemeinsam erfassen; 13: Eigentümerdokumente mit vollständigen Rechenwegen ausgeben; 14: Betriebskostenabrechnung nachvollziehbar und unveränderlich ausgeben.

**Status:** ready-for-agent

- [ ] Ein neuer Windows-x64-Installer aktualisiert eine vorhandene Installation unter derselben App-Identität und verwendet weiter den bestehenden Benutzer-Datenbestand.
- [ ] Das Update über einen repräsentativen alten Datenbestand erstellt eine konsistente Sicherung und wendet die neuen Migrationen erfolgreich an.
- [ ] Ein zweiter Start führt Migrationen nicht nochmals aus, dupliziert keine Daten und zeigt neue sowie historische Angaben weiterhin korrekt.
- [ ] Der vollständige neue Arbeitsablauf wird mit einem neuen und einem migrierten Datenbestand durchgespielt: Jahreskosten, Schlüsselwahl, Entwurf/Korrektur, Verbrauch, Personenänderung, Vorschüsse, Rücklage, Bankbestände, Abschluss und Dokumente.
- [ ] Alte relative Gewichte werden nicht als Eurobeträge interpretiert; alte Buchungstage, Heizkostenangaben und abgeschlossene Zahlen/Nachweise bleiben erhalten.
- [ ] Ein echtes Update über eine bestehende Windows-Installation und die anschließende PDF-Erzeugung werden nachgewiesen; ein erfolgreicher Paketbau allein gilt nicht als bestandener Updatetest.
- [ ] Alle vier Dokumentarten sind im integrierten Ablauf inhaltlich und visuell geprüft; die vereinfachte Navigation und der optionale Vermietungsbereich funktionieren.
- [ ] Bestehende fachliche Tests, Typprüfung, Lintprüfung und Installerbau sind ausgeführt und dokumentiert. Nicht ausführbare Prüfungen werden mit ihrer Einschränkung benannt und nicht als bestanden dargestellt.
- [ ] Eine kurze aktualisierte Anleitung beschreibt Sicherung, Installation, ersten Start mit Migration, neue Eingaben und Wiederherstellung. Der bisherige macOS-Betrieb wird auf Regressionen geprüft.
- [ ] Das Ergebnis umfasst überprüftes Installationspaket und Anleitung; eine Release-Veröffentlichung oder Installation auf dem fremden Nutzer-PC wird nicht eigenmächtig durchgeführt.

## Abgrenzung

Jedes frühere Ticket enthält seine eigenen Migrationen und Tests. Hier wird der integrierte Weg und das echte Update geprüft. Release-Veröffentlichung und Installation auf dem fremden Nutzer-PC sind keine automatisch ausgeführten Schritte.

Die erforderlichen Änderungen werden über alle jeweils betroffenen
Schichten vollständig integriert und geprüft. Soweit Schemaänderungen
nötig sind, erfolgen sie additiv; bereits veröffentlichte Migrationen und
alte Fassungen werden nicht verändert. Bestehende Dokumentausgaben dürfen
während der Umstellung keinen falschen Rechenweg oder unzutreffenden
Maßstab behaupten.

## Prüfung

Die vorhandenen Fachtests und Migrationsprüfungen durch einen Integrationslauf und einen tatsächlichen Windows-Updatetest ergänzen. Ein repräsentativer alter Bestand wird als Kopie verwendet; Wiederherstellung, erneuter Start und Nachdrucke sind Teil des Nachweises.

## Bezug zur Spezifikation

User Stories: 60, 61, 62, 63, 64, 65.

Maßgeblich ist die bestätigte Spezifikation „Jahreserfassung, vollständige
Verteilung und nachvollziehbare Abrechnungen“. Die fachlichen Grenzen und
bestehenden öffentlichen Testzugänge bleiben erhalten.

## Comments

**01.12.2026 – Abgrenzung der bisherigen PDF-Prüfung:** Fünf vorhandene
HTML-Beispielausgaben wurden mit lokalem Chrome in PDFs umgewandelt und
alle acht Seiten als Bilder geprüft. Diese Prüfung ersetzt weder die
Erzeugung mit der aktualisierten App noch den Electron-Druck auf Windows,
den Updateversuch über eine bestehende Installation oder die Prüfung
mit einem migrierten Datenbestand. Diese Nachweise bleiben ausdrücklich
Bestandteil dieses Tickets.

