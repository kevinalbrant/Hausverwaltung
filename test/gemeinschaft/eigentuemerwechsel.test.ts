import assert from 'node:assert/strict'
import test from 'node:test'

import {
  Eingabefehler,
  gemeinschaftAnwendung,
  type GemeinschaftAnwendung,
} from '../../src/gemeinschaft/anwendung.ts'
import {
  beispielBankkonto,
  beispielEigentuemer,
  beispielStammdaten,
  frischeAnwendung,
  frischeDatenbankdatei,
} from '../hilfen/anwendung.ts'

/**
 * Der Eigentümerwechsel aus Sicht der verwaltenden Person: sie erfasst ihn mit
 * Stichtag, und die aktuelle Jahresabrechnung verwendet den Eigentümer am
 * Periodenende.
 */

const verkaeufer = beispielEigentuemer
const kaeufer = {
  name: 'Marlene Kupfer',
  anschrift: { strasse: 'Kurze Straße 12', plz: '30159', ort: 'Hannover' },
}
const dritte = {
  name: 'Sibylle Ahrend',
  anschrift: { strasse: 'Bahnhofsallee 4', plz: '31134', ort: 'Hildesheim' },
}

/**
 * Eine Gemeinschaft mit einer einzigen Einheit — mehr braucht kein Test dieses
 * Tickets: der Wechsel betrifft eine Einheit, und eine zweite verteilte nur die
 * Beträge um.
 */
function eineEinheit(anwendung: GemeinschaftAnwendung): {
  readonly einheit: number
  readonly verkaeufer: number
  readonly kaeufer: number
} {
  anwendung.stammdatenPflegen(beispielStammdaten)
  const erster = anwendung.eigentuemerAnlegen(verkaeufer)
  const zweiter = anwendung.eigentuemerAnlegen(kaeufer)

  return {
    einheit: anwendung.einheitAnlegen({
      bezeichnung: 'Wohnung 1, Erdgeschoss links',
      miteigentumsanteil: 1000,
      wohnflaecheQuadratdezimeter: 7245,
      eigentuemerId: erster,
    }),
    verkaeufer: erster,
    kaeufer: zweiter,
  }
}

/** Eine Periode mit einer Ausgabe, damit es überhaupt etwas abzurechnen gibt. */
function periodeMitKosten(anwendung: GemeinschaftAnwendung, jahr: number, betragCent: number): void {
  anwendung.wirtschaftsperiodeAnlegen(jahr)
  const konto = anwendung.bankkontoAnlegen(beispielBankkonto)
  const kostenart = anwendung.kostenartAnlegen({ bezeichnung: `Hausreinigung ${jahr}` })
  anwendung.umlageschluesselFestlegen(jahr, kostenart, { typ: 'miteigentumsanteil' })
  anwendung.buchungErfassen({
    jahr,
    datum: `${jahr}-03-15`,
    betragCent: -betragCent,
    bankkontoId: konto,
    kostenartId: kostenart,
    text: 'Treppenhausreinigung',
  })
}

test('ein Eigentümerwechsel wird je Einheit mit Stichtag erfasst', () => {
  const anwendung = frischeAnwendung()
  const { einheit, kaeufer: neuer } = eineEinheit(anwendung)

  anwendung.eigentuemerwechselErfassen({ einheitId: einheit, eigentuemerId: neuer, ab: '2026-07-01' })

  const vorher = anwendung.einheitenuebersicht('2026-06-30')
  const nachher = anwendung.einheitenuebersicht('2026-07-01')
  assert.equal(vorher.einheiten[0]?.eigentuemer.name, verkaeufer.name)
  assert.equal(nachher.einheiten[0]?.eigentuemer.name, kaeufer.name)
})

