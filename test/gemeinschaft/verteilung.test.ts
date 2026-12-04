import assert from 'node:assert/strict'
import test from 'node:test'

import {
  Eingabefehler,
  gemeinschaftAnwendung,
  type GemeinschaftAnwendung,
  type Schluesseltyp,
} from '../../src/gemeinschaft/anwendung.ts'
import {
  beispielBankkonto,
  beispielEigentuemer,
  frischeAnwendung,
  frischeDatenbankdatei,
  legeAchtEinheitenAn,
} from '../hilfen/anwendung.ts'

/**
 * Der Aufbau, den fast jeder Test hier braucht: die acht Einheiten des Hauses,
 * ein Bewirtschaftungskonto, zwei Kostenarten und die Wirtschaftsperiode 2026.
 */
function aufbau(anwendung: GemeinschaftAnwendung, schluesselFestlegen = true) {
  const einheiten = legeAchtEinheitenAn(anwendung)
  anwendung.wirtschaftsperiodeAnlegen(2026)
  const bankkonto = anwendung.bankkontoAnlegen(beispielBankkonto)
  const hausreinigung = anwendung.kostenartAnlegen({ bezeichnung: 'Hausreinigung' })
  const wasser = anwendung.kostenartAnlegen({ bezeichnung: 'Wasserversorgung' })

  if (schluesselFestlegen) {
    anwendung.umlageschluesselFestlegen(2026, hausreinigung, { typ: 'miteigentumsanteil' })
    anwendung.umlageschluesselFestlegen(2026, wasser, { typ: 'miteigentumsanteil' })
  }

  return { einheiten, bankkonto, hausreinigung, wasser }
}

/** Die Anteile einer Kostenart in der Reihenfolge der Einheiten. */
function anteile(
  anwendung: GemeinschaftAnwendung,
  jahr: number,
  kostenartId: number,
): readonly number[] {
  return posten(anwendung, jahr, kostenartId).anteile.map((anteil) => anteil.betragCent)
}

function posten(anwendung: GemeinschaftAnwendung, jahr: number, kostenartId: number) {
  const gefunden = anwendung
    .verteilung(jahr)
    .posten.find((kandidat) => kandidat.kostenart?.id === kostenartId)
  assert.ok(gefunden !== undefined, `Kostenart ${kostenartId} fehlt in der Verteilung`)
  return gefunden
}

/**
 * Verteilt einen Betrag nach vorgegebenen Gewichten — über die Anwendung und
 * nicht an ihr vorbei: feste Anteile sind die Gewichte, eine Buchung ist der
 * Betrag, und heraus kommen die Anteile je Einheit.
 *
 * So prüfen die Tests der Rundung dieselbe Funktion, die auch jede andere
 * Verteilung benutzt, ohne eine interne Funktion beim Namen zu nennen.
 */
function verteile(betragCent: number, gewichte: readonly number[]): readonly number[] {
  const anwendung = frischeAnwendung()
  const eigentuemer = anwendung.eigentuemerAnlegen(beispielEigentuemer)
  const einheiten = gewichte.map((_, nummer) =>
    anwendung.einheitAnlegen({
      bezeichnung: `Wohnung ${nummer + 1}`,
      miteigentumsanteil: 100,
      wohnflaecheQuadratdezimeter: 5000,
      eigentuemerId: eigentuemer,
    }),
  )

  const bankkonto = anwendung.bankkontoAnlegen(beispielBankkonto)
  const kostenart = anwendung.kostenartAnlegen({ bezeichnung: 'Sonderfall' })
  anwendung.wirtschaftsperiodeAnlegen(2026)
  anwendung.umlageschluesselFestlegen(2026, kostenart, {
    typ: 'festeAnteile',
    festeAnteile: einheiten.map((einheitId, nummer) => ({
      einheitId,
      gewicht: gewichte[nummer] ?? 0,
    })),
  })
  anwendung.buchungErfassen({
    jahr: 2026,
    datum: '2026-06-01',
    betragCent,
    bankkontoId: bankkonto,
    kostenartId: kostenart,
    text: 'Rechnung',
  })

  return anteile(anwendung, 2026, kostenart)
}

test('Wirtschaftsperioden sind anleg- und auflistbar', () => {
  const anwendung = frischeAnwendung()

  anwendung.wirtschaftsperiodeAnlegen(2026)
  anwendung.wirtschaftsperiodeAnlegen(2025)

  // Die jüngste zuerst — danach wird am häufigsten gefragt.
  assert.deepEqual(anwendung.verteilung().jahre, [2026, 2025])
  assert.equal(anwendung.verteilung().jahr, 2026)
})

test('ohne eine einzige Periode ist die Verteilung leer und nicht kaputt', () => {
  const anwendung = frischeAnwendung()
  legeAchtEinheitenAn(anwendung)

  const verteilung = anwendung.verteilung()

  assert.equal(verteilung.jahr, null)
  assert.deepEqual(verteilung.jahre, [])
  assert.deepEqual(verteilung.posten, [])
})

test('eine neue Kostenverteilung braucht eine bewusste Schlüsselwahl', () => {
  const anwendung = frischeAnwendung()
  const { hausreinigung, wasser } = aufbau(anwendung, false)

  const ungewaehlt = posten(anwendung, 2026, hausreinigung)
  assert.equal(ungewaehlt.schluessel, null)
  assert.equal(anwendung.verteilung(2026).vollstaendigkeit.vollstaendig, false)
  assert.equal(
    anwendung.verteilung(2026).vollstaendigkeit.gruende[0]?.code,
    'schluessel-fehlt',
  )
  assert.throws(
    () => anwendung.wirtschaftsperiodeAbschliessen(2026),
    (fehler: unknown) => fehler instanceof Eingabefehler,
  )

  anwendung.umlageschluesselFestlegen(2026, hausreinigung, { typ: 'miteigentumsanteil' })
  anwendung.umlageschluesselFestlegen(2026, wasser, { typ: 'miteigentumsanteil' })
  assert.equal(anwendung.verteilung(2026).vollstaendigkeit.vollstaendig, true)
})

