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
