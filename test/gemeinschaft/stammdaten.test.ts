import assert from 'node:assert/strict'
import test from 'node:test'

import { Eingabefehler, gemeinschaftAnwendung } from '../../src/gemeinschaft/anwendung.ts'
import { beispielStammdaten, frischeAnwendung, frischeDatenbankdatei } from '../hilfen/anwendung.ts'

test('solange nichts erfasst ist, gibt es keine Stammdaten der Gemeinschaft', () => {
  const anwendung = frischeAnwendung()

  assert.equal(anwendung.stammdaten(), null)
})

test('Name, Anschrift und Bankverbindung werden hinterlegt und wieder ausgegeben', () => {
  const anwendung = frischeAnwendung()

  anwendung.stammdatenPflegen(beispielStammdaten)

  assert.deepEqual(anwendung.stammdaten(), beispielStammdaten)
})

test('erneutes Pflegen ändert die eine Gemeinschaft, statt eine zweite anzulegen', () => {
  const anwendung = frischeAnwendung()
  anwendung.stammdatenPflegen(beispielStammdaten)

  anwendung.stammdatenPflegen({
    ...beispielStammdaten,
    name: 'WEG Lindenstraße 7',
    bankverbindung: { ...beispielStammdaten.bankverbindung, kreditinstitut: 'Volksbank Hannover' },
  })

  assert.equal(anwendung.stammdaten()?.name, 'WEG Lindenstraße 7')
  assert.equal(anwendung.stammdaten()?.bankverbindung.kreditinstitut, 'Volksbank Hannover')
  assert.deepEqual(anwendung.stammdaten()?.anschrift, beispielStammdaten.anschrift)
})

test('Kopfzeile, Fußzeile und Anschreiben sind pflegbar und bleiben erhalten', () => {
  const anwendung = frischeAnwendung()
  anwendung.stammdatenPflegen(beispielStammdaten)

  anwendung.stammdatenPflegen({
    ...beispielStammdaten,
    dokument: {
      kopfzeile: 'Verwaltet von Vera Brandt',
      fusszeile: 'Rückfragen an vera.brandt@example.org',
      anschreibenJahresabrechnung: 'anbei erhalten Sie Ihre Jahresabrechnung.',
      anschreibenWirtschaftsplan: 'anbei erhalten Sie Ihren Wirtschaftsplan.',
      anschreibenBetriebskostenabrechnung: 'anbei erhalten Sie Ihre Betriebskostenabrechnung.',
    },
  })

  assert.deepEqual(anwendung.stammdaten()?.dokument, {
    kopfzeile: 'Verwaltet von Vera Brandt',
    fusszeile: 'Rückfragen an vera.brandt@example.org',
    anschreibenJahresabrechnung: 'anbei erhalten Sie Ihre Jahresabrechnung.',
    anschreibenWirtschaftsplan: 'anbei erhalten Sie Ihren Wirtschaftsplan.',
    anschreibenBetriebskostenabrechnung: 'anbei erhalten Sie Ihre Betriebskostenabrechnung.',
  })
})

test('unvollständige Stammdaten werden abgewiesen, statt halb gespeichert zu werden', () => {
  const anwendung = frischeAnwendung()
  const ohneAnschrift = { ...beispielStammdaten, anschrift: undefined }

  assert.throws(
    () => anwendung.stammdatenPflegen(ohneAnschrift as never),
    (fehler: unknown) => fehler instanceof Eingabefehler,
  )
  assert.equal(anwendung.stammdaten(), null)
})

test('eine offensichtlich falsche IBAN wird abgewiesen', () => {
  const anwendung = frischeAnwendung()

  for (const iban of [
    'DE02500105', // zu kurz
    '5001051701370750301', // kein Ländercode
    '12345678901234567890', // nur Ziffern
  ]) {
    assert.throws(
      () =>
        anwendung.stammdatenPflegen({
          ...beispielStammdaten,
          bankverbindung: { ...beispielStammdaten.bankverbindung, iban },
        }),
      (fehler: unknown) => fehler instanceof Eingabefehler,
      `angenommen, obwohl unbrauchbar: ${iban}`,
    )
  }
  assert.equal(anwendung.stammdaten(), null)
})

test('eine formal gültige IBAN wird mit und ohne Gruppierungs-Leerzeichen angenommen', () => {
  const anwendung = frischeAnwendung()

  anwendung.stammdatenPflegen({
    ...beispielStammdaten,
    bankverbindung: { ...beispielStammdaten.bankverbindung, iban: 'DE02 5001 0517 0137 0750 30' },
  })

  // Gespeichert wird der Wert unverändert, so wie eingegeben — die Prüfung
  // normalisiert nichts.
  assert.equal(anwendung.stammdaten()?.bankverbindung.iban, 'DE02 5001 0517 0137 0750 30')
})

test('die Stammdaten überstehen einen Neustart der Anwendung', () => {
  const datei = frischeDatenbankdatei()

  const ersterStart = gemeinschaftAnwendung(datei)
  ersterStart.stammdatenPflegen(beispielStammdaten)
  ersterStart.schliessen()

  const zweiterStart = gemeinschaftAnwendung(datei)
  try {
    assert.deepEqual(zweiterStart.stammdaten(), beispielStammdaten)
  } finally {
    zweiterStart.schliessen()
  }
})