test('feste Eurobeträge bleiben bei einer Unterverteilung unverändert', () => {
  const anwendung = frischeAnwendung()
  const eigentuemer = anwendung.eigentuemerAnlegen(beispielEigentuemer)
  const einheiten = [1, 2, 3].map((nummer) =>
    anwendung.einheitAnlegen({
      bezeichnung: `Wohnung ${nummer}`,
      miteigentumsanteil: 100,
      wohnflaecheQuadratdezimeter: 5000,
      eigentuemerId: eigentuemer,
    }),
  )
  const bankkonto = anwendung.bankkontoAnlegen(beispielBankkonto)
  const kostenart = anwendung.kostenartAnlegen({ bezeichnung: 'Versicherung' })
  anwendung.wirtschaftsperiodeAnlegen(2026)
  const buchungId = anwendung.buchungErfassen({
    jahr: 2026,
    betragCent: -800000,
    bankkontoId: bankkonto,
    kostenartId: kostenart,
  })

  anwendung.umlageschluesselFestlegen(2026, kostenart, {
    typ: 'festeEurobetraege',
    festeEurobetraege: einheiten.map((einheitId) => ({ einheitId, betragCent: -100000 })),
  })

  const versicherung = posten(anwendung, 2026, kostenart)
  assert.deepEqual(versicherung.anteile.map((anteil) => anteil.betragCent), [
    -100000,
    -100000,
    -100000,
  ])
  assert.equal(versicherung.zugeordnetCent, -300000)
  assert.equal(versicherung.offenCent, -500000)
  assert.equal(anwendung.verteilung(2026).vollstaendigkeit.vollstaendig, false)
  assert.ok(
    anwendung.verteilung(2026).vollstaendigkeit.gruende.some(
      (grund) => grund.code === 'verteilungsdifferenz',
    ),
  )
  assert.throws(
    () => anwendung.wirtschaftsperiodeAbschliessen(2026),
    (fehler: unknown) => fehler instanceof Eingabefehler,
  )

  const betraege = (letzter: number) =>
    anwendung.umlageschluesselFestlegen(2026, kostenart, {
      typ: 'festeEurobetraege',
      festeEurobetraege: [
        { einheitId: einheiten[0]!, betragCent: -200000 },
        { einheitId: einheiten[1]!, betragCent: -250000 },
        { einheitId: einheiten[2]!, betragCent: letzter },
      ],
    })

  betraege(-360000)
  assert.equal(posten(anwendung, 2026, kostenart).offenCent, 10000)
  assert.equal(anwendung.verteilung(2026).vollstaendigkeit.vollstaendig, false)

  betraege(-350000)
  assert.equal(anwendung.verteilung(2026).vollstaendigkeit.vollstaendig, true)
  assert.equal(anwendung.wirtschaftsperiodeAbschliessen(2026), 1)
  assert.deepEqual(
    anwendung.jahresabrechnung(2026).einzelabrechnungen.map(
      (eintrag) => eintrag.anteile[0]?.betragCent,
    ),
    [-200000, -250000, -350000],
  )

  anwendung.wirtschaftsperiodeOeffnen(2026, 'Gesamtkosten wurden berichtigt.')
  anwendung.buchungAendern(buchungId, {
    jahr: 2026,
    betragCent: -700000,
    bankkontoId: bankkonto,
    kostenartId: kostenart,
  })
  assert.equal(posten(anwendung, 2026, kostenart).offenCent, 100000)
  assert.equal(anwendung.verteilung(2026).vollstaendigkeit.vollstaendig, false)

  betraege(-250000)
  assert.equal(anwendung.verteilung(2026).vollstaendigkeit.vollstaendig, true)
  assert.equal(anwendung.wirtschaftsperiodeAbschliessen(2026), 2)
  assert.deepEqual(
    anwendung.jahresabrechnung(2026, 1).einzelabrechnungen.map(
      (eintrag) => eintrag.anteile[0]?.betragCent,
    ),
    [-200000, -250000, -350000],
  )
})

test('Gutschriften brauchen Beträge mit passendem Vorzeichen', () => {
  const anwendung = frischeAnwendung()
  const eigentuemer = anwendung.eigentuemerAnlegen(beispielEigentuemer)
  const einheiten = [1, 2].map((nummer) =>
    anwendung.einheitAnlegen({
      bezeichnung: `Wohnung ${nummer}`,
      miteigentumsanteil: 500,
      wohnflaecheQuadratdezimeter: 5000,
      eigentuemerId: eigentuemer,
    }),
  )
  const bankkonto = anwendung.bankkontoAnlegen(beispielBankkonto)
  const kostenart = anwendung.kostenartAnlegen({ bezeichnung: 'Gutschrift' })
  anwendung.wirtschaftsperiodeAnlegen(2026)
  anwendung.buchungErfassen({
    jahr: 2026,
    betragCent: 80000,
    bankkontoId: bankkonto,
    kostenartId: kostenart,
  })

  anwendung.umlageschluesselFestlegen(2026, kostenart, {
    typ: 'festeEurobetraege',
    festeEurobetraege: einheiten.map((einheitId) => ({ einheitId, betragCent: -40000 })),
  })
  assert.equal(anwendung.verteilung(2026).vollstaendigkeit.vollstaendig, false)
  assert.ok(
    anwendung.verteilung(2026).vollstaendigkeit.gruende.some(
      (grund) => grund.code === 'vorzeichen-falsch',
    ),
  )

  anwendung.umlageschluesselFestlegen(2026, kostenart, {
    typ: 'festeEurobetraege',
    festeEurobetraege: einheiten.map((einheitId) => ({ einheitId, betragCent: 40000 })),
  })
  assert.equal(anwendung.verteilung(2026).vollstaendigkeit.vollstaendig, true)
  assert.equal(anwendung.wirtschaftsperiodeAbschliessen(2026), 1)
})

test('feste Eurobeträge bleiben nach einem Neustart centgenau lesbar', () => {
  const datei = frischeDatenbankdatei()
  const anwendung = gemeinschaftAnwendung(datei)
  const eigentuemer = anwendung.eigentuemerAnlegen(beispielEigentuemer)
  const einheiten = [1, 2].map((nummer) =>
    anwendung.einheitAnlegen({
      bezeichnung: `Wohnung ${nummer}`,
      miteigentumsanteil: 500,
      wohnflaecheQuadratdezimeter: 5000,
      eigentuemerId: eigentuemer,
    }),
  )
  const bankkonto = anwendung.bankkontoAnlegen(beispielBankkonto)
  const kostenart = anwendung.kostenartAnlegen({ bezeichnung: 'Versicherung' })
  anwendung.wirtschaftsperiodeAnlegen(2026)
  anwendung.buchungErfassen({
    jahr: 2026,
    betragCent: -12345,
    bankkontoId: bankkonto,
    kostenartId: kostenart,
  })
  anwendung.umlageschluesselFestlegen(2026, kostenart, {
    typ: 'festeEurobetraege',
    festeEurobetraege: [
      { einheitId: einheiten[0]!, betragCent: -1234 },
      { einheitId: einheiten[1]!, betragCent: -11111 },
    ],
  })
  anwendung.schliessen()

  const neustart = gemeinschaftAnwendung(datei)
  try {
    assert.deepEqual(
      posten(neustart, 2026, kostenart).anteile.map((anteil) => anteil.betragCent),
      [-1234, -11111],
    )
    assert.equal(neustart.verteilung(2026).vollstaendigkeit.vollstaendig, true)
  } finally {
    neustart.schliessen()
  }
})

