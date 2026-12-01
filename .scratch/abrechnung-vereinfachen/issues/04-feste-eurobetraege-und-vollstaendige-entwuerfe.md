# 04: Feste Eurobeträge und vollständige Entwürfe

**What to build:** Ein Schlüssel wird bewusst gewählt, MEA steht weiter hinten. Feste Eurobeträge werden je Einheit unverändert übernommen; Unter- und Überverteilung bleiben als Entwurf mit Restdifferenz sichtbar.

**Blocked by:** 01: Bestandsdaten vor Migrationen sichern.

**Status:** ready-for-agent

- [ ] Neue Kostenverteilungen verlangen eine bewusste Schlüsselwahl; fehlende Auswahl wird als unvollständig behandelt. MEA steht hinter den übrigen regulären Angeboten.
- [ ] Feste Eurobeträge sind eindeutig von alten relativen Anteilen unterschieden und je Einheit mit Centgenauigkeit erfassbar und erneut lesbar.
- [ ] Bei 8.000 Euro Gesamtkosten und 1.000/1.000/1.000 Euro zeigt die Auskunft 3.000 Euro zugeordnet und 5.000 Euro offen; die Beträge werden nicht auf rund 2.666,67 Euro umgerechnet.
- [ ] 2.000/2.500/3.500 Euro ergeben eine vollständige Verteilung von 8.000 Euro; eine Überverteilung wird mit ihrer Differenz ebenso erkannt.
- [ ] Unvollständige Angaben bleiben als Entwurf speicherbar. Unlesbare Zahlen, unzulässige Referenzen und formal ungültige Eingaben bleiben Eingabefehler statt gespeicherter Ersatzwerte.
- [ ] Ein gemeinsamer fachlicher Vollständigkeitsstatus nennt die konkreten Gründe; er sperrt serverseitig Abschluss und betroffene endgültige PDF-Ausgaben einschließlich eines betroffenen Wirtschaftsplans.
- [ ] Nach Berichtigung werden Abschluss und Ausgabe ohne manuelle Statusreparatur wieder möglich; eine spätere Änderung der Gesamtkosten oder des Schlüssels prüft die Vollständigkeit erneut.
- [ ] Feste Eurobeträge werden weder skaliert noch automatisch um einen Rest ergänzt. Gutschriften werden vorzeichenrichtig gegen den Gesamtbetrag geprüft.
- [ ] Alte relative Gewichte und bisherige Fassungen behalten ihre Bedeutung; eine historische MEA-Voreinstellung wird nicht rückwirkend als ungeklärte neue Auswahl interpretiert.
- [ ] Speicherung, Anwendung, API, Formular und Abschluss-/Exportweg bilden einen vollständigen Ablauf; bestehende Dokumente vertragen den neuen Schlüssel bereits semantisch, auch bevor ihre endgültige Darstellung in 13/14 erfolgt.

## Abgrenzung

In diesem Ablauf den gemeinsamen Vollständigkeitsstatus einführen und alte relative Gewichte als eigenen Altfall erhalten. Nicht auf die Jahresumstellung 03 warten: der Ablauf ist bereits mit vorhandenen Jahreskosten prüfbar.

Die erforderlichen Änderungen werden über alle jeweils betroffenen
Schichten vollständig integriert und geprüft. Soweit Schemaänderungen
nötig sind, erfolgen sie additiv; bereits veröffentlichte Migrationen und
alte Fassungen werden nicht verändert. Bestehende Dokumentausgaben dürfen
während der Umstellung keinen falschen Rechenweg oder unzutreffenden
Maßstab behaupten.

## Prüfung

Den ursprünglichen 8.000-Euro-Fall, Unter-/Überverteilung, Berichtigung, Gutschrift, erneute Änderung des Gesamtbetrags und direkte Abschluss-/Exportaufrufe über GemeinschaftAnwendung prüfen. Bei Altdaten nachweisen, dass gleiche Zahlen weiterhin relative Gewichte sind.

## Bezug zur Spezifikation

User Stories: 7, 8, 9, 10, 11, 12, 13, 14, 15, 23, 24, 25, 62.

Maßgeblich ist die bestätigte Spezifikation „Jahreserfassung, vollständige
Verteilung und nachvollziehbare Abrechnungen“. Die fachlichen Grenzen und
bestehenden öffentlichen Testzugänge bleiben erhalten.

