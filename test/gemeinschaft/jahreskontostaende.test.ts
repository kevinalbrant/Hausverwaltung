import assert from 'node:assert/strict'
import test from 'node:test'

import {
  Eingabefehler,
  gemeinschaftAnwendung,
  type GemeinschaftAnwendung,
} from '../../src/gemeinschaft/anwendung.ts'
import {
  beispielEigentuemer,
  frischeAnwendung,
  frischeDatenbankdatei,
} from '../hilfen/anwendung.ts'

function aufbau(anwendung: GemeinschaftAnwendung) {
  const bankkontoId = anwendung.bankkontoAnlegen({
    bezeichnung: 'Girokonto',
    zweck: 'bewirtschaftung',
  })
  anwendung.wirtschaftsperiodeAnlegen(2025)
  return bankkontoId
}

function jahresbestande(
  anwendung: GemeinschaftAnwendung,
  jahr: number,
  fassung?: number,
) {
  const staende = anwendung.jahresabrechnung(jahr, fassung).jahreskontostaende
  assert.ok(staende !== null, 'Die Fassung sollte Jahresbestände enthalten.')
  return staende
}

test('Jahresbestände sind unabhängig von Buchungen und Vorschüssen persistent', () => {
  const datei = frischeDatenbankdatei()
  const anwendung = gemeinschaftAnwendung(datei)
  const bankkontoId = aufbau(anwendung)
  const eigentuemerId = anwendung.eigentuemerAnlegen(beispielEigentuemer)
  const kostenartId = anwendung.kostenartAnlegen({ bezeichnung: 'Versicherung' })

  anwendung.jahreskontostandSpeichern(2025, bankkontoId, {
    anfangsbestandCent: 0,
    anfangsbestandHerkunft: 'kontoauszug',
    endbestandCent: 125000,
  })
  anwendung.buchungErfassen({
    datum: '2025-03-01',
    betragCent: -40000,
    bankkontoId,
    kostenartId,
    text: 'Versicherung',
  })
  anwendung.vorschussErfassen({
    datum: '2025-04-01',
    betragCent: 40000,
    eigentuemerId,
    bankkontoId,
  })

  assert.equal(jahresbestande(anwendung, 2025)[0]?.endbestandCent, 125000)
  assert.equal(anwendung.jahresabrechnung(2025).vermoegen?.bankkonten[0]?.standCent, 0)
  anwendung.schliessen()

  const wiedereroeffnet = gemeinschaftAnwendung(datei)
  try {
    const [stand] = jahresbestande(wiedereroeffnet, 2025)
    assert.equal(stand?.anfangsbestandCent, 0)
    assert.equal(stand?.anfangsbestandHerkunft, 'kontoauszug')
    assert.equal(stand?.endbestandCent, 125000)
    assert.equal(stand?.endbestandHerkunft, 'kontoauszug')
  } finally {
    wiedereroeffnet.schliessen()
  }
})

test('der Vorjahresendstand ist ein änderbarer Vorschlag mit sichtbarer Abweichung', () => {
  const anwendung = frischeAnwendung()
  const bankkontoId = aufbau(anwendung)
  anwendung.jahreskontostandSpeichern(2025, bankkontoId, {
    anfangsbestandCent: 80000,
    anfangsbestandHerkunft: 'kontoauszug',
    endbestandCent: 123456,
  })
  anwendung.wirtschaftsperiodeAnlegen(2026)

  let stand = jahresbestande(anwendung, 2026)[0]
  assert.equal(stand?.anfangsbestandCent, null)
  assert.equal(stand?.vorgeschlagenerAnfangsbestandCent, 123456)

  anwendung.jahreskontostandSpeichern(2026, bankkontoId, {
    anfangsbestandCent: 123400,
    anfangsbestandHerkunft: 'kontoauszug',
    endbestandCent: null,
  })
  stand = jahresbestande(anwendung, 2026)[0]
  assert.equal(stand?.anfangsbestandCent, 123400)
  assert.equal(stand?.anfangsbestandHerkunft, 'kontoauszug')
  assert.equal(stand?.abweichungZumVorjahrCent, -56)

  anwendung.jahreskontostandSpeichern(2026, bankkontoId, {
    anfangsbestandCent: 123456,
    anfangsbestandHerkunft: 'vorjahresendstand',
    endbestandCent: null,
  })
  stand = jahresbestande(anwendung, 2026)[0]
  assert.equal(stand?.anfangsbestandCent, 123456)
  assert.equal(stand?.anfangsbestandHerkunft, 'vorjahresendstand')
  assert.equal(stand?.abweichungZumVorjahrCent, 0)
})