test('Verbrauch verteilt frei benannte Kostenarten mit Dezimalmengen', () => {
  const anwendung = frischeAnwendung()
  const eigentuemer = anwendung.eigentuemerAnlegen(beispielEigentuemer)
  const einheiten = [1, 2, 3].map((nummer) =>
    anwendung.einheitAnlegen({
      bezeichnung: `Einheit ${nummer}`,
      miteigentumsanteil: 100,
      wohnflaecheQuadratdezimeter: 5000,
      eigentuemerId: eigentuemer,
    }),
  )
  const bankkonto = anwendung.bankkontoAnlegen(beispielBankkonto)
  const wasser = anwendung.kostenartAnlegen({ bezeichnung: 'Gartenwasser' })
  const strom = anwendung.kostenartAnlegen({ bezeichnung: 'Allgemeinstrom' })
  const gutschrift = anwendung.kostenartAnlegen({ bezeichnung: 'Stromgutschrift' })
  anwendung.wirtschaftsperiodeAnlegen(2026)
  anwendung.buchungErfassen({ jahr: 2026, betragCent: -800000, bankkontoId: bankkonto, kostenartId: wasser })
  anwendung.buchungErfassen({ jahr: 2026, betragCent: -1001, bankkontoId: bankkonto, kostenartId: strom })
  anwendung.buchungErfassen({ jahr: 2026, betragCent: 1, bankkontoId: bankkonto, kostenartId: gutschrift })

  anwendung.umlageschluesselFestlegen(2026, wasser, {
    typ: 'verbrauch',
    verbrauch: {
      masseinheit: 'm³',
      dezimalstellen: 0,
      mengen: einheiten.map((einheitId, stelle) => ({
        einheitId,
        menge: ['50', '75', '75'][stelle] ?? null,
      })),
    },
  })
  anwendung.umlageschluesselFestlegen(2026, strom, {
    typ: 'verbrauch',
    verbrauch: {
      masseinheit: 'kWh',
      dezimalstellen: 1,
      mengen: einheiten.map((einheitId, stelle) => ({
        einheitId,
        menge: ['1,0', '2,0', '2,0'][stelle] ?? null,
      })),
    },
  })
  anwendung.umlageschluesselFestlegen(2026, gutschrift, {
    typ: 'verbrauch',
    verbrauch: {
      masseinheit: 'kWh',
      dezimalstellen: 0,
      mengen: einheiten.map((einheitId) => ({ einheitId, menge: '1' })),
    },
  })

  const verteilung = anwendung.verteilung(2026)
  const wasserposten = verteilung.posten.find((posten) => posten.kostenart?.id === wasser)
  const stromposten = verteilung.posten.find((posten) => posten.kostenart?.id === strom)

  assert.deepEqual(wasserposten?.anteile.map((anteil) => anteil.betragCent), [-200000, -300000, -300000])
  assert.deepEqual(wasserposten?.anteile.map((anteil) => anteil.verbrauch?.menge), ['50', '75', '75'])
  assert.deepEqual(wasserposten?.verbrauch, {
    masseinheit: 'm³',
    dezimalstellen: 0,
    gesamtmenge: '200',
  })
  assert.deepEqual(stromposten?.anteile.map((anteil) => anteil.betragCent), [-200, -401, -400])
  assert.deepEqual(stromposten?.verbrauch, {
    masseinheit: 'kWh',
    dezimalstellen: 1,
    gesamtmenge: '5,0',
  })
  assert.deepEqual(
    verteilung.posten.find((posten) => posten.kostenart?.id === gutschrift)?.anteile.map((anteil) => anteil.betragCent),
    [1, 0, 0],
  )
  assert.equal(verteilung.vollstaendigkeit.vollstaendig, true)

  anwendung.wirtschaftsplanFestlegen(2026, [
    { kostenartId: wasser, betragCent: 800000 },
    { kostenartId: strom, betragCent: 1001 },
  ])
  const plan = anwendung.wirtschaftsplan(2026)
  assert.deepEqual(
    plan.posten.find((posten) => posten.kostenart?.id === wasser)?.anteile.map((anteil) => anteil.betragCent),
    [200000, 300000, 300000],
  )
  assert.deepEqual(
    plan.posten.find((posten) => posten.kostenart?.id === strom)?.anteile.map((anteil) => anteil.betragCent),
    [200, 401, 400],
  )
})

test('fehlende und ausdrückliche Nullmengen bleiben unterscheidbar', () => {
  const anwendung = frischeAnwendung()
  const eigentuemer = anwendung.eigentuemerAnlegen(beispielEigentuemer)
  const einheiten = [1, 2, 3].map((nummer) =>
    anwendung.einheitAnlegen({
      bezeichnung: `Einheit ${nummer}`,
      miteigentumsanteil: 100,
      wohnflaecheQuadratdezimeter: 5000,
      eigentuemerId: eigentuemer,
    }),
  )
  const bankkonto = anwendung.bankkontoAnlegen(beispielBankkonto)
  const gartenwasser = anwendung.kostenartAnlegen({ bezeichnung: 'Gartenwasser' })
  const strom = anwendung.kostenartAnlegen({ bezeichnung: 'Allgemeinstrom' })
  anwendung.wirtschaftsperiodeAnlegen(2026)
  anwendung.buchungErfassen({ jahr: 2026, betragCent: -100000, bankkontoId: bankkonto, kostenartId: gartenwasser })
  anwendung.umlageschluesselFestlegen(2026, gartenwasser, {
    typ: 'verbrauch',
    verbrauch: {
      masseinheit: 'm³',
      dezimalstellen: 2,
      mengen: [
        { einheitId: einheiten[0]!, menge: '0,00' },
        { einheitId: einheiten[1]!, menge: null },
      ],
    },
  })
  anwendung.umlageschluesselFestlegen(2026, strom, { typ: 'verbrauch' })

  const wasserposten = posten(anwendung, 2026, gartenwasser)
  assert.deepEqual(wasserposten.anteile.map((anteil) => anteil.verbrauch?.menge), [
    '0,00',
    null,
    null,
  ])
  assert.equal(wasserposten.verteilbar, false)
  assert.equal(wasserposten.offenCent, -100000)
  assert.ok(
    anwendung.verteilung(2026).vollstaendigkeit.gruende.some(
      (grund) => grund.code === 'verbrauchsmengen-fehlen',
    ),
  )
  assert.equal(posten(anwendung, 2026, strom).verteilbar, true)
  assert.ok(
    !anwendung.verteilung(2026).vollstaendigkeit.gruende.some(
      (grund) => grund.bezeichnung === 'Allgemeinstrom',
    ),
    'eine Kostenart ohne Kosten verlangt keine Verbrauchsangabe',
  )

  anwendung.umlageschluesselFestlegen(2026, gartenwasser, {
    typ: 'verbrauch',
    verbrauch: {
      masseinheit: 'm³',
      dezimalstellen: 2,
      mengen: einheiten.map((einheitId) => ({ einheitId, menge: '0,00' })),
    },
  })
  assert.ok(
    anwendung.verteilung(2026).vollstaendigkeit.gruende.some(
      (grund) => grund.code === 'keine-verbrauchsgrundlage',
    ),
  )
  assert.throws(
    () => anwendung.wirtschaftsperiodeAbschliessen(2026),
    (fehler: unknown) => fehler instanceof Eingabefehler,
  )
})

test('große Dezimalmengen bleiben bis zur sicheren Integergrenze exakt', () => {
  const anwendung = frischeAnwendung()
  const eigentuemer = anwendung.eigentuemerAnlegen(beispielEigentuemer)
  const einheiten = [1, 2].map((nummer) =>
    anwendung.einheitAnlegen({
      bezeichnung: `Einheit ${nummer}`,
      miteigentumsanteil: 500,
      wohnflaecheQuadratdezimeter: 5000,
      eigentuemerId: eigentuemer,
    }),
  )
  const bankkonto = anwendung.bankkontoAnlegen(beispielBankkonto)
  const kostenart = anwendung.kostenartAnlegen({ bezeichnung: 'Fernwärme' })
  anwendung.wirtschaftsperiodeAnlegen(2026)
  anwendung.buchungErfassen({
    jahr: 2026,
    betragCent: -123457,
    bankkontoId: bankkonto,
    kostenartId: kostenart,
  })
  anwendung.umlageschluesselFestlegen(2026, kostenart, {
    typ: 'verbrauch',
    verbrauch: {
      masseinheit: 'MWh',
      dezimalstellen: 6,
      mengen: [
        { einheitId: einheiten[0]!, menge: '9007199254.740991' },
        { einheitId: einheiten[1]!, menge: '0' },
      ],
    },
  })

  const gueltig = posten(anwendung, 2026, kostenart)
  assert.deepEqual(gueltig.anteile.map((anteil) => anteil.betragCent), [-123457, 0])
  assert.equal(gueltig.verbrauch?.gesamtmenge, '9007199254,740991')

  assert.throws(
    () =>
      anwendung.umlageschluesselFestlegen(2026, kostenart, {
        typ: 'verbrauch',
        verbrauch: {
          masseinheit: 'MWh',
          dezimalstellen: 6,
          mengen: [
            { einheitId: einheiten[0]!, menge: '9007199254.740990' },
            { einheitId: einheiten[1]!, menge: '0.000002' },
          ],
        },
      }),
    (fehler: unknown) => fehler instanceof Eingabefehler,
  )
  assert.deepEqual(
    posten(anwendung, 2026, kostenart).anteile.map((anteil) => anteil.verbrauch?.menge),
    ['9007199254,740991', '0,000000'],
  )
})

