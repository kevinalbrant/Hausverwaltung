import assert from 'node:assert/strict'
import { mkdtemp, readdir, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { DatabaseSync } from 'node:sqlite'
import { test } from 'node:test'

import { gemeinschaftAnwendung } from '../../src/gemeinschaft/anwendung.ts'
import { uebernehmeDatenbank } from '../../src/macos/daten.ts'
import { beispielStammdaten } from '../hilfen/anwendung.ts'

test('der Mac-Import übernimmt auch noch nicht in die Hauptdatei geschriebene Änderungen', async (t) => {
  const ordner = await mkdtemp(join(tmpdir(), 'hausverwaltung-import-'))
  t.after(() => rm(ordner, { recursive: true, force: true }))
  const quelle = join(ordner, 'quelle.sqlite')
  const ziel = join(ordner, 'ziel.sqlite')
  const gemeinschaft = gemeinschaftAnwendung(quelle)
  const original = new DatabaseSync(quelle)
  try {
    original.exec('PRAGMA journal_mode = WAL')
    gemeinschaft.stammdatenPflegen(beispielStammdaten)
    assert.ok((await readdir(ordner)).includes('quelle.sqlite-wal'))
    await uebernehmeDatenbank(quelle, ziel)

    const kopie = gemeinschaftAnwendung(ziel)
    try {
      const stammdaten = gemeinschaft.stammdaten()
      assert.ok(stammdaten)
      assert.deepEqual(kopie.stammdaten(), stammdaten)
      kopie.stammdatenPflegen({ ...stammdaten, name: 'Geänderte Kopie' })
      assert.deepEqual(gemeinschaft.stammdaten(), stammdaten)
    } finally {
      kopie.schliessen()
    }
  } finally {
    gemeinschaft.schliessen()
    original.close()
  }
})

test('ein abgewiesener Mac-Import hinterlässt keine importierte Datei', async (t) => {
  const ordner = await mkdtemp(join(tmpdir(), 'hausverwaltung-import-'))
  t.after(() => rm(ordner, { recursive: true, force: true }))
  const quelle = join(ordner, 'fremd.sqlite')
  const original = new DatabaseSync(quelle)
  original.exec('CREATE TABLE fremd (id INTEGER)')
  original.close()

  await assert.rejects(uebernehmeDatenbank(quelle, join(ordner, 'ziel.sqlite')), /keine Datenbank/)
  assert.deepEqual(await readdir(ordner), ['fremd.sqlite'])
})