test('die Zuordnung ist für jeden Zeitpunkt abfragbar, auch für einen vor der Erfassung', () => {
  const anwendung = frischeAnwendung()
  const { einheit, kaeufer: neuer } = eineEinheit(anwendung)
  const dritterId = anwendung.eigentuemerAnlegen(dritte)

  anwendung.eigentuemerwechselErfassen({ einheitId: einheit, eigentuemerId: neuer, ab: '2026-07-01' })
  anwendung.eigentuemerwechselErfassen({
    einheitId: einheit,
    eigentuemerId: dritterId,
    ab: '2028-02-29',
  })

  const namenAm = (tag: string) => anwendung.einheitenuebersicht(tag).einheiten[0]?.eigentuemer.name
  assert.equal(namenAm('1998-01-01'), verkaeufer.name)
  assert.equal(namenAm('2026-06-30'), verkaeufer.name)
  assert.equal(namenAm('2027-12-31'), kaeufer.name)
  assert.equal(namenAm('2028-02-29'), dritte.name)
  assert.equal(namenAm('2099-12-31'), dritte.name)
})

test('die Eigentümerfolge einer Einheit steht vollständig in der Übersicht', () => {
  const anwendung = frischeAnwendung()
  const { einheit, kaeufer: neuer } = eineEinheit(anwendung)

  anwendung.eigentuemerwechselErfassen({ einheitId: einheit, eigentuemerId: neuer, ab: '2026-07-01' })

  const { zuordnungen } = anwendung.einheitenuebersicht()
  assert.equal(zuordnungen.length, 2)
  // Die erste Zuordnung trägt keinen Stichtag: wann die Einheit ihrem ersten
  // Eigentümer zugefallen ist, weiß die Verwaltung nicht.
  assert.deepEqual(
    zuordnungen.map((eintrag) => [eintrag.einheitId, eintrag.ab, eintrag.eigentuemer.name]),
    [
      [einheit, null, verkaeufer.name],
      [einheit, '2026-07-01', kaeufer.name],
    ],
  )
})

test('eine neue Abrechnung geht an den Eigentümer zum Ende der Periode', () => {
  const anwendung = frischeAnwendung()
  const { einheit, kaeufer: neuer } = eineEinheit(anwendung)
  periodeMitKosten(anwendung, 2026, 120000)

  // Verkauft mitten in der Periode — die Abrechnung des Jahres bekommt der
  // Käufer, nicht der Verkäufer.
  anwendung.eigentuemerwechselErfassen({ einheitId: einheit, eigentuemerId: neuer, ab: '2026-07-01' })

  const abrechnung = anwendung.jahresabrechnung(2026)
  assert.equal(abrechnung.einzelabrechnungen[0]?.einheit.eigentuemer.name, kaeufer.name)
  assert.equal(abrechnung.einzelabrechnungen[0]?.kostenCent, -120000)
})

test('auch der Wirtschaftsplan nennt den Eigentümer zum Ende der Periode', () => {
  const anwendung = frischeAnwendung()
  const { einheit, kaeufer: neuer } = eineEinheit(anwendung)
  anwendung.wirtschaftsperiodeAnlegen(2026)
  const kostenart = anwendung.kostenartAnlegen({ bezeichnung: 'Versicherung' })
  anwendung.umlageschluesselFestlegen(2026, kostenart, { typ: 'miteigentumsanteil' })
  anwendung.wirtschaftsplanFestlegen(2026, [{ kostenartId: kostenart, betragCent: 60000 }])

  anwendung.eigentuemerwechselErfassen({ einheitId: einheit, eigentuemerId: neuer, ab: '2026-07-01' })

  const plan = anwendung.wirtschaftsplan(2026)
  assert.equal(plan.jeEinheit[0]?.einheit.eigentuemer.name, kaeufer.name)
  assert.equal(plan.jeEinheit[0]?.vorschussCent, 60000)
})