test('ungültige Verbrauchsmengen, Genauigkeiten und Einheiten werden abgewiesen', () => {
  const anwendung = frischeAnwendung()
  const eigentuemer = anwendung.eigentuemerAnlegen(beispielEigentuemer)
  const einheiten = [1, 2].map((nummer) =>
    anwendung.einheitAnlegen({
      bezeichnung: `Einheit ${nummer}`,
      miteigentumsanteil: 500,
      wohnflaecheQuadratdezimeter: 5000,
      eigentuemerId: eigentuemer,
    }),
  )
  const kostenart = anwendung.kostenartAnlegen({ bezeichnung: 'Trinkwasser' })
  anwendung.wirtschaftsperiodeAnlegen(2026)
  const gueltig = {
    typ: 'verbrauch' as const,
    verbrauch: {
      masseinheit: 'm³',
      dezimalstellen: 2,
      mengen: einheiten.map((einheitId, stelle) => ({
        einheitId,
        menge: stelle === 0 ? '1,25' : '2,50',
      })),
    },
  }
  anwendung.umlageschluesselFestlegen(2026, kostenart, gueltig)

  const ungueltig: readonly unknown[] = [
    {
      ...gueltig,
      verbrauch: { ...gueltig.verbrauch, mengen: [{ einheitId: einheiten[0], menge: '-1' }] },
    },
    {
      ...gueltig,
      verbrauch: { ...gueltig.verbrauch, mengen: [{ einheitId: einheiten[0], menge: '1,251' }] },
    },
    {
      ...gueltig,
      verbrauch: {
        ...gueltig.verbrauch,
        mengen: [
          { einheitId: einheiten[0], menge: '1,25', masseinheit: 'Liter' },
          { einheitId: einheiten[1], menge: '2,50', masseinheit: 'm³' },
        ],
      },
    },
    {
      ...gueltig,
      verbrauch: {
        ...gueltig.verbrauch,
        mengen: [
          { einheitId: einheiten[0], menge: '1,25' },
          { einheitId: einheiten[0], menge: '2,50' },
        ],
      },
    },
    {
      ...gueltig,
      verbrauch: { ...gueltig.verbrauch, mengen: [{ einheitId: 999, menge: '1,25' }] },
    },
  ]
  for (const eingabe of ungueltig) {
    assert.throws(
      () => anwendung.umlageschluesselFestlegen(2026, kostenart, eingabe as never),
      (fehler: unknown) => fehler instanceof Eingabefehler,
    )
    assert.deepEqual(
      posten(anwendung, 2026, kostenart).anteile.map((anteil) => anteil.verbrauch?.menge),
      ['1,25', '2,50'],
      'eine abgewiesene Eingabe verändert die zuletzt gespeicherten Werte nicht',
    )
  }
})

test('Verbrauch, Einheit und Kosten bleiben in einer abgeschlossenen Fassung eingefroren', () => {
  const datei = frischeDatenbankdatei()
  const anwendung = gemeinschaftAnwendung(datei)
  const eigentuemer = anwendung.eigentuemerAnlegen(beispielEigentuemer)
  const einheiten = [1, 2, 3].map((nummer) =>
    anwendung.einheitAnlegen({
      bezeichnung: `Einheit ${nummer}`,
      miteigentumsanteil: 100,
      wohnflaecheQuadratdezimeter: 5000,
      eigentuemerId: eigentuemer,
    }),
  )
  const bankkonto = anwendung.bankkontoAnlegen(beispielBankkonto)
  const wasser = anwendung.kostenartAnlegen({ bezeichnung: 'Gartenwasser' })
  anwendung.wirtschaftsperiodeAnlegen(2026)
  const buchungId = anwendung.buchungErfassen({
    jahr: 2026,
    betragCent: -800000,
    bankkontoId: bankkonto,
    kostenartId: wasser,
  })
  const ersteMengen = ['50', '75', '75']
  anwendung.umlageschluesselFestlegen(2026, wasser, {
    typ: 'verbrauch',
    verbrauch: {
      masseinheit: 'm³',
      dezimalstellen: 0,
      mengen: einheiten.map((einheitId, stelle) => ({ einheitId, menge: ersteMengen[stelle] ?? null })),
    },
  })
  assert.equal(anwendung.wirtschaftsperiodeAbschliessen(2026), 1)
  anwendung.schliessen()

  const neustart = gemeinschaftAnwendung(datei)
  try {
    const wiederGelesen = posten(neustart, 2026, wasser)
    assert.deepEqual(wiederGelesen.anteile.map((anteil) => anteil.verbrauch?.menge), ersteMengen)
    assert.deepEqual(wiederGelesen.verbrauch, {
      masseinheit: 'm³',
      dezimalstellen: 0,
      gesamtmenge: '200',
    })

    neustart.wirtschaftsperiodeOeffnen(2026, 'Der Wasserbetrag wurde berichtigt.')
    neustart.buchungAendern(buchungId, {
      jahr: 2026,
      betragCent: -400000,
      bankkontoId: bankkonto,
      kostenartId: wasser,
    })
    neustart.umlageschluesselFestlegen(2026, wasser, {
      typ: 'verbrauch',
      verbrauch: {
        masseinheit: 'Liter',
        dezimalstellen: 1,
        mengen: [250, 750, 1000].map((menge, stelle) => ({
          einheitId: einheiten[stelle] ?? 0,
          menge: String(menge),
        })),
      },
    })

    const alt = neustart.jahresabrechnung(2026, 1)
    assert.equal(alt.gesamtaufstellung.find((posten) => posten.kostenart?.id === wasser)?.betragCent, -800000)
    assert.deepEqual(
      alt.einzelabrechnungen.map((eintrag) => eintrag.anteile.find((anteil) => anteil.kostenart?.id === wasser)?.verbrauch?.menge),
      ersteMengen,
    )
    assert.equal(neustart.wirtschaftsperiodeAbschliessen(2026), 2)
    const aktuell = posten(neustart, 2026, wasser)
    assert.deepEqual(aktuell.anteile.map((anteil) => anteil.betragCent), [-50000, -150000, -200000])
    assert.equal(aktuell.verbrauch?.masseinheit, 'Liter')
    assert.equal(aktuell.verbrauch?.gesamtmenge, '2000,0')
  } finally {
    neustart.schliessen()
  }
})

test('ungültige feste Eurobeträge bleiben Eingabefehler und ersetzen keine gespeicherten Werte', () => {
  const anwendung = frischeAnwendung()
  const eigentuemer = anwendung.eigentuemerAnlegen(beispielEigentuemer)
  const einheiten = [1, 2].map((nummer) =>
    anwendung.einheitAnlegen({
      bezeichnung: `Wohnung ${nummer}`,
      miteigentumsanteil: 500,
      wohnflaecheQuadratdezimeter: 5000,
      eigentuemerId: eigentuemer,
    }),
  )
  const kostenart = anwendung.kostenartAnlegen({ bezeichnung: 'Versicherung' })
  anwendung.wirtschaftsperiodeAnlegen(2026)
  const eingabe = {
    typ: 'festeEurobetraege' as const,
    festeEurobetraege: einheiten.map((einheitId) => ({ einheitId, betragCent: -10000 })),
  }
  anwendung.umlageschluesselFestlegen(2026, kostenart, eingabe)

  for (const festeEurobetraege of [
    [{ einheitId: einheiten[0]!, betragCent: '100,00' as never }],
    [{ einheitId: 999, betragCent: -20000 }],
    [
      { einheitId: einheiten[0]!, betragCent: -10000 },
      { einheitId: einheiten[0]!, betragCent: -10000 },
    ],
  ]) {
    assert.throws(
      () =>
        anwendung.umlageschluesselFestlegen(2026, kostenart, {
          typ: 'festeEurobetraege',
          festeEurobetraege,
        }),
      (fehler: unknown) => fehler instanceof Eingabefehler,
    )
    assert.deepEqual(
      posten(anwendung, 2026, kostenart).anteile.map((anteil) => anteil.betragCent),
      [-10000, -10000],
    )
  }
})

