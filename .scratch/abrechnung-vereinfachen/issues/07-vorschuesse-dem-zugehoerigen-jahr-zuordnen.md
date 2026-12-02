# 07: Vorschüsse dem zugehörigen Jahr zuordnen

**What to build:** Ein tatsächlicher Vorschuss erhält sein zugehöriges Jahr, unabhängig vom bekannten Zahlungstag. Ein Dezembervorschuss 2025 mit Eingang Januar 2026 zählt zu 2025.

**Blocked by:** 02: Jahreskontostände unabhängig erfassen.

**Status:** ready-for-human

- [x] Ein tatsächlich eingegangener Vorschuss lässt sich mit Eigentümer, zugehörigem Jahr und Betrag erfassen, ändern und anzeigen.
- [x] Ein Dezembervorschuss für 2025 mit bekanntem Eingang im Januar 2026 zählt zur Vorschussauswertung 2025 und nicht automatisch zu 2026.
- [x] Ein bekannter tatsächlicher Zahlungstag bleibt zusätzliche Information; die neue Jahreszuordnung erfindet keinen Zahlungstag.
- [x] Die Jahresübersicht und die Abrechnung verwenden dieselbe Zuordnung und bezeichnen den aus tatsächlichen Zahlungen entstehenden Zahlungssaldo zutreffend.
- [x] Die Einzelzahlung kann über denselben öffentlichen Befehlsweg vom späteren Monatsdialog übernommen werden; es entsteht keine zweite fachliche Zahlungsbuchhaltung.
- [x] Änderungen an einer abgeschlossenen Ziel- oder bisherigen Zuordnungsperiode erfordern eine begründete Berichtigung. Bestehende Fassungen und Nachweise ändern sich nicht still.
- [x] Historische Vorschüsse, Erstattungen und bekannte Tagesangaben bleiben erhalten und werden nicht aus Beschreibungstexten neu zugeordnet.
- [x] Eine Zuordnungsänderung verändert keine manuell übernommenen Bankstände. Eigentümervorschüsse bleiben von Mietervorauszahlungen getrennt.
- [x] Persistenz, API, Eingabeformular, Übersicht und Abrechnung sind integriert und durch Regressionstests abgedeckt.

## Abgrenzung

Auf der Banktrennung aus 02 aufbauen. Dieser vollständige Einzelzahlungsablauf liefert den Befehl für die spätere Sammelerfassung, ohne sie vorwegzunehmen.

Die erforderlichen Änderungen werden über alle jeweils betroffenen
Schichten vollständig integriert und geprüft. Soweit Schemaänderungen
nötig sind, erfolgen sie additiv; bereits veröffentlichte Migrationen und
alte Fassungen werden nicht verändert. Bestehende Dokumentausgaben dürfen
während der Umstellung keinen falschen Rechenweg oder unzutreffenden
Maßstab behaupten.

## Prüfung

Über GemeinschaftAnwendung verspäteten Dezembervorschuss, Jahreskorrektur, geschlossene Perioden, historische Erstattung und unveränderte Jahreskontostände prüfen. Bestehende Rückstands-/Zahlungssaldoauskünfte als beobachtbares Verhalten berücksichtigen.

Die Migration wurde isoliert mit SQLite auf Schemaerhalt, historischen Tagesangaben,
Erstattungen und neuen Vorschüssen ohne Zahlungstag geprüft. Typecheck, Test-Suite
und Lint ließen sich in der Arbeitsumgebung nicht starten, weil `npm` nicht
ausführbar war.

## Bezug zur Spezifikation

User Stories: 46, 47, 58.

Maßgeblich ist die bestätigte Spezifikation „Jahreserfassung, vollständige
Verteilung und nachvollziehbare Abrechnungen“. Die fachlichen Grenzen und
bestehenden öffentlichen Testzugänge bleiben erhalten.

