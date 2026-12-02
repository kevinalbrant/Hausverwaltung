import assert from 'node:assert/strict'
import test from 'node:test'

import { Eingabefehler, gemeinschaftAnwendung } from '../../src/gemeinschaft/anwendung.ts'
import {
  beispielBankkonto,
  beispielEigentuemer,
  beispielStammdaten,
  frischeAnwendung,
  frischeDatenbankdatei,
  legeAchtEinheitenAn,
} from '../hilfen/anwendung.ts'

test('solange nichts erfasst ist, ist die Übersicht der Einheiten leer', () => {
  const anwendung = frischeAnwendung()

  const uebersicht = anwendung.einheitenuebersicht()

  assert.deepEqual(uebersicht.einheiten, [])
  assert.deepEqual(uebersicht.eigentuemer, [])
  assert.equal(uebersicht.miteigentumsanteileSumme, 0)
})

test('ein Eigentümer ohne Einheit bleibt sichtbar, damit ihm eine zugeordnet werden kann', () => {
  const anwendung = frischeAnwendung()

  anwendung.eigentuemerAnlegen(beispielEigentuemer)

  const uebersicht = anwendung.einheitenuebersicht()
  assert.deepEqual(uebersicht.einheiten, [])
  assert.equal(uebersicht.eigentuemer.length, 1)
  assert.equal(uebersicht.eigentuemer[0]?.name, beispielEigentuemer.name)
})

test('eine Einheit wird mit Bezeichnung, Miteigentumsanteil, Wohnfläche und Eigentümer geführt', () => {
  const anwendung = frischeAnwendung()
  const eigentuemer = anwendung.eigentuemerAnlegen(beispielEigentuemer)

  anwendung.einheitAnlegen({
    bezeichnung: 'Wohnung 1, Erdgeschoss links',
    miteigentumsanteil: 125,
    wohnflaecheQuadratdezimeter: 7245,
    eigentuemerId: eigentuemer,
  })

  const [einheit] = anwendung.einheitenuebersicht().einheiten
  assert.equal(einheit?.bezeichnung, 'Wohnung 1, Erdgeschoss links')
  assert.equal(einheit?.miteigentumsanteil, 125)
  assert.equal(einheit?.wohnflaecheQuadratdezimeter, 7245)
  assert.equal(einheit?.eigentuemer.name, beispielEigentuemer.name)
  assert.deepEqual(einheit?.eigentuemer.anschrift, beispielEigentuemer.anschrift)
})

test('eine Einheit ist änderbar, ohne dass eine zweite entsteht', () => {
  const anwendung = frischeAnwendung()
  const eigentuemer = anwendung.eigentuemerAnlegen(beispielEigentuemer)
  const einheit = anwendung.einheitAnlegen({
    bezeichnung: 'Wohnung 1',
    miteigentumsanteil: 125,
    wohnflaecheQuadratdezimeter: 7245,
    eigentuemerId: eigentuemer,
  })

  anwendung.einheitAendern(einheit, {
    bezeichnung: 'Wohnung 1, Erdgeschoss links',
    miteigentumsanteil: 130,
    wohnflaecheQuadratdezimeter: 7500,
    eigentuemerId: eigentuemer,
  })

  const { einheiten } = anwendung.einheitenuebersicht()
  assert.equal(einheiten.length, 1)
  assert.equal(einheiten[0]?.bezeichnung, 'Wohnung 1, Erdgeschoss links')
  assert.equal(einheiten[0]?.miteigentumsanteil, 130)
  assert.equal(einheiten[0]?.wohnflaecheQuadratdezimeter, 7500)
})

test('ein Eigentümer besitzt mehrere Einheiten und wird nur an einer Stelle gepflegt', () => {
  const anwendung = frischeAnwendung()
  const eigentuemer = anwendung.eigentuemerAnlegen(beispielEigentuemer)
  for (const bezeichnung of ['Wohnung 1', 'Wohnung 2']) {
    anwendung.einheitAnlegen({
      bezeichnung,
      miteigentumsanteil: 125,
      wohnflaecheQuadratdezimeter: 7245,
      eigentuemerId: eigentuemer,
    })
  }

  anwendung.eigentuemerAendern(eigentuemer, {
    ...beispielEigentuemer,
    anschrift: { strasse: 'Am Markt 3', plz: '30159', ort: 'Hannover' },
  })

  const { einheiten } = anwendung.einheitenuebersicht()
  assert.equal(einheiten.length, 2)
  for (const einheit of einheiten) {
    assert.equal(einheit.eigentuemer.anschrift.strasse, 'Am Markt 3')
  }
})

