import assert from 'node:assert/strict'
import test from 'node:test'

import { Eingabefehler, gemeinschaftAnwendung } from '../../src/gemeinschaft/anwendung.ts'
import {
  beispielBankkonto,
  beispielEigentuemer,
  beispielStammdaten,
  frischeAnwendung, frischeDatenbankdatei } from '../hilfen/anwendung.ts'

test('eine Kostenart ist anlegbar und erscheint in der Liste', () => {
  const anwendung = frischeAnwendung()

  anwendung.kostenartAnlegen({ bezeichnung: 'Hausreinigung' })

  const [kostenart] = anwendung.kostenartenuebersicht().kostenarten
  assert.equal(kostenart?.bezeichnung, 'Hausreinigung')
})

test('das Merkmal ist nach dem Betriebskostenkatalog vorbelegt, wo niemand es angibt', () => {
  const anwendung = frischeAnwendung()

  // § 2 Nr. 9 BetrKV — Betriebskosten und damit auf Mieter umlagefähig.
  anwendung.kostenartAnlegen({ bezeichnung: 'Gebäudereinigung und Ungezieferbekämpfung' })
  // § 1 Abs. 2 Nr. 1 BetrKV — ausdrücklich keine Betriebskosten.
  anwendung.kostenartAnlegen({ bezeichnung: 'Verwaltungskosten' })

  const [reinigung, verwaltung] = anwendung.kostenartenuebersicht().kostenarten
  assert.equal(reinigung?.umlagefaehig, true)
  assert.equal(verwaltung?.umlagefaehig, false)
})

test('der Betriebskostenkatalog ist abrufbar und nennt zu jedem Eintrag seine Fundstelle', () => {
  const anwendung = frischeAnwendung()

  const katalog = anwendung.kostenartenuebersicht().betriebskostenkatalog

  const versicherung = katalog.find(
    (eintrag) => eintrag.bezeichnung === 'Sach- und Haftpflichtversicherung',
  )
  assert.equal(versicherung?.umlagefaehig, true)
  assert.equal(versicherung?.fundstelle, '§ 2 Nr. 13 BetrKV')
  assert.ok(katalog.every((eintrag) => eintrag.fundstelle !== ''))
})

test('eine Kostenart ist umbenennbar, ohne dass eine zweite entsteht', () => {
  const anwendung = frischeAnwendung()
  const id = anwendung.kostenartAnlegen({ bezeichnung: 'Hausreinigung' })

  anwendung.kostenartAendern(id, { bezeichnung: 'Treppenhausreinigung' })

  const kostenarten = anwendung.kostenartenuebersicht().kostenarten
  assert.equal(kostenarten.length, 1)
  assert.equal(kostenarten[0]?.bezeichnung, 'Treppenhausreinigung')
})

test('das Merkmal ist gegen den Katalog überschreibbar und nichts blockiert die Eingabe', () => {
  const anwendung = frischeAnwendung()

  // Beides gegen die Vorbelegung — die gesetzliche Regel ist hier
  // Voreinstellung, nicht Invariante.
  const gartenpflege = anwendung.kostenartAnlegen({
    bezeichnung: 'Gartenpflege',
    umlagefaehig: false,
  })
  const verwaltung = anwendung.kostenartAnlegen({
    bezeichnung: 'Verwaltungskosten',
    umlagefaehig: true,
  })

  assert.deepEqual(
    anwendung.kostenartenuebersicht().kostenarten.map((kostenart) => kostenart.umlagefaehig),
    [false, true],
  )

  // Und die Entscheidung bleibt später umkehrbar.
  anwendung.kostenartAendern(gartenpflege, { bezeichnung: 'Gartenpflege', umlagefaehig: true })
  anwendung.kostenartAendern(verwaltung, { bezeichnung: 'Verwaltungskosten', umlagefaehig: false })

  assert.deepEqual(
    anwendung.kostenartenuebersicht().kostenarten.map((kostenart) => kostenart.umlagefaehig),
    [true, false],
  )
})

test('ein Merkmal, das weder ja noch nein ist, wird abgewiesen', () => {
  const anwendung = frischeAnwendung()

  // Fehlen darf die Angabe — das heißt „nimm die Vorbelegung des Katalogs".
  // Etwas anderes als ja oder nein darf sie nicht sein.
  assert.throws(
    () =>
      anwendung.kostenartAnlegen({ bezeichnung: 'Gartenpflege', umlagefaehig: 'ja' as never }),
    (fehler: unknown) => fehler instanceof Eingabefehler,
  )
  assert.deepEqual(anwendung.kostenartenuebersicht().kostenarten, [])
})

test('eine unbenutzte Kostenart ist löschbar', () => {
  const anwendung = frischeAnwendung()
  const id = anwendung.kostenartAnlegen({ bezeichnung: 'Versehentlich angelegt' })

  anwendung.kostenartLoeschen(id)

  assert.deepEqual(anwendung.kostenartenuebersicht().kostenarten, [])
})