test('dieselbe Periode lässt sich nicht zweimal anlegen', () => {
  const anwendung = frischeAnwendung()
  anwendung.wirtschaftsperiodeAnlegen(2026)

  assert.throws(
    () => anwendung.wirtschaftsperiodeAnlegen(2026),
    (fehler: unknown) => fehler instanceof Eingabefehler,
  )
  assert.deepEqual(anwendung.verteilung().jahre, [2026])
})

test('was kein Kalenderjahr ist, wird als Periode abgewiesen', () => {
  const anwendung = frischeAnwendung()

  for (const jahr of [2026.5, 26, 12345, '2026' as never]) {
    assert.throws(
      () => anwendung.wirtschaftsperiodeAnlegen(jahr),
      (fehler: unknown) => fehler instanceof Eingabefehler,
      `angenommen, obwohl kein Kalenderjahr: ${String(jahr)}`,
    )
  }
})

test('eine unbekannte Periode ist kein leeres Ergebnis, sondern ein Fehler', () => {
  const anwendung = frischeAnwendung()
  anwendung.wirtschaftsperiodeAnlegen(2026)

  assert.throws(
    () => anwendung.verteilung(2025),
    (fehler: unknown) => fehler instanceof Eingabefehler,
  )
})

test('Miteigentumsanteil bleibt eine ausdrücklich wählbare Verteilung', () => {
  const anwendung = frischeAnwendung()
  const { hausreinigung, wasser } = aufbau(anwendung)

  anwendung.umlageschluesselFestlegen(2026, hausreinigung, { typ: 'miteigentumsanteil' })
  anwendung.umlageschluesselFestlegen(2026, wasser, { typ: 'miteigentumsanteil' })

  const versicherung = anwendung.kostenartAnlegen({ bezeichnung: 'Sach- und Haftpflichtversicherung' })
  assert.equal(posten(anwendung, 2026, versicherung).schluessel, null)
  assert.equal(posten(anwendung, 2026, hausreinigung).schluessel, 'miteigentumsanteil')
  assert.equal(posten(anwendung, 2026, wasser).schluessel, 'miteigentumsanteil')
})

test('jeder Schlüsseltyp verteilt nach seinem eigenen Maß', () => {
  const anwendung = frischeAnwendung()
  const { einheiten, bankkonto, hausreinigung } = aufbau(anwendung)

  anwendung.buchungErfassen({
    jahr: 2026,
    datum: '2026-06-01',
    betragCent: -800000,
    bankkontoId: bankkonto,
    kostenartId: hausreinigung,
    text: 'Treppenhausreinigung',
  })
  anwendung.personenzahlenFestlegen(
    2026,
    einheiten.map((einheitId, nummer) => ({ einheitId, anzahl: nummer < 4 ? 1 : 3 })),
  )

  // Miteigentumsanteile 118/132/125/131/120/128/122/124 von 1000,
  // Wohnflächen 6840/7650/7245/7590/6955/7420/7070/7180 von 57950 Quadratdezimetern.
  const erwartet: Record<Exclude<Schluesseltyp, 'festeEurobetraege' | 'verbrauch'>, readonly number[]> = {
    miteigentumsanteil: [-94400, -105600, -100000, -104800, -96000, -102400, -97600, -99200],
    wohnflaeche: [-94426, -105608, -100017, -104780, -96014, -102433, -97602, -99120],
    einheitenzahl: [-100000, -100000, -100000, -100000, -100000, -100000, -100000, -100000],
    personenzahl: [-50000, -50000, -50000, -50000, -150000, -150000, -150000, -150000],
    festeAnteile: [-800000, 0, 0, 0, 0, 0, 0, 0],
  }

  for (const [typ, betraege] of Object.entries(erwartet) as [Schluesseltyp, readonly number[]][]) {
    anwendung.umlageschluesselFestlegen(2026, hausreinigung, {
      typ,
      // Nur der Sonderfall braucht eigene Gewichte: alles auf die erste Einheit.
      festeAnteile: einheiten.map((einheitId, nummer) => ({
        einheitId,
        gewicht: nummer === 0 ? 1 : 0,
      })),
    })

    assert.deepEqual(anteile(anwendung, 2026, hausreinigung), betraege, `Schlüssel ${typ}`)
    assert.equal(
      anteile(anwendung, 2026, hausreinigung).reduce((bisher, betrag) => bisher + betrag, 0),
      -800000,
      `Schlüssel ${typ}: die Summe geht nicht auf`,
    )
  }
})

test('die Summe der Anteile entspricht exakt dem verteilten Betrag', () => {
  const krummeFaelle: ReadonlyArray<readonly [number, readonly number[]]> = [
    [-100, [1, 1, 1]],
    [-123457, [118, 132, 125, 131, 120, 128, 122, 124]],
    [1, [1, 1, 1, 1, 1, 1, 1, 1]],
    [-1, [5, 3]],
    [-999999, [7, 11, 13]],
    [-1000000, [1, 0, 0, 0, 0, 0, 0, 999999]],
    [7, [3, 3, 3, 3, 3, 3, 3]],
    // Ein vertipptes Gewicht mit fünfzehn Stellen. Betrag mal Gewicht liegt
    // jenseits dessen, was eine Gleitkommazahl genau trifft — die Summe muss
    // trotzdem auf den Cent aufgehen, sonst wäre der Tippfehler nicht nur
    // falsch, sondern unbemerkt falsch.
    [-100000000, [1, 900719925474099]],
  ]

  for (const [betragCent, gewichte] of krummeFaelle) {
    const verteilt = verteile(betragCent, gewichte)
    assert.equal(
      verteilt.reduce((bisher, betrag) => bisher + betrag, 0),
      betragCent,
      `geht nicht auf: ${betragCent} auf ${gewichte.join('/')} ergab ${verteilt.join('/')}`,
    )
  }
})

test('die Summe geht auch dann auf, wenn mehrere Buchungen den Betrag ergeben', () => {
  const anwendung = frischeAnwendung()
  const { bankkonto, hausreinigung } = aufbau(anwendung)

  // Eine Rechnung, eine Gutschrift, eine Nachzahlung — verteilt wird, was unter
  // dem Strich übrig bleibt, und das ist keine glatte Zahl.
  for (const betragCent of [-123457, 4711, -98765]) {
    anwendung.buchungErfassen({
      jahr: 2026,
      datum: '2026-06-01',
      betragCent,
      bankkontoId: bankkonto,
      kostenartId: hausreinigung,
      text: 'Rechnung',
    })
  }

  const eintrag = posten(anwendung, 2026, hausreinigung)
  assert.equal(eintrag.betragCent, -217511)
  assert.equal(
    eintrag.anteile.reduce((bisher, anteil) => bisher + anteil.betragCent, 0),
    -217511,
  )
})

test('Rundungsreste gehen an den größten Rest', () => {
  // 100 auf 1/2/3: die Grundanteile 16/33/50 lassen einen Cent übrig, und der
  // größte Rest liegt bei der ersten Einheit (4/6 gegen 2/6 gegen 0/6).
  assert.deepEqual(verteile(100, [1, 2, 3]), [17, 33, 50])

  // Dasselbe mit umgekehrten Vorzeichen: eine Ausgabe wird nicht anders
  // gerundet als eine Einnahme.
  assert.deepEqual(verteile(-100, [1, 2, 3]), [-17, -33, -50])
})

