# 08: Zwölf Vorschüsse gemeinsam erfassen

**What to build:** Ein Monatsbetrag wird in einer bearbeitbaren Übersicht für Januar bis Dezember vorbereitet. Nur bestätigte tatsächliche Zahlungen werden übernommen; Monate lassen sich ändern oder auslassen.

**Blocked by:** 07: Vorschüsse dem zugehörigen Jahr zuordnen.

**Status:** ready-for-agent

- [ ] Für einen Eigentümer und ein zugehöriges Jahr erzeugt ein Monatsbetrag eine Vorschau für Januar bis Dezember.
- [ ] Monate lassen sich vor der Übernahme einzeln ändern oder auslassen; Auswahl, Beträge und Jahressumme sind sichtbar.
- [ ] Es werden nur ausdrücklich bestätigte tatsächliche Zahlungen übernommen; die Vorschau ist keine automatische Sollstellung und erzeugt keine zukünftigen Zahlungseingänge.
- [ ] Zwölf ausgewählte Zahlungen zu 250 Euro ergeben 3.000 Euro; ein ausgelassener Monat ergibt elf Zahlungen und 2.750 Euro.
- [ ] Vorhandene Zahlungen sind vor der Übernahme erkennbar und werden weder still überschrieben noch erneut hinzugefügt.
- [ ] Ein wiederholter identischer Übernahmeversuch, insbesondere nach Doppelklick oder erneuter Anfrage, erzeugt keine doppelten Zahlungen.
- [ ] Die Erfassung verwendet die Zuordnungs- und Berichtigungsregeln aus 07 und erzeugt keine erfundenen tatsächlichen Zahlungstage.
- [ ] Unzulässige Eingaben oder gesperrte Perioden hinterlassen keinen unbemerkt teilweise übernommenen Monatsstapel.
- [ ] Nach der Übernahme stimmen Monatsübersicht, Vorschuss-Jahressumme und Abrechnung überein; das Verhalten ist nach Neustart erhalten.

## Abgrenzung

Den Jahreszuordnungs- und Einzelzahlungsweg aus 07 wiederverwenden; keine getrennte Zahlungsbuchhaltung für die Sammelerfassung anlegen.

Die erforderlichen Änderungen werden über alle jeweils betroffenen
Schichten vollständig integriert und geprüft. Soweit Schemaänderungen
nötig sind, erfolgen sie additiv; bereits veröffentlichte Migrationen und
alte Fassungen werden nicht verändert. Bestehende Dokumentausgaben dürfen
während der Umstellung keinen falschen Rechenweg oder unzutreffenden
Maßstab behaupten.

## Prüfung

Öffentlichen Vorschussweg und den vollständigen API-/Dialogablauf verwenden. Auslassung, abweichenden Betrag, vorhandene Einträge, wiederholte Übernahme und einen abgewiesenen Stapel prüfen.

## Bezug zur Spezifikation

User Stories: 41, 42, 43, 44, 45.

Maßgeblich ist die bestätigte Spezifikation „Jahreserfassung, vollständige
Verteilung und nachvollziehbare Abrechnungen“. Die fachlichen Grenzen und
bestehenden öffentlichen Testzugänge bleiben erhalten.