test('die Summe der Miteigentumsanteile wird ausgewiesen und stimmt sie, gilt sie als stimmig', () => {
  const anwendung = frischeAnwendung()
  anwendung.stammdatenPflegen(beispielStammdaten)

  legeAchtEinheitenAn(anwendung)

  const uebersicht = anwendung.einheitenuebersicht()
  assert.equal(uebersicht.miteigentumsanteileSumme, 1000)
  assert.equal(uebersicht.miteigentumsanteileGesamt, 1000)
  assert.equal(uebersicht.miteigentumsanteileWeichenAb, false)
})

test('weicht die Summe vom hinterlegten Gesamtwert ab, ist das sichtbar, blockiert aber nicht', () => {
  const anwendung = frischeAnwendung()
  anwendung.stammdatenPflegen(beispielStammdaten)
  const eigentuemer = anwendung.eigentuemerAnlegen(beispielEigentuemer)

  // Ein Tippfehler in der letzten Stelle — die Eingabe wird trotzdem angenommen.
  anwendung.einheitAnlegen({
    bezeichnung: 'Wohnung 1',
    miteigentumsanteil: 1250,
    wohnflaecheQuadratdezimeter: 7245,
    eigentuemerId: eigentuemer,
  })

  const uebersicht = anwendung.einheitenuebersicht()
  assert.equal(uebersicht.miteigentumsanteileSumme, 1250)
  assert.equal(uebersicht.miteigentumsanteileGesamt, 1000)
  assert.equal(uebersicht.miteigentumsanteileWeichenAb, true)
  assert.equal(uebersicht.einheiten.length, 1)
})

test('ohne Stammdaten gibt es keinen Gesamtwert, gegen den sich die Summe prüfen ließe', () => {
  const anwendung = frischeAnwendung()
  const eigentuemer = anwendung.eigentuemerAnlegen(beispielEigentuemer)
  anwendung.einheitAnlegen({
    bezeichnung: 'Wohnung 1',
    miteigentumsanteil: 125,
    wohnflaecheQuadratdezimeter: 7245,
    eigentuemerId: eigentuemer,
  })

  const uebersicht = anwendung.einheitenuebersicht()
  assert.equal(uebersicht.miteigentumsanteileGesamt, null)
  assert.equal(uebersicht.miteigentumsanteileWeichenAb, false)
})

test('eine Einheit ohne bestehenden Eigentümer wird abgewiesen', () => {
  const anwendung = frischeAnwendung()

  assert.throws(
    () =>
      anwendung.einheitAnlegen({
        bezeichnung: 'Wohnung 1',
        miteigentumsanteil: 125,
        wohnflaecheQuadratdezimeter: 7245,
        eigentuemerId: 999,
      }),
    (fehler: unknown) => fehler instanceof Eingabefehler,
  )
  assert.deepEqual(anwendung.einheitenuebersicht().einheiten, [])
})

test('gebrochene oder negative Anteile und Flächen werden abgewiesen', () => {
  const anwendung = frischeAnwendung()
  const eigentuemer = anwendung.eigentuemerAnlegen(beispielEigentuemer)
  const einheit = {
    bezeichnung: 'Wohnung 1',
    miteigentumsanteil: 125,
    wohnflaecheQuadratdezimeter: 7245,
    eigentuemerId: eigentuemer,
  }

  for (const abweichung of [
    { miteigentumsanteil: 12.5 },
    { miteigentumsanteil: -125 },
    { wohnflaecheQuadratdezimeter: 72.45 },
    { wohnflaecheQuadratdezimeter: -7245 },
    { bezeichnung: undefined as never },
  ]) {
    assert.throws(
      () => anwendung.einheitAnlegen({ ...einheit, ...abweichung }),
      (fehler: unknown) => fehler instanceof Eingabefehler,
      `erwartet für ${JSON.stringify(abweichung)}`,
    )
  }

  assert.deepEqual(anwendung.einheitenuebersicht().einheiten, [])
})