test('bei Gleichstand der Reste entscheidet die Reihenfolge der Einheiten', () => {
  // Drei gleiche Reste, ein Cent zu vergeben: er geht an die erste Einheit —
  // und tut das bei jedem Aufruf wieder.
  assert.deepEqual(verteile(100, [1, 1, 1]), [34, 33, 33])
  assert.deepEqual(verteile(100, [1, 1, 1]), [34, 33, 33])

  // Zwei Cent, vier gleiche Reste: die ersten beiden Einheiten.
  assert.deepEqual(verteile(50, [1, 1, 1, 1]), [13, 13, 12, 12])
})

test('ohne Gewicht keine Verteilung — der Betrag bleibt ausgewiesen stehen', () => {
  const anwendung = frischeAnwendung()
  const { bankkonto, hausreinigung } = aufbau(anwendung)

  anwendung.buchungErfassen({
    jahr: 2026,
    datum: '2026-06-01',
    betragCent: -800000,
    bankkontoId: bankkonto,
    kostenartId: hausreinigung,
    text: 'Treppenhausreinigung',
  })
  // Die Personenzahlen sind noch nicht erfasst: es gibt nichts, wonach verteilt
  // werden könnte.
  anwendung.umlageschluesselFestlegen(2026, hausreinigung, { typ: 'personenzahl' })

  const eintrag = posten(anwendung, 2026, hausreinigung)
  assert.equal(eintrag.verteilbar, false)
  assert.equal(eintrag.betragCent, -800000)
  assert.deepEqual(
    eintrag.anteile.map((anteil) => anteil.betragCent),
    [0, 0, 0, 0, 0, 0, 0, 0],
  )
})

test('die Verteilung weist je Kostenart und Einheit Gewicht und Betrag aus', () => {
  const anwendung = frischeAnwendung()
  const { einheiten, bankkonto, hausreinigung, wasser } = aufbau(anwendung)

  anwendung.buchungErfassen({
    jahr: 2026,
    datum: '2026-02-01',
    betragCent: -800000,
    bankkontoId: bankkonto,
    kostenartId: hausreinigung,
    text: 'Treppenhausreinigung',
  })
  anwendung.buchungErfassen({
    jahr: 2026,
    datum: '2026-03-01',
    betragCent: -160000,
    bankkontoId: bankkonto,
    kostenartId: wasser,
    text: 'Abschlag Wasserwerk',
  })

  const verteilung = anwendung.verteilung(2026)

  assert.deepEqual(
    verteilung.einheiten.map((einheit) => einheit.id),
    einheiten,
  )
  assert.deepEqual(
    verteilung.posten.map((eintrag) => [eintrag.bezeichnung, eintrag.betragCent]),
    [
      ['Hausreinigung', -800000],
      ['Wasserversorgung', -160000],
    ],
  )
  assert.equal(verteilung.summeCent, -960000)

  const [erster] = posten(anwendung, 2026, hausreinigung).anteile
  assert.equal(erster?.einheitId, einheiten[0])
  assert.equal(erster?.gewicht, 118)
  assert.equal(erster?.betragCent, -94400)
})

test('Buchungen ohne Umlage-Merkmal gehen nicht in die Verteilung ein', () => {
  const anwendung = frischeAnwendung()
  const { bankkonto, hausreinigung } = aufbau(anwendung)
  const ruecklage = anwendung.bankkontoAnlegen({
    bezeichnung: 'Tagesgeld Erhaltungsrücklage',
    zweck: 'erhaltungsruecklage',
    anfangsbestandCent: 0,
    anfangsjahr: 2026,
  })

  anwendung.buchungErfassen({
    jahr: 2026,
    datum: '2026-06-01',
    betragCent: -800000,
    bankkontoId: bankkonto,
    kostenartId: hausreinigung,
    text: 'Treppenhausreinigung',
  })
  // Aus der Rücklage bezahlt und damit bereits aufgebracht — verteilte man sie
  // noch einmal, zahlten die Eigentümer sie zweimal.
  anwendung.buchungErfassen({
    jahr: 2026,
    datum: '2026-07-01',
    betragCent: -4500000,
    bankkontoId: ruecklage,
    kostenartId: hausreinigung,
    text: 'Dachsanierung',
  })

  assert.equal(posten(anwendung, 2026, hausreinigung).betragCent, -800000)
})

test('die Verteilung verwendet das Zuordnungsjahr statt des Zahlungstags', () => {
  const anwendung = frischeAnwendung()
  const { bankkonto, hausreinigung } = aufbau(anwendung)
  anwendung.wirtschaftsperiodeAnlegen(2025)
  anwendung.wirtschaftsperiodeAnlegen(2027)

  for (const { datum, jahr } of [
    { datum: '2026-02-14', jahr: 2025 },
    { datum: '2026-01-01', jahr: 2026 },
    { datum: '2026-12-31', jahr: 2027 },
    { datum: '2027-01-01', jahr: 2027 },
  ]) {
    anwendung.buchungErfassen({
      jahr,
      datum,
      betragCent: -800,
      bankkontoId: bankkonto,
      kostenartId: hausreinigung,
      text: 'Rechnung',
    })
  }

  assert.equal(posten(anwendung, 2025, hausreinigung).betragCent, -800)
  assert.equal(posten(anwendung, 2026, hausreinigung).betragCent, -800)
  assert.equal(posten(anwendung, 2027, hausreinigung).betragCent, -1600)
})

test('ein Schlüsselwechsel wirkt nur in seiner eigenen Periode', () => {
  const anwendung = frischeAnwendung()
  const { bankkonto, hausreinigung } = aufbau(anwendung)
  anwendung.wirtschaftsperiodeAnlegen(2027)

  for (const jahr of [2026, 2027]) {
    anwendung.buchungErfassen({
      jahr,
      datum: `${jahr}-06-01`,
      betragCent: -800000,
      bankkontoId: bankkonto,
      kostenartId: hausreinigung,
      text: 'Treppenhausreinigung',
    })
  }

  // Ab 2027 wird nach Einheitenzahl geteilt. 2026 ist damit nicht rückwirkend
  // eine andere Abrechnung geworden.
  anwendung.umlageschluesselFestlegen(2027, hausreinigung, { typ: 'einheitenzahl' })

  assert.equal(posten(anwendung, 2026, hausreinigung).schluessel, 'miteigentumsanteil')
  assert.deepEqual(anteile(anwendung, 2026, hausreinigung)[0], -94400)
  assert.equal(posten(anwendung, 2027, hausreinigung).schluessel, 'einheitenzahl')
  assert.deepEqual(anteile(anwendung, 2027, hausreinigung)[0], -100000)
})

test('feste Anteile bleiben je Kostenart und Periode für sich', () => {
  const anwendung = frischeAnwendung()
  const { einheiten, bankkonto, hausreinigung, wasser } = aufbau(anwendung)

  for (const kostenartId of [hausreinigung, wasser]) {
    anwendung.buchungErfassen({
      jahr: 2026,
      datum: '2026-06-01',
      betragCent: -80000,
      bankkontoId: bankkonto,
      kostenartId,
      text: 'Rechnung',
    })
  }

  anwendung.umlageschluesselFestlegen(2026, hausreinigung, {
    typ: 'festeAnteile',
    festeAnteile: [{ einheitId: einheiten[0] ?? 0, gewicht: 1 }],
  })
  anwendung.umlageschluesselFestlegen(2026, wasser, {
    typ: 'festeAnteile',
    festeAnteile: [{ einheitId: einheiten[1] ?? 0, gewicht: 1 }],
  })

  assert.deepEqual(anteile(anwendung, 2026, hausreinigung), [-80000, 0, 0, 0, 0, 0, 0, 0])
  assert.deepEqual(anteile(anwendung, 2026, wasser), [0, -80000, 0, 0, 0, 0, 0, 0])
})

