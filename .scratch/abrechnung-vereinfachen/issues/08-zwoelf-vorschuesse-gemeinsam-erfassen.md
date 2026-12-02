# 08: Zwölf Vorschüsse gemeinsam erfassen

**What to build:** Ein Monatsbetrag wird in einer bearbeitbaren Übersicht für Januar bis Dezember vorbereitet. Nur bestätigte tatsächliche Zahlungen werden übernommen; Monate lassen sich ändern oder auslassen.

**Blocked by:** 07: Vorschüsse dem zugehörigen Jahr zuordnen.

**Status:** resolved

- [x] Für einen Eigentümer und ein zugehöriges Jahr erzeugt ein Monatsbetrag eine Vorschau für Januar bis Dezember.
- [x] Monate lassen sich vor der Übernahme einzeln ändern oder auslassen; Auswahl, Beträge und Jahressumme sind sichtbar.
- [x] Es werden nur ausdrücklich bestätigte tatsächliche Zahlungen übernommen; die Vorschau ist keine automatische Sollstellung und erzeugt keine zukünftigen Zahlungseingänge.
- [x] Zwölf ausgewählte Zahlungen zu 250 Euro ergeben 3.000 Euro; ein ausgelassener Monat ergibt elf Zahlungen und 2.750 Euro.
- [x] Vorhandene Zahlungen sind vor der Übernahme erkennbar und werden weder still überschrieben noch erneut hinzugefügt.
- [x] Ein wiederholter identischer Übernahmeversuch, insbesondere nach Doppelklick oder erneuter Anfrage, erzeugt keine doppelten Zahlungen.
- [x] Die Erfassung verwendet die Zuordnungs- und Berichtigungsregeln aus 07 und erzeugt keine erfundenen tatsächlichen Zahlungstage.
- [x] Unzulässige Eingaben oder gesperrte Perioden hinterlassen keinen unbemerkt teilweise übernommenen Monatsstapel.
- [x] Nach der Übernahme stimmen Monatsübersicht, Vorschuss-Jahressumme und Abrechnung überein; das Verhalten ist nach Neustart erhalten.

## Abgrenzung

Den Jahreszuordnungs- und Einzelzahlungsweg aus 07 wiederverwenden; keine getrennte Zahlungsbuchhaltung für die Sammelerfassung anlegen.

**Umgesetzt:** Der Monatsstapel liegt in derselben Vorschusstabelle und wird atomar über den öffentlichen Einzelzahlungsweg gespeichert. Die optionale Monatszuordnung bleibt vom tatsächlichen Zahlungstag getrennt; ungeklärte Altzahlungen und bereits belegte Monate blockieren eine doppelte Sammelerfassung. Idempotenzschlüssel schützen Wiederholungen, mehrere tatsächliche Teilzahlungen im Einzelweg bleiben möglich.

Die erforderlichen Änderungen werden über alle jeweils betroffenen
Schichten vollständig integriert und geprüft. Soweit Schemaänderungen
nötig sind, erfolgen sie additiv; bereits veröffentlichte Migrationen und
alte Fassungen werden nicht verändert. Bestehende Dokumentausgaben dürfen
während der Umstellung keinen falschen Rechenweg oder unzutreffenden
Maßstab behaupten.

## Prüfung

Öffentlichen Vorschussweg und den vollständigen API-/Dialogablauf verwenden. Auslassung, abweichenden Betrag, vorhandene Einträge, wiederholte Übernahme und einen abgewiesenen Stapel prüfen.

Im temporären Browser-/API-Ablauf ergaben 11 ausgewählte Monate mit einem geänderten Monatsbetrag 2.800 Euro; alle 11 Einträge erschienen ohne erfundene Zahlungstage. `npm test` (370 Tests), Typecheck und Lint liefen erfolgreich.

## Bezug zur Spezifikation

User Stories: 41, 42, 43, 44, 45.

Maßgeblich ist die bestätigte Spezifikation „Jahreserfassung, vollständige
Verteilung und nachvollziehbare Abrechnungen“. Die fachlichen Grenzen und
bestehenden öffentlichen Testzugänge bleiben erhalten.

