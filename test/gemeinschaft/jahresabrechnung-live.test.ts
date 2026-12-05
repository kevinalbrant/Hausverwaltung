import assert from 'node:assert/strict'
import test from 'node:test'

import { beispielEigentuemer, beispielStammdaten, frischeAnwendung } from '../hilfen/anwendung.ts'

function aufbauen() {
  const anwendung = frischeAnwendung()
  anwendung.stammdatenPflegen(beispielStammdaten)
  const eigentuemerId = anwendung.eigentuemerAnlegen(beispielEigentuemer)
  const einheitId = anwendung.einheitAnlegen({
    bezeichnung: 'Wohnung 1',
    miteigentumsanteil: 1000,
    wohnflaecheQuadratdezimeter: 5000,
    eigentuemerId,
  })
  const kontoId = anwendung.bankkontoAnlegen({
    bezeichnung: 'Girokonto',
    zweck: 'bewirtschaftung',
    anfangsbestandCent: 0,
    anfangsjahr: 2026,
  })
  const kostenartId = anwendung.kostenartAnlegen({ bezeichnung: 'Versicherung' })
  anwendung.wirtschaftsperiodeAnlegen(2026)
  anwendung.umlageschluesselFestlegen(2026, kostenartId, { typ: 'miteigentumsanteil' })
  anwendung.buchungErfassen({
    jahr: 2026,
    datum: '2026-03-01',
    betragCent: -100000,
    bankkontoId: kontoId,
    kostenartId,
  })
  return { anwendung, kontoId, kostenartId, einheitId, eigentuemerId }
}

test('Jahresabrechnung und Dokument rechnen immer den aktuellen Stand', () => {
  const { anwendung, kontoId, kostenartId, einheitId, eigentuemerId } = aufbauen()
  assert.equal(anwendung.jahresabrechnung(2026).kostenCent, -100000)

  anwendung.buchungErfassen({
    jahr: 2026,
    datum: '2026-04-01',
    betragCent: -50000,
    bankkontoId: kontoId,
    kostenartId,
  })

  const abrechnung = anwendung.jahresabrechnung(2026)
  assert.equal(abrechnung.kostenCent, -150000)
  assert.equal(abrechnung.einzelabrechnungen[0]?.einheit.id, einheitId)
  assert.doesNotMatch(anwendung.einzelabrechnungDokument(eigentuemerId, 2026).html, /Fassung \d/)
})

test('eine frühere Wirtschaftsperiode lässt sich weiter korrigieren', () => {
  const { anwendung, kontoId, kostenartId } = aufbauen()
  anwendung.wirtschaftsperiodeAnlegen(2027)

  anwendung.buchungErfassen({
    jahr: 2026,
    datum: '2026-05-01',
    betragCent: -20000,
    bankkontoId: kontoId,
    kostenartId,
  })

  assert.equal(anwendung.jahresabrechnung(2026).kostenCent, -120000)
})