test('feste Anteile werden ersetzt und nicht ergänzt', () => {
  const anwendung = frischeAnwendung()
  const { einheiten, bankkonto, hausreinigung } = aufbau(anwendung)
  anwendung.buchungErfassen({
    jahr: 2026,
    datum: '2026-06-01',
    betragCent: -80000,
    bankkontoId: bankkonto,
    kostenartId: hausreinigung,
    text: 'Rechnung',
  })

  anwendung.umlageschluesselFestlegen(2026, hausreinigung, {
    typ: 'festeAnteile',
    festeAnteile: [{ einheitId: einheiten[0] ?? 0, gewicht: 1 }],
  })
  anwendung.umlageschluesselFestlegen(2026, hausreinigung, {
    typ: 'festeAnteile',
    festeAnteile: [{ einheitId: einheiten[1] ?? 0, gewicht: 1 }],
  })

  assert.deepEqual(anteile(anwendung, 2026, hausreinigung), [0, -80000, 0, 0, 0, 0, 0, 0])
})

test('Personenzahlen sind je Periode erfassbar und werden ersetzt', () => {
  const anwendung = frischeAnwendung()
  const { einheiten } = aufbau(anwendung)

  anwendung.personenzahlenFestlegen(
    2026,
    einheiten.map((einheitId) => ({ einheitId, anzahl: 2 })),
  )
  anwendung.personenzahlenFestlegen(2026, [{ einheitId: einheiten[0] ?? 0, anzahl: 4 }])

  assert.deepEqual(anwendung.verteilung(2026).personenzahlen, [
    { einheitId: einheiten[0] ?? 0, anzahl: 4 },
  ])
})

test('Personenzahlen gelten ab ihrem Stichtag und ergeben Personentage', () => {
  const anwendung = frischeAnwendung()
  const { einheiten, bankkonto, hausreinigung } = aufbau(anwendung)

  anwendung.buchungErfassen({
    jahr: 2026,
    datum: '2026-06-01',
    betragCent: -346900,
    bankkontoId: bankkonto,
    kostenartId: hausreinigung,
    text: 'Treppenhausreinigung',
  })
  anwendung.umlageschluesselFestlegen(2026, hausreinigung, { typ: 'personenzahl' })

  for (const einheitId of einheiten) {
    anwendung.personenzahlAenderungFestlegen({ einheitId, gueltigAb: '2026-01-01', anzahl: 1 })
  }
  const ersteEinheit = einheiten[0] ?? 0
  anwendung.personenzahlAenderungFestlegen({
    einheitId: ersteEinheit,
    gueltigAb: '2026-01-01',
    anzahl: 2,
  })
  anwendung.personenzahlAenderungFestlegen({
    einheitId: ersteEinheit,
    gueltigAb: '2026-07-01',
    anzahl: 2,
  })
  // Gleicher Stichtag berichtigt den Wert, statt eine zweite Zeitspanne anzulegen.
  anwendung.personenzahlAenderungFestlegen({
    einheitId: ersteEinheit,
    gueltigAb: '2026-07-01',
    anzahl: 3,
  })

  const uebersicht = anwendung.verteilung(2026)
  const personentage = uebersicht.personenzeiten.find((eintrag) => eintrag.einheitId === ersteEinheit)

  assert.equal(personentage?.personentage, 914)
  assert.deepEqual(
    personentage?.zeitraeume.map(({ anzahl, tage, personentage: summe }) => ({ anzahl, tage, summe })),
    [
      { anzahl: 2, tage: 181, summe: 362 },
      { anzahl: 3, tage: 184, summe: 552 },
    ],
  )
  assert.equal(uebersicht.posten.find((posten) => posten.kostenart?.id === hausreinigung)?.anteile[0]?.betragCent, -91400)
  assert.equal(uebersicht.vollstaendigkeit.vollstaendig, true)
})

test('Fassungen halten Personentage und ihre Zeiträume unverändert fest', () => {
  const anwendung = frischeAnwendung()
  const { einheiten, hausreinigung, bankkonto } = aufbau(anwendung)
  anwendung.umlageschluesselFestlegen(2026, hausreinigung, { typ: 'personenzahl' })
  anwendung.buchungErfassen({
    jahr: 2026,
    datum: '2026-03-01',
    betragCent: -346900,
    bankkontoId: bankkonto,
    kostenartId: hausreinigung,
    text: 'Treppenhausreinigung',
  })
  for (const einheitId of einheiten) {
    anwendung.personenzahlAenderungFestlegen({ einheitId, gueltigAb: '2026-01-01', anzahl: 1 })
  }
  const ersteEinheit = einheiten[0] ?? 0
  anwendung.personenzahlAenderungFestlegen({ einheitId: ersteEinheit, gueltigAb: '2026-01-01', anzahl: 2 })
  anwendung.personenzahlAenderungFestlegen({ einheitId: ersteEinheit, gueltigAb: '2026-07-01', anzahl: 3 })

  anwendung.wirtschaftsperiodeAbschliessen(2026)
  const erste = anwendung.jahresabrechnung(2026, 1).gesamtaufstellung.find(
    (posten) => posten.kostenart?.id === hausreinigung,
  )?.nachweis
  const zeitraeume = erste?.personenzeiten?.find(
    (eintrag) => eintrag.einheitId === ersteEinheit,
  )?.zeitraeume

  assert.equal(erste?.gewichte.find((eintrag) => eintrag.einheitId === ersteEinheit)?.gewicht, 914)
  assert.deepEqual(
    zeitraeume?.map(({ anzahl, tage, personentage }) => ({ anzahl, tage, personentage })),
    [
      { anzahl: 2, tage: 181, personentage: 362 },
      { anzahl: 3, tage: 184, personentage: 552 },
    ],
  )

  assert.throws(
    () =>
      anwendung.personenzahlAenderungFestlegen({
        einheitId: ersteEinheit,
        gueltigAb: '2026-07-01',
        anzahl: 4,
      }),
    (fehler: unknown) => fehler instanceof Eingabefehler && fehler.message.includes('Fassung 1'),
  )
  anwendung.wirtschaftsperiodeOeffnen(2026, 'Personenzahl berichtigen')
  anwendung.personenzahlAenderungFestlegen({ einheitId: ersteEinheit, gueltigAb: '2026-07-01', anzahl: 4 })
  anwendung.wirtschaftsperiodeAbschliessen(2026)

  const alteFassung = anwendung.jahresabrechnung(2026, 1).gesamtaufstellung.find(
    (posten) => posten.kostenart?.id === hausreinigung,
  )?.nachweis?.gewichte.find((eintrag) => eintrag.einheitId === ersteEinheit)
  const neueFassung = anwendung.jahresabrechnung(2026, 2).gesamtaufstellung.find(
    (posten) => posten.kostenart?.id === hausreinigung,
  )?.nachweis?.gewichte.find((eintrag) => eintrag.einheitId === ersteEinheit)

  assert.equal(alteFassung?.gewicht, 914)
  assert.equal(neueFassung?.gewicht, 1098)
})