test('eine Fassung friert Jahresbestände und deren Herkunft ein', () => {
  const anwendung = frischeAnwendung()
  const bankkontoId = aufbau(anwendung)
  anwendung.jahreskontostandSpeichern(2025, bankkontoId, {
    anfangsbestandCent: 10000,
    anfangsbestandHerkunft: 'kontoauszug',
    endbestandCent: 14000,
  })

  const ersteFassung = anwendung.wirtschaftsperiodeAbschliessen(2025)
  assert.throws(
    () =>
      anwendung.jahreskontostandSpeichern(2025, bankkontoId, {
        anfangsbestandCent: 11000,
        anfangsbestandHerkunft: 'kontoauszug',
        endbestandCent: 15000,
      }),
    Eingabefehler,
  )
  anwendung.wirtschaftsperiodeOeffnen(2025, 'Kontoauszug nachgereicht')
  anwendung.jahreskontostandSpeichern(2025, bankkontoId, {
    anfangsbestandCent: 11000,
    anfangsbestandHerkunft: 'kontoauszug',
    endbestandCent: 15000,
  })

  assert.equal(
    jahresbestande(anwendung, 2025, ersteFassung)[0]?.endbestandCent,
    14000,
  )
  assert.equal(
    jahresbestande(anwendung, 2025, ersteFassung)[0]?.anfangsbestandCent,
    10000,
  )
  assert.equal(
    jahresbestande(anwendung, 2025, ersteFassung)[0]?.anfangsbestandHerkunft,
    'kontoauszug',
  )
  assert.equal(jahresbestande(anwendung, 2025)[0]?.endbestandCent, 15000)
  anwendung.wirtschaftsperiodeAbschliessen(2025)
  assert.equal(jahresbestande(anwendung, 2025)[0]?.endbestandCent, 15000)
})

test('fehlender Bestand und ausdrücklich null bleiben unterscheidbar', () => {
  const anwendung = frischeAnwendung()
  const bankkontoId = aufbau(anwendung)

  assert.equal(jahresbestande(anwendung, 2025)[0]?.endbestandCent, null)
  anwendung.jahreskontostandSpeichern(2025, bankkontoId, {
    anfangsbestandCent: null,
    anfangsbestandHerkunft: null,
    endbestandCent: 0,
  })

  const stand = jahresbestande(anwendung, 2025)[0]
  assert.equal(stand?.endbestandCent, 0)
  assert.equal(stand?.endbestandHerkunft, 'kontoauszug')
  assert.throws(
    () =>
      anwendung.jahreskontostandSpeichern(2025, bankkontoId, {
        anfangsbestandCent: null,
        anfangsbestandHerkunft: 'kontoauszug',
        endbestandCent: null,
      }),
    Eingabefehler,
  )
})

test('ein vollständig geleerter Jahresbestand bleibt fehlend und gibt das Bankkonto frei', () => {
  const anwendung = frischeAnwendung()
  const bankkontoId = aufbau(anwendung)
  anwendung.jahreskontostandSpeichern(2025, bankkontoId, {
    anfangsbestandCent: 10000,
    anfangsbestandHerkunft: 'kontoauszug',
    endbestandCent: 12000,
  })

  anwendung.jahreskontostandSpeichern(2025, bankkontoId, {
    anfangsbestandCent: null,
    anfangsbestandHerkunft: null,
    endbestandCent: null,
  })

  assert.equal(jahresbestande(anwendung, 2025)[0]?.anfangsbestandCent, null)
  assert.doesNotThrow(() => anwendung.bankkontoLoeschen(bankkontoId))
  assert.deepEqual(jahresbestande(anwendung, 2025), [])
})

