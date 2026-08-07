import assert from 'node:assert/strict'
import test from 'node:test'

import { gemeinschaftAnwendung } from '../../src/gemeinschaft/anwendung.ts'
import { frischeAnwendung, frischeDatenbankdatei } from '../hilfen/anwendung.ts'

const stammdaten = {
  name: 'Wohnungseigentümergemeinschaft Lindenstraße 7',
  anschrift: { strasse: 'Lindenstraße 7', plz: '30159', ort: 'Hannover' },
  bankverbindung: {
    kreditinstitut: 'Sparkasse Hannover',
    iban: 'DE02500105170137075030',
    bic: 'SPKHDE2HXXX',
  },
}

test('solange nichts erfasst ist, gibt es keine Stammdaten der Gemeinschaft', () => {
  const anwendung = frischeAnwendung()

  assert.equal(anwendung.stammdaten(), null)
})

test('Name, Anschrift und Bankverbindung werden hinterlegt und wieder ausgegeben', () => {
  const anwendung = frischeAnwendung()

  anwendung.stammdatenPflegen(stammdaten)

  assert.deepEqual(anwendung.stammdaten(), stammdaten)
})

test('erneutes Pflegen ändert die eine Gemeinschaft, statt eine zweite anzulegen', () => {
  const anwendung = frischeAnwendung()
  anwendung.stammdatenPflegen(stammdaten)

  anwendung.stammdatenPflegen({
    ...stammdaten,
    name: 'WEG Lindenstraße 7',
    bankverbindung: { ...stammdaten.bankverbindung, kreditinstitut: 'Volksbank Hannover' },
  })

  assert.equal(anwendung.stammdaten()?.name, 'WEG Lindenstraße 7')
  assert.equal(anwendung.stammdaten()?.bankverbindung.kreditinstitut, 'Volksbank Hannover')
  assert.deepEqual(anwendung.stammdaten()?.anschrift, stammdaten.anschrift)
})

test('die Stammdaten überstehen einen Neustart der Anwendung', () => {
  const datei = frischeDatenbankdatei()

  const ersterStart = gemeinschaftAnwendung(datei)
  ersterStart.stammdatenPflegen(stammdaten)
  ersterStart.schliessen()

  const zweiterStart = gemeinschaftAnwendung(datei)
  try {
    assert.deepEqual(zweiterStart.stammdaten(), stammdaten)
  } finally {
    zweiterStart.schliessen()
  }
})
