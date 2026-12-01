import assert from 'node:assert/strict'
import test from 'node:test'

import { oeffneDatenbank } from '../../src/datenbank/datenbank.ts'
import { migrationen, type Migration } from '../../src/datenbank/migrationen.ts'
import { gemeinschaftAnwendung } from '../../src/gemeinschaft/anwendung.ts'
import { beispielStammdaten, frischeDatenbankdatei } from '../hilfen/anwendung.ts'

/**
 * Ein künftiger Schema-Schritt, wie ihn ein späteres Ticket mitbringt. Er steht
 * hier stellvertretend für alle folgenden: entscheidend ist nicht, was er tut,
 * sondern dass er auf eine bereits benutzte Datei trifft.
 */
const naechsteMigration: Migration = {
  version: Math.max(...migrationen.map((migration) => migration.version)) + 1,
  name: 'test-nachfolgende-migration',
  sql: 'CREATE TABLE spaeter_hinzugekommen (id INTEGER PRIMARY KEY);',
}

test('eine nachfolgende Migration erhält die bereits erfassten Daten', () => {
  const datei = frischeDatenbankdatei()

  const vorher = gemeinschaftAnwendung(datei)
  vorher.stammdatenPflegen(beispielStammdaten)
  vorher.schliessen()

  const datenbank = oeffneDatenbank(datei, [...migrationen, naechsteMigration])
  datenbank.close()

  const nachher = gemeinschaftAnwendung(datei)
  try {
    assert.deepEqual(nachher.stammdaten(), beispielStammdaten)
  } finally {
    nachher.schliessen()
  }
})

test('bereits angewendete Migrationen laufen kein zweites Mal', () => {
  const datei = frischeDatenbankdatei()

  const erweitert = [...migrationen, naechsteMigration]
  oeffneDatenbank(datei, erweitert).close()

  // Dieselbe Liste erneut anzuwenden würde die Tabelle ein zweites Mal anlegen
  // und scheitern, wenn die Buchführung über schema_migrationen nicht griffe.
  assert.doesNotThrow(() => oeffneDatenbank(datei, erweitert).close())
})

test('die Migration weist vorhandenen Vorschüssen das erste Bankkonto zu', () => {
  const datei = frischeDatenbankdatei()

  // Der Stand vor Ticket 19: ein Vorschuss ohne Bankkonto. Hier ausnahmsweise
  // über das Schema erfasst — die Anwendungsschnittstelle kennt diesen Stand
  // nicht mehr, und geprüft wird gerade der Übergang.
  const alt = oeffneDatenbank(
    datei,
    migrationen.filter((migration) => migration.version < 15),
  )
  alt.exec(`
    INSERT INTO bankkonto (bezeichnung, zweck) VALUES ('Girokonto WEG', 'bewirtschaftung');
    INSERT INTO eigentuemer (name, strasse, plz, ort)
      VALUES ('Vera Brandt', 'Lindenstraße 7', '30159', 'Hannover');
    INSERT INTO wirtschaftsperiode (jahr) VALUES (2026);
    INSERT INTO vorschuss (datum, betrag_cent, eigentuemer_id)
      VALUES ('2026-01-03', 24000, 1);
  `)
  alt.close()

  const anwendung = gemeinschaftAnwendung(datei)
  try {
    const uebersicht = anwendung.vorschuesse(2026)
    const [konto] = uebersicht.bankkonten
    assert.ok(konto !== undefined)
    assert.deepEqual(
      uebersicht.jeEigentuemer
        .flatMap((zeile) => zeile.vorschuesse)
        .map((eintrag) => eintrag.bankkontoId),
      [konto.id],
    )
    // Und der Stand zählt ihn von da an mit.
    assert.equal(konto.standCent, 24000)
  } finally {
    anwendung.schliessen()
  }
})

test('Jahreskontoauszüge ergänzen historische Fassungen nicht rückwirkend', () => {
  const datei = frischeDatenbankdatei()
  const alterStand = oeffneDatenbank(datei, migrationen.slice(0, 19))
  const historischesVermoegen = {
    stichtag: '2024-12-31',
    bankkonten: [
      {
        id: 1,
        bezeichnung: 'Girokonto WEG',
        zweck: 'bewirtschaftung',
        standCent: 27500,
      },
    ],
    erhaltungsruecklageCent: null,
    summeCent: 27500,
  }
  const historischeZahlen = {
    jahr: 2024,
    gesamtaufstellung: [],
    kostenCent: 0,
    verteiltCent: 0,
    einzelabrechnungen: [],
    vorschuesseCent: 0,
    nichtZugeordneteVorschuesseCent: 0,
    vermoegen: historischesVermoegen,
  }

  alterStand.exec(
    "INSERT INTO wirtschaftsperiode (jahr) VALUES (2024); " +
      "INSERT INTO bankkonto (id, bezeichnung, zweck) " +
      "VALUES (1, 'Girokonto WEG', 'bewirtschaftung');",
  )
  alterStand
    .prepare('INSERT INTO fassung (jahr, nummer, abgeschlossen_am, zahlen) VALUES (?, ?, ?, ?)')
    .run(2024, 1, '2025-01-15T10:00:00.000Z', JSON.stringify(historischeZahlen))
  alterStand.close()

  const anwendung = gemeinschaftAnwendung(datei)
  try {
    const abschluss = anwendung.jahresabrechnung(2024, 1)
    assert.deepEqual(abschluss.vermoegen, historischesVermoegen)
    assert.equal(abschluss.jahreskontostaende, null)
  } finally {
    anwendung.schliessen()
  }
})