test('rückwirkender Eigentümerwechsel aktualisiert die Jahresabrechnung', () => {
  const anwendung = frischeAnwendung()
  const { einheit, verkaeufer: erster, kaeufer: zweiter } = eineEinheit(anwendung)
  periodeMitKosten(anwendung, 2026, 120000)

  // Mitten in der Periode verkauft: ab Juli gehört die Wohnung dem Käufer.
  anwendung.eigentuemerwechselErfassen({
    einheitId: einheit,
    eigentuemerId: zweiter,
    ab: '2026-07-01',
  })
  // Später stellt sich heraus, dass die Wohnung noch im selben Jahr ein zweites
  // Mal den Eigentümer gewechselt hat. Die Live-Abrechnung übernimmt den Nachtrag.
  const dritterId = anwendung.eigentuemerAnlegen(dritte)
  anwendung.eigentuemerwechselErfassen({
    einheitId: einheit,
    eigentuemerId: dritterId,
    ab: '2026-11-01',
  })
  const abrechnung = anwendung.jahresabrechnung(2026)
  assert.equal(abrechnung.einzelabrechnungen[0]?.einheit.eigentuemer.name, dritte.name)
  const dokument = anwendung.einzelabrechnungDokument(dritterId, 2026)
  assert.ok(dokument.html.includes(dritte.name))
  assert.ok(!dokument.html.includes(kaeufer.name))
  for (const fremder of [erster, zweiter]) {
    assert.throws(() => anwendung.einzelabrechnungDokument(fremder, 2026), Eingabefehler)
  }
})

test('ein Wechsel in ein bereits angelegtes Jahr aktualisiert die Abrechnung', () => {
  const anwendung = frischeAnwendung()
  const { einheit, kaeufer: neuer } = eineEinheit(anwendung)
  periodeMitKosten(anwendung, 2026, 120000)

  anwendung.eigentuemerwechselErfassen({ einheitId: einheit, eigentuemerId: neuer, ab: '2026-07-01' })
  assert.equal(anwendung.jahresabrechnung(2026).einzelabrechnungen[0]?.einheit.eigentuemer.name, kaeufer.name)
})

test('ein früherer Wechsel aktualisiert auch eine spätere Jahresabrechnung', () => {
  const anwendung = frischeAnwendung()
  const { einheit, kaeufer: neuer } = eineEinheit(anwendung)
  anwendung.wirtschaftsperiodeAnlegen(2026)
  periodeMitKosten(anwendung, 2027, 120000)

  anwendung.eigentuemerwechselErfassen({ einheitId: einheit, eigentuemerId: neuer, ab: '2026-07-01' })
  assert.equal(anwendung.jahresabrechnung(2027).einzelabrechnungen[0]?.einheit.eigentuemer.name, kaeufer.name)
})

test('ein Wechsel zum selben Stichtag berichtigt den erfassten, statt ihn zu verdoppeln', () => {
  const anwendung = frischeAnwendung()
  const { einheit, kaeufer: neuer } = eineEinheit(anwendung)
  const dritterId = anwendung.eigentuemerAnlegen(dritte)

  anwendung.eigentuemerwechselErfassen({ einheitId: einheit, eigentuemerId: neuer, ab: '2026-07-01' })
  anwendung.eigentuemerwechselErfassen({
    einheitId: einheit,
    eigentuemerId: dritterId,
    ab: '2026-07-01',
  })

  assert.equal(anwendung.einheitenuebersicht().zuordnungen.length, 2)
  assert.equal(anwendung.einheitenuebersicht('2026-07-01').einheiten[0]?.eigentuemer.name, dritte.name)
})

test('ein zurückgenommener Wechsel lässt wieder gelten, was vor ihm galt', () => {
  const anwendung = frischeAnwendung()
  const { einheit, kaeufer: neuer } = eineEinheit(anwendung)
  anwendung.eigentuemerwechselErfassen({ einheitId: einheit, eigentuemerId: neuer, ab: '2026-07-01' })

  anwendung.eigentuemerwechselLoeschen(einheit, '2026-07-01')

  assert.equal(anwendung.einheitenuebersicht('2026-07-01').einheiten[0]?.eigentuemer.name, verkaeufer.name)
  assert.equal(anwendung.einheitenuebersicht().zuordnungen.length, 1)
})