test('eine Kostenart, auf die bereits eine Buchung verweist, ist nicht löschbar', () => {
  const anwendung = frischeAnwendung()
  const kostenart = anwendung.kostenartAnlegen({ bezeichnung: 'Gartenpflege' })

  anwendung.buchungErfassen({
    jahr: 2026,
    datum: '2026-05-02',
    betragCent: -34000,
    bankkontoId: anwendung.bankkontoAnlegen(beispielBankkonto),
    kostenartId: kostenart,
    text: 'Frühjahrsschnitt',
  })

  assert.throws(
    () => anwendung.kostenartLoeschen(kostenart),
    (fehler: unknown) => fehler instanceof Eingabefehler,
  )
  assert.equal(anwendung.kostenartenuebersicht().kostenarten.length, 1)
})

test('zwei Kostenarten gleichen Namens werden abgewiesen — auch beim Umbenennen', () => {
  const anwendung = frischeAnwendung()
  anwendung.kostenartAnlegen({ bezeichnung: 'Gartenpflege' })
  const beleuchtung = anwendung.kostenartAnlegen({ bezeichnung: 'Beleuchtung' })

  assert.throws(
    () => anwendung.kostenartAnlegen({ bezeichnung: 'Gartenpflege' }),
    (fehler: unknown) => fehler instanceof Eingabefehler,
  )
  assert.throws(
    () => anwendung.kostenartAendern(beleuchtung, { bezeichnung: 'Gartenpflege' }),
    (fehler: unknown) => fehler instanceof Eingabefehler,
  )

  assert.deepEqual(
    anwendung.kostenartenuebersicht().kostenarten.map((kostenart) => kostenart.bezeichnung),
    ['Gartenpflege', 'Beleuchtung'],
  )
})

test('die Kostenarten überstehen einen Neustart der Anwendung', () => {
  const datei = frischeDatenbankdatei()

  const ersterStart = gemeinschaftAnwendung(datei)
  ersterStart.kostenartAnlegen({ bezeichnung: 'Gartenpflege' })
  ersterStart.kostenartAnlegen({ bezeichnung: 'Verwaltungskosten', umlagefaehig: true })
  const vorher = ersterStart.kostenartenuebersicht().kostenarten
  ersterStart.schliessen()

  const zweiterStart = gemeinschaftAnwendung(datei)
  try {
    assert.deepEqual(zweiterStart.kostenartenuebersicht().kostenarten, vorher)
  } finally {
    zweiterStart.schliessen()
  }
})

test('das Umbenennen lässt ein überschriebenes Merkmal stehen', () => {
  const anwendung = frischeAnwendung()
  const id = anwendung.kostenartAnlegen({ bezeichnung: 'Verwaltungskosten', umlagefaehig: true })

  // Nur der Name ändert sich. Die Vorbelegung des Katalogs würde hier auf
  // „nicht umlagefähig" zurückfallen — die Entscheidung der verwaltenden
  // Person darf sie nicht stillschweigend zurücknehmen.
  anwendung.kostenartAendern(id, { bezeichnung: 'Verwaltung' })

  assert.equal(anwendung.kostenartenuebersicht().kostenarten[0]?.umlagefaehig, true)
})

test('ein Name ohne Zeichen wird abgewiesen, ein Name mit Rand beschnitten gespeichert', () => {
  const anwendung = frischeAnwendung()

  assert.throws(() => anwendung.kostenartAnlegen({ bezeichnung: '' }), Eingabefehler)
  assert.throws(() => anwendung.kostenartAnlegen({ bezeichnung: '   ' }), Eingabefehler)
  assert.throws(() => anwendung.bankkontoAnlegen({ ...beispielBankkonto, bezeichnung: ' ' }), Eingabefehler)
  assert.throws(
    () => anwendung.eigentuemerAnlegen({ ...beispielEigentuemer, name: '\t' }),
    Eingabefehler,
  )
  assert.throws(
    () => anwendung.stammdatenPflegen({ ...beispielStammdaten, name: ' ' }),
    Eingabefehler,
  )

  const id = anwendung.kostenartAnlegen({ bezeichnung: '  Hausreinigung ' })
  assert.equal(anwendung.kostenartenuebersicht().kostenarten[0]?.bezeichnung, 'Hausreinigung')
  // Die Eindeutigkeit greift auf dem beschnittenen Wert.
  assert.throws(() => anwendung.kostenartAnlegen({ bezeichnung: 'Hausreinigung  ' }), Eingabefehler)
  assert.throws(() => anwendung.kostenartAendern(id, { bezeichnung: ' ' }), Eingabefehler)
})

test('eine leere Anschrift wird abgewiesen, Kopf- und Fußzeile dürfen leer bleiben', () => {
  const anwendung = frischeAnwendung()

  assert.throws(
    () =>
      anwendung.eigentuemerAnlegen({
        name: 'Vera Brandt',
        anschrift: { strasse: '', plz: '', ort: '' },
      }),
    Eingabefehler,
  )
  assert.doesNotThrow(() =>
    anwendung.stammdatenPflegen({
      ...beispielStammdaten,
      dokument: { ...beispielStammdaten.dokument, kopfzeile: '', fusszeile: '' },
    }),
  )
})