test('Personentage zählen Schaltjahre, tragen Werte über Jahresgrenzen und erhalten echte Null', () => {
  const anwendung = frischeAnwendung()
  const einheiten = legeAchtEinheitenAn(anwendung)
  anwendung.wirtschaftsperiodeAnlegen(2024)
  anwendung.wirtschaftsperiodeAnlegen(2025)

  for (const einheitId of einheiten) {
    anwendung.personenzahlAenderungFestlegen({ einheitId, gueltigAb: '2024-01-01', anzahl: 1 })
  }
  const ersteEinheit = einheiten[0] ?? 0
  const zweiteEinheit = einheiten[1] ?? 0
  anwendung.personenzahlAenderungFestlegen({
    einheitId: ersteEinheit,
    gueltigAb: '2024-01-01',
    anzahl: 2,
  })
  anwendung.personenzahlAenderungFestlegen({
    einheitId: zweiteEinheit,
    gueltigAb: '2024-01-01',
    anzahl: 0,
  })

  const schaltjahr = anwendung.verteilung(2024).personenzeiten
  const folgejahr = anwendung.verteilung(2025).personenzeiten

  assert.equal(schaltjahr.find((eintrag) => eintrag.einheitId === ersteEinheit)?.personentage, 732)
  assert.equal(schaltjahr.find((eintrag) => eintrag.einheitId === zweiteEinheit)?.personentage, 0)
  assert.equal(folgejahr.find((eintrag) => eintrag.einheitId === ersteEinheit)?.personentage, 730)
  assert.equal(folgejahr.find((eintrag) => eintrag.einheitId === zweiteEinheit)?.personentage, 0)
})

test('eine fehlende Ausgangsangabe bleibt offen und sperrt den Abschluss', () => {
  const anwendung = frischeAnwendung()
  const { einheiten, hausreinigung, bankkonto } = aufbau(anwendung)
  anwendung.umlageschluesselFestlegen(2026, hausreinigung, { typ: 'personenzahl' })
  anwendung.buchungErfassen({
    jahr: 2026,
    datum: '2026-03-01',
    betragCent: -10000,
    bankkontoId: bankkonto,
    kostenartId: hausreinigung,
    text: 'Treppenhausreinigung',
  })

  for (const einheitId of einheiten.slice(1)) {
    anwendung.personenzahlAenderungFestlegen({ einheitId, gueltigAb: '2026-01-01', anzahl: 1 })
  }
  const ersteEinheit = einheiten[0] ?? 0
  anwendung.personenzahlAenderungFestlegen({
    einheitId: ersteEinheit,
    gueltigAb: '2026-02-01',
    anzahl: 1,
  })

  const verteilung = anwendung.verteilung(2026)
  const personenzahl = verteilung.personenzeiten.find((eintrag) => eintrag.einheitId === ersteEinheit)
  const grund = verteilung.vollstaendigkeit.gruende.find(
    (eintrag) => eintrag.code === 'personenzeiten-fehlen',
  )

  assert.equal(personenzahl?.personentage, null)
  assert.equal(personenzahl?.fehlendeTage, 31)
  assert.equal(grund?.fehlendeTage, 31)
  assert.equal(grund?.fehlendeEinheiten?.length, 1)
  assert.throws(
    () => anwendung.wirtschaftsperiodeAbschliessen(2026),
    (fehler: unknown) => fehler instanceof Eingabefehler && fehler.message.includes('Personenzahl fehlt'),
  )
})

test('ohne Kosten verlangt der Personenzahlschlüssel keine vollständigen Zeiträume', () => {
  const anwendung = frischeAnwendung()
  const { hausreinigung } = aufbau(anwendung)
  anwendung.umlageschluesselFestlegen(2026, hausreinigung, { typ: 'personenzahl' })

  const verteilung = anwendung.verteilung(2026)
  assert.equal(posten(anwendung, 2026, hausreinigung).verteilbar, true)
  assert.equal(verteilung.vollstaendigkeit.vollstaendig, true)
})

test('unbrauchbare Festlegungen werden abgewiesen', () => {
  const anwendung = frischeAnwendung()
  const { einheiten, hausreinigung } = aufbau(anwendung)
  const einheitId = einheiten[0] ?? 0

  const abzuweisen: ReadonlyArray<readonly [string, () => void]> = [
    ['unbekannter Schlüsseltyp', () =>
      anwendung.umlageschluesselFestlegen(2026, hausreinigung, { typ: 'losverfahren' as never })],
    ['unbekannte Periode', () =>
      anwendung.umlageschluesselFestlegen(2025, hausreinigung, { typ: 'einheitenzahl' })],
    ['unbekannte Kostenart', () =>
      anwendung.umlageschluesselFestlegen(2026, 999, { typ: 'einheitenzahl' })],
    ['unbekannte Einheit im festen Anteil', () =>
      anwendung.umlageschluesselFestlegen(2026, hausreinigung, {
        typ: 'festeAnteile',
        festeAnteile: [{ einheitId: 999, gewicht: 1 }],
      })],
    ['negativer fester Anteil', () =>
      anwendung.umlageschluesselFestlegen(2026, hausreinigung, {
        typ: 'festeAnteile',
        festeAnteile: [{ einheitId, gewicht: -1 }],
      })],
    ['gebrochener fester Anteil', () =>
      anwendung.umlageschluesselFestlegen(2026, hausreinigung, {
        typ: 'festeAnteile',
        festeAnteile: [{ einheitId, gewicht: 1.5 }],
      })],
    ['negative Personenzahl', () =>
      anwendung.personenzahlenFestlegen(2026, [{ einheitId, anzahl: -1 }])],
    ['Personenzahl in unbekannter Periode', () =>
      anwendung.personenzahlenFestlegen(2025, [{ einheitId, anzahl: 1 }])],
    ['Personenzahl einer unbekannten Einheit', () =>
      anwendung.personenzahlenFestlegen(2026, [{ einheitId: 999, anzahl: 1 }])],
  ]

  for (const [was, versuch] of abzuweisen) {
    assert.throws(versuch, (fehler: unknown) => fehler instanceof Eingabefehler, `angenommen: ${was}`)
  }

  // Und nichts davon hat etwas hinterlassen.
  assert.equal(posten(anwendung, 2026, hausreinigung).schluessel, 'miteigentumsanteil')
  assert.deepEqual(anwendung.verteilung(2026).personenzahlen, [])
})

test('die Verteilung sagt, ob ihre Periode abgeschlossen und damit eingefroren ist', () => {
  const anwendung = frischeAnwendung()
  aufbau(anwendung)

  assert.equal(anwendung.verteilung(2026).abgeschlossen, false)

  anwendung.wirtschaftsperiodeAbschliessen(2026)
  assert.equal(anwendung.verteilung(2026).abgeschlossen, true)

  anwendung.wirtschaftsperiodeOeffnen(2026, 'Korrektur')
  assert.equal(anwendung.verteilung(2026).abgeschlossen, false)
})

test('ein Posten ohne Gewicht bleibt in der Jahresabrechnung als Abweichung stehen', () => {
  const anwendung = frischeAnwendung()
  const { bankkonto, hausreinigung } = aufbau(anwendung)
  anwendung.umlageschluesselFestlegen(2026, hausreinigung, { typ: 'personenzahl' })
  anwendung.buchungErfassen({
    jahr: 2026,
    datum: '2026-03-01',
    betragCent: -10001,
    bankkontoId: bankkonto,
    kostenartId: hausreinigung,
    text: 'Reinigung',
  })

  const uebersicht = anwendung.verteilung(2026)
  assert.equal(uebersicht.summeCent, -10001)
  assert.equal(uebersicht.verteiltCent, 0)

  const { kostenCent, verteiltCent } = anwendung.jahresabrechnung(2026)
  assert.equal(kostenCent, -10001)
  assert.equal(verteiltCent, 0)
})
