import assert from 'node:assert/strict'
import test from 'node:test'

import { oeffneDatenbank } from '../../src/datenbank/datenbank.ts'
import { migrationen, type Migration } from '../../src/datenbank/migrationen.ts'
import { Eingabefehler, gemeinschaftAnwendung } from '../../src/gemeinschaft/anwendung.ts'
import { frischeAnwendung, frischeDatenbankdatei } from '../hilfen/anwendung.ts'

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

test('eine unbenutzte Kostenart ist löschbar', () => {
  const anwendung = frischeAnwendung()
  const id = anwendung.kostenartAnlegen({ bezeichnung: 'Versehentlich angelegt' })

  anwendung.kostenartLoeschen(id)

  assert.deepEqual(anwendung.kostenartenuebersicht().kostenarten, [])
})

/**
 * Eine Buchung, wie Ticket 04 sie mitbringt — hier auf das reduziert, worauf es
 * ankommt: ein Verweis auf die Kostenart. Sobald es Buchungen wirklich gibt,
 * tritt der fachliche Auftrag „erfasse eine Buchung" an diese Stelle und die
 * Attrappe entfällt.
 */
const buchungAttrappe: Migration = {
  version: Math.max(...migrationen.map((migration) => migration.version)) + 1,
  name: 'test-buchung-verweist-auf-kostenart',
  sql: `
    CREATE TABLE buchung (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      kostenart_id INTEGER NOT NULL REFERENCES kostenart (id)
    );
  `,
}

test('eine Kostenart, auf die bereits eine Buchung verweist, ist nicht löschbar', () => {
  const datei = frischeDatenbankdatei()
  const anwendung = gemeinschaftAnwendung(datei)

  try {
    const id = anwendung.kostenartAnlegen({ bezeichnung: 'Gartenpflege' })

    const daneben = oeffneDatenbank(datei, [...migrationen, buchungAttrappe])
    daneben.prepare('INSERT INTO buchung (kostenart_id) VALUES (?)').run(id)
    daneben.close()

    assert.throws(
      () => anwendung.kostenartLoeschen(id),
      (fehler: unknown) => fehler instanceof Eingabefehler,
    )
    assert.equal(anwendung.kostenartenuebersicht().kostenarten.length, 1)
  } finally {
    anwendung.schliessen()
  }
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