test('das Zurücknehmen eines nie erfassten Wechsels wird abgewiesen', () => {
  const anwendung = frischeAnwendung()
  const { einheit } = eineEinheit(anwendung)

  assert.throws(
    () => anwendung.eigentuemerwechselLoeschen(einheit, '2026-07-01'),
    (fehler: unknown) => fehler instanceof Eingabefehler,
  )
  assert.equal(anwendung.einheitenuebersicht().einheiten[0]?.eigentuemer.name, verkaeufer.name)
})

test('das Ändern der Einheit berichtigt den ersten Eigentümer und nicht den heutigen', () => {
  const anwendung = frischeAnwendung()
  const { einheit, kaeufer: neuer } = eineEinheit(anwendung)
  const dritterId = anwendung.eigentuemerAnlegen(dritte)
  anwendung.eigentuemerwechselErfassen({ einheitId: einheit, eigentuemerId: neuer, ab: '2026-07-01' })

  anwendung.einheitAendern(einheit, {
    bezeichnung: 'Wohnung 1, Erdgeschoss links',
    miteigentumsanteil: 1000,
    wohnflaecheQuadratdezimeter: 7245,
    eigentuemerId: dritterId,
  })

  assert.equal(anwendung.einheitenuebersicht('2026-06-30').einheiten[0]?.eigentuemer.name, dritte.name)
  assert.equal(anwendung.einheitenuebersicht('2026-07-01').einheiten[0]?.eigentuemer.name, kaeufer.name)
})

test('ein Wechsel auf eine unbekannte Einheit oder einen unbekannten Eigentümer wird abgewiesen', () => {
  const anwendung = frischeAnwendung()
  const { einheit, kaeufer: neuer } = eineEinheit(anwendung)

  for (const eingabe of [
    { einheitId: 999, eigentuemerId: neuer, ab: '2026-07-01' },
    { einheitId: einheit, eigentuemerId: 999, ab: '2026-07-01' },
  ]) {
    assert.throws(
      () => anwendung.eigentuemerwechselErfassen(eingabe),
      (fehler: unknown) => fehler instanceof Eingabefehler,
      `erwartet für ${JSON.stringify(eingabe)}`,
    )
  }
  assert.equal(anwendung.einheitenuebersicht().zuordnungen.length, 1)
})

test('ein unbrauchbarer Stichtag wird abgewiesen', () => {
  const anwendung = frischeAnwendung()
  const { einheit, kaeufer: neuer } = eineEinheit(anwendung)

  for (const ab of ['01.07.2026', '2026-02-30', '2026-7-1', '', '1899-12-31', '3000-01-01']) {
    assert.throws(
      () => anwendung.eigentuemerwechselErfassen({ einheitId: einheit, eigentuemerId: neuer, ab }),
      (fehler: unknown) => fehler instanceof Eingabefehler,
      `erwartet für ${ab}`,
    )
  }
  assert.equal(anwendung.einheitenuebersicht().zuordnungen.length, 1)
})

test('die Eigentümerfolge übersteht einen Neustart der Anwendung', () => {
  const datei = frischeDatenbankdatei()

  const ersterStart = gemeinschaftAnwendung(datei)
  const { einheit, kaeufer: neuer } = eineEinheit(ersterStart)
  ersterStart.eigentuemerwechselErfassen({
    einheitId: einheit,
    eigentuemerId: neuer,
    ab: '2026-07-01',
  })
  const vorher = ersterStart.einheitenuebersicht('2026-07-01')
  ersterStart.schliessen()

  const zweiterStart = gemeinschaftAnwendung(datei)
  try {
    assert.deepEqual(zweiterStart.einheitenuebersicht('2026-07-01'), vorher)
  } finally {
    zweiterStart.schliessen()
  }
})