test('ein Eigentümer ohne Anschrift wird abgewiesen', () => {
  const anwendung = frischeAnwendung()

  assert.throws(
    () => anwendung.eigentuemerAnlegen({ ...beispielEigentuemer, anschrift: undefined as never }),
    (fehler: unknown) => fehler instanceof Eingabefehler,
  )
  assert.deepEqual(anwendung.einheitenuebersicht().eigentuemer, [])
})

test('das Ändern einer unbekannten Einheit wird abgewiesen', () => {
  const anwendung = frischeAnwendung()
  const eigentuemer = anwendung.eigentuemerAnlegen(beispielEigentuemer)

  assert.throws(
    () =>
      anwendung.einheitAendern(999, {
        bezeichnung: 'Wohnung 1',
        miteigentumsanteil: 125,
        wohnflaecheQuadratdezimeter: 7245,
        eigentuemerId: eigentuemer,
      }),
    (fehler: unknown) => fehler instanceof Eingabefehler,
  )
})

test('die Einheiten überstehen einen Neustart der Anwendung', () => {
  const datei = frischeDatenbankdatei()

  const ersterStart = gemeinschaftAnwendung(datei)
  ersterStart.stammdatenPflegen(beispielStammdaten)
  legeAchtEinheitenAn(ersterStart)
  const vorher = ersterStart.einheitenuebersicht()
  ersterStart.schliessen()

  const zweiterStart = gemeinschaftAnwendung(datei)
  try {
    assert.deepEqual(zweiterStart.einheitenuebersicht(), vorher)
  } finally {
    zweiterStart.schliessen()
  }
})

test('eine versehentlich angelegte Einheit ist samt Eigentumszuordnung löschbar', () => {
  const anwendung = frischeAnwendung()
  const eigentuemer = anwendung.eigentuemerAnlegen(beispielEigentuemer)
  const einheit = anwendung.einheitAnlegen({
    bezeichnung: 'Vertippt',
    miteigentumsanteil: 125,
    wohnflaecheQuadratdezimeter: 7245,
    eigentuemerId: eigentuemer,
  })

  anwendung.einheitLoeschen(einheit)
  assert.deepEqual(anwendung.einheitenuebersicht().einheiten, [])

  // Der Eigentümer verweist nun auf nichts mehr und geht ebenfalls.
  anwendung.eigentuemerLoeschen(eigentuemer)
  assert.deepEqual(anwendung.einheitenuebersicht().eigentuemer, [])
  assert.throws(() => anwendung.einheitLoeschen(einheit), Eingabefehler)
})

test('was verweist, verhindert das Löschen — und die Einheit bleibt ganz', () => {
  const anwendung = frischeAnwendung()
  const eigentuemer = anwendung.eigentuemerAnlegen(beispielEigentuemer)
  const einheit = anwendung.einheitAnlegen({
    bezeichnung: 'Wohnung 1',
    miteigentumsanteil: 125,
    wohnflaecheQuadratdezimeter: 7245,
    eigentuemerId: eigentuemer,
  })
  const konto = anwendung.bankkontoAnlegen(beispielBankkonto)
  anwendung.wirtschaftsperiodeAnlegen(2026)

  // Dem Eigentümer gehört eine Einheit.
  assert.throws(() => anwendung.eigentuemerLoeschen(eigentuemer), /verweist/)

  anwendung.vorschussErfassen({
    zuordnungsjahr: 2026,
    datum: '2026-01-03',
    betragCent: 24000,
    eigentuemerId: eigentuemer,
    bankkontoId: konto,
  })
  assert.throws(() => anwendung.bankkontoLoeschen(konto), /verweist/)

  const kostenart = anwendung.kostenartAnlegen({ bezeichnung: 'Hausreinigung' })
  anwendung.buchungErfassen({
    jahr: 2026,
    datum: '2026-05-01',
    betragCent: -1000,
    bankkontoId: konto,
    kostenartId: kostenart,
    text: 'x',
  })
  anwendung.umlageschluesselFestlegen(2026, kostenart, { typ: 'personenzahl' })
  anwendung.personenzahlenFestlegen(2026, [{ einheitId: einheit, anzahl: 2 }])
  assert.throws(() => anwendung.einheitLoeschen(einheit), /verweist/)

  // Die Zuordnung ist nicht mit gestorben: die Einheit hat weiter ihren Eigentümer.
  assert.equal(anwendung.einheitenuebersicht().einheiten[0]?.eigentuemer.id, eigentuemer)
})
