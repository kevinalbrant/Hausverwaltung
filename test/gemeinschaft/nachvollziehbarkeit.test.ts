import assert from 'node:assert/strict'
import { DatabaseSync } from 'node:sqlite'
import test from 'node:test'

import {
  gemeinschaftAnwendung,
  zufuehrungErhaltungsruecklage,
  type Abrechnungsposten,
  type GemeinschaftAnwendung,
  type Jahresabrechnung,
} from '../../src/gemeinschaft/anwendung.ts'
import { beispielEigentuemer, frischeAnwendung, frischeDatenbankdatei } from '../hilfen/anwendung.ts'

/**
 * Zwei Einheiten mit 400 / 600 Miteigentumsanteilen, zwei Konten, zwei
 * Kostenarten — gerade genug, damit jeder Betrag der Aufstellung aus mehr als
 * einer Buchung entsteht und im Kopf nachzurechnen bleibt.
 */
function aufbau(anwendung: GemeinschaftAnwendung) {
  const vera = anwendung.eigentuemerAnlegen(beispielEigentuemer)
  const hendrik = anwendung.eigentuemerAnlegen({
    name: 'Hendrik Loos',
    anschrift: { strasse: 'Lindenstraße 7', plz: '30159', ort: 'Hannover' },
  })

  const einheiten = [
    anwendung.einheitAnlegen({
      bezeichnung: 'Wohnung 1',
      miteigentumsanteil: 400,
      wohnflaecheQuadratdezimeter: 5000,
      eigentuemerId: vera,
    }),
    anwendung.einheitAnlegen({
      bezeichnung: 'Wohnung 2',
      miteigentumsanteil: 600,
      wohnflaecheQuadratdezimeter: 3000,
      eigentuemerId: hendrik,
    }),
  ] as const

  const giro = anwendung.bankkontoAnlegen({
    bezeichnung: 'Girokonto Bewirtschaftung',
    zweck: 'bewirtschaftung',
    anfangsbestandCent: 0,
    anfangsjahr: 2026,
  })
  const ruecklage = anwendung.bankkontoAnlegen({
    bezeichnung: 'Rücklagenkonto',
    zweck: 'erhaltungsruecklage',
    anfangsbestandCent: 0,
    anfangsjahr: 2026,
  })
  const hausreinigung = anwendung.kostenartAnlegen({ bezeichnung: 'Hausreinigung' })
  const dach = anwendung.kostenartAnlegen({ bezeichnung: 'Dacherhaltung' })

  anwendung.wirtschaftsperiodeAnlegen(2026)
  anwendung.umlageschluesselFestlegen(2026, hausreinigung, { typ: 'miteigentumsanteil' })
  anwendung.umlageschluesselFestlegen(2026, dach, { typ: 'miteigentumsanteil' })
  anwendung.erhaltungsruecklageSchluesselFestlegen(2026, { typ: 'miteigentumsanteil' })
  anwendung.buchungErfassen({
    jahr: 2026,
    datum: '2026-03-01',
    betragCent: -60000,
    bankkontoId: giro,
    kostenartId: hausreinigung,
    text: 'Hausreinigung 1. Halbjahr',
  })
  anwendung.buchungErfassen({
    jahr: 2026,
    datum: '2026-09-01',
    betragCent: -100000,
    bankkontoId: giro,
    kostenartId: hausreinigung,
    text: 'Hausreinigung 2. Halbjahr',
  })

  return { vera, hendrik, einheiten, giro, ruecklage, hausreinigung, dach }
}

/** Der Posten einer Aufstellung, an dessen Nachweis sich etwas zeigen lässt. */
function posten(abrechnung: Jahresabrechnung, bezeichnung: string): Abrechnungsposten {
  const gefunden = abrechnung.gesamtaufstellung.find(
    (eintrag) => eintrag.bezeichnung === bezeichnung,
  )
  assert.ok(gefunden !== undefined, `Posten „${bezeichnung}" fehlt in der Gesamtaufstellung`)
  return gefunden
}

/** Was der Nachweis eines Postens zusammenzählt. */
function nachgewiesenCent(eintrag: Abrechnungsposten): number {
  assert.ok(eintrag.nachweis !== null, `Posten „${eintrag.bezeichnung}" hat keinen Nachweis`)
  return eintrag.nachweis.bewegungen.reduce((bisher, zeile) => bisher + zeile.betragCent, 0)
}

test('jeder Betrag der Gesamtaufstellung nennt die Buchungen, aus denen er entstanden ist', () => {
  const anwendung = frischeAnwendung()
  aufbau(anwendung)

  const reinigung = posten(anwendung.jahresabrechnung(2026), 'Hausreinigung')
  assert.equal(reinigung.betragCent, -160000)
  assert.deepEqual(
    reinigung.nachweis?.bewegungen.map((zeile) => [
      zeile.datum,
      zeile.text,
      zeile.bankkonto,
      zeile.betragCent,
    ]),
    [
      ['2026-03-01', 'Hausreinigung 1. Halbjahr', 'Girokonto Bewirtschaftung', -60000],
      ['2026-09-01', 'Hausreinigung 2. Halbjahr', 'Girokonto Bewirtschaftung', -100000],
    ],
  )

  // Die Zusicherung, um derentwillen es den Nachweis gibt: er zählt sich zu dem
  // Betrag zusammen, den er erklärt.
  assert.equal(nachgewiesenCent(reinigung), reinigung.betragCent)
})

test('ein Nachweis folgt dem Zuordnungsjahr und bewahrt den getrennten Zahlungstag', () => {
  const anwendung = frischeAnwendung()
  const teile = aufbau(anwendung)
  anwendung.wirtschaftsperiodeAnlegen(2025)
  anwendung.buchungErfassen({
    jahr: 2025,
    datum: '2026-03-01',
    betragCent: -50000,
    bankkontoId: teile.giro,
    kostenartId: teile.hausreinigung,
  })

  const posten2025 = posten(anwendung.jahresabrechnung(2025), 'Hausreinigung')
  assert.equal(posten2025.betragCent, -50000)
  assert.deepEqual(
    posten2025.nachweis?.bewegungen.map(({ datum, text, betragCent }) => [datum, text, betragCent]),
    [['2026-03-01', '', -50000]],
  )
  assert.equal(posten(anwendung.jahresabrechnung(2026), 'Hausreinigung').betragCent, -160000)
})

test('jeder Posten der Gesamtaufstellung zählt sich zu seinem eigenen Betrag zusammen', () => {
  const anwendung = frischeAnwendung()
  const teile = aufbau(anwendung)

  // Alles, was einen Posten sonst noch füllt: eine Ausgabe aus der Rücklage,
  // eine ausnahmsweise doch umgelegte, eine Zuführung und deren Teilrückholung.
  anwendung.buchungErfassen({
    jahr: 2026,
    datum: '2026-05-01',
    betragCent: -2000000,
    bankkontoId: teile.ruecklage,
    kostenartId: teile.dach,
    text: 'Dachsanierung',
  })
  anwendung.buchungErfassen({
    jahr: 2026,
    datum: '2026-06-01',
    betragCent: -30000,
    bankkontoId: teile.ruecklage,
    kostenartId: teile.dach,
    text: 'Dachrinne, doch umzulegen',
    umlagerelevant: true,
  })
  anwendung.umbuchungErfassen({
    datum: '2026-01-15',
    betragCent: 120000,
    vonBankkontoId: teile.giro,
    nachBankkontoId: teile.ruecklage,
    text: 'Zuführung',
  })
  anwendung.umbuchungErfassen({
    datum: '2026-11-30',
    betragCent: 20000,
    vonBankkontoId: teile.ruecklage,
    nachBankkontoId: teile.giro,
    text: 'Teil wieder zurückgeholt',
  })

  // Die eine Zusicherung, um derentwillen Betrag und Nachweis aus derselben
  // Auswahl stammen — für jeden Posten und nicht nur für den, den ein Test
  // gerade betrachtet.
  for (const eintrag of anwendung.jahresabrechnung(2026).gesamtaufstellung) {
    assert.equal(
      nachgewiesenCent(eintrag),
      eintrag.betragCent,
      `Der Nachweis von „${eintrag.bezeichnung}" ergibt nicht dessen Betrag`,
    )
  }
})

test('eine Kostenart ohne Buchung hat einen leeren Nachweis und verschwindet nicht', () => {
  const anwendung = frischeAnwendung()
  aufbau(anwendung)

  const dach = posten(anwendung.jahresabrechnung(2026), 'Dacherhaltung')
  assert.equal(dach.betragCent, 0)
  assert.deepEqual(dach.nachweis?.bewegungen, [])
})

test('der Nachweis führt nur auf, was in den Betrag eingegangen ist', () => {
  const anwendung = frischeAnwendung()
  const teile = aufbau(anwendung)

  // Aus der Erhaltungsrücklage bezahlt: bereits aufgebracht und deshalb nicht
  // umlagerelevant. Der Posten steht mit null in der Aufstellung, und sein
  // Nachweis nennt diese Buchung nicht — sie hat zu dieser Null nichts
  // beigetragen. Sichtbar wird sie in der Vermögensübersicht.
  anwendung.buchungErfassen({
    jahr: 2026,
    datum: '2026-05-01',
    betragCent: -2000000,
    bankkontoId: teile.ruecklage,
    kostenartId: teile.dach,
    text: 'Dachsanierung',
  })

  const dach = posten(anwendung.jahresabrechnung(2026), 'Dacherhaltung')
  assert.equal(dach.betragCent, 0)
  assert.deepEqual(dach.nachweis?.bewegungen, [])

  // Wird dieselbe Ausgabe ausnahmsweise doch umgelegt, steht sie im Nachweis.
  anwendung.buchungErfassen({
    jahr: 2026,
    datum: '2026-06-01',
    betragCent: -30000,
    bankkontoId: teile.ruecklage,
    kostenartId: teile.dach,
    text: 'Dachrinne, doch umzulegen',
    umlagerelevant: true,
  })

  const danach = posten(anwendung.jahresabrechnung(2026), 'Dacherhaltung')
  assert.equal(danach.betragCent, -30000)
  assert.deepEqual(
    danach.nachweis?.bewegungen.map((zeile) => zeile.text),
    ['Dachrinne, doch umzulegen'],
  )
  assert.equal(nachgewiesenCent(danach), danach.betragCent)
})

test('die Zuführung zur Erhaltungsrücklage weist die Umbuchungen aus, aus denen sie besteht', () => {
  const anwendung = frischeAnwendung()
  const teile = aufbau(anwendung)

  anwendung.umbuchungErfassen({
    datum: '2026-01-15',
    betragCent: 120000,
    vonBankkontoId: teile.giro,
    nachBankkontoId: teile.ruecklage,
    text: 'Zuführung 1. Halbjahr',
  })
  anwendung.umbuchungErfassen({
    datum: '2026-11-30',
    betragCent: 20000,
    vonBankkontoId: teile.ruecklage,
    nachBankkontoId: teile.giro,
    text: 'Teil wieder zurückgeholt',
  })

  const zufuehrung = posten(anwendung.jahresabrechnung(2026), zufuehrungErhaltungsruecklage)
  assert.equal(zufuehrung.betragCent, -100000)
  assert.deepEqual(
    zufuehrung.nachweis?.bewegungen.map((zeile) => [zeile.datum, zeile.text, zeile.betragCent]),
    [
      ['2026-01-15', 'Zuführung 1. Halbjahr', -120000],
      ['2026-11-30', 'Teil wieder zurückgeholt', 20000],
    ],
  )
  assert.equal(nachgewiesenCent(zufuehrung), zufuehrung.betragCent)
})

test('eine Umbuchung ohne Rücklagenkonto steht in keinem Nachweis', () => {
  const anwendung = frischeAnwendung()
  const teile = aufbau(anwendung)
  const zweitesGiro = anwendung.bankkontoAnlegen({
    bezeichnung: 'Tagesgeld Bewirtschaftung',
    zweck: 'bewirtschaftung',
    anfangsbestandCent: 0,
    anfangsjahr: 2026,
  })

  anwendung.umbuchungErfassen({
    datum: '2026-04-01',
    betragCent: 50000,
    vonBankkontoId: teile.giro,
    nachBankkontoId: zweitesGiro,
    text: 'Geld beiseitegelegt',
  })

  const zufuehrung = posten(anwendung.jahresabrechnung(2026), zufuehrungErhaltungsruecklage)
  assert.equal(zufuehrung.betragCent, 0)
  assert.deepEqual(zufuehrung.nachweis?.bewegungen, [])
})

test('der Nachweis nennt den Umlageschlüssel und das Gewicht je Einheit', () => {
  const anwendung = frischeAnwendung()
  const teile = aufbau(anwendung)
  anwendung.umlageschluesselFestlegen(2026, teile.hausreinigung, { typ: 'wohnflaeche' })

  const reinigung = posten(anwendung.jahresabrechnung(2026), 'Hausreinigung')
  assert.equal(reinigung.schluessel, 'wohnflaeche')
  assert.deepEqual(reinigung.nachweis?.gewichte, [
    { einheitId: teile.einheiten[0], gewicht: 5000 },
    { einheitId: teile.einheiten[1], gewicht: 3000 },
  ])

  // Der Miteigentumsanteil gilt weiter für den Posten, der keinen wählbaren
  // Schlüssel hat — und sein Nachweis sagt es mit denselben Gewichten.
  const dach = posten(anwendung.jahresabrechnung(2026), 'Dacherhaltung')
  assert.equal(dach.schluessel, 'miteigentumsanteil')
  assert.deepEqual(dach.nachweis?.gewichte, [
    { einheitId: teile.einheiten[0], gewicht: 400 },
    { einheitId: teile.einheiten[1], gewicht: 600 },
  ])
})

test('eine abgeschlossene Periode weist den Schlüssel aus, der damals galt', () => {
  const anwendung = frischeAnwendung()
  const teile = aufbau(anwendung)
  anwendung.umlageschluesselFestlegen(2026, teile.hausreinigung, { typ: 'wohnflaeche' })
  anwendung.wirtschaftsperiodeAbschliessen(2026)

  // Das Folgejahr rechnet anders ab — die abgeschlossene Periode merkt davon
  // nichts, und ihr Nachweis auch nicht.
  anwendung.wirtschaftsperiodeAnlegen(2027)
  anwendung.umlageschluesselFestlegen(2027, teile.hausreinigung, { typ: 'einheitenzahl' })

  const reinigung = posten(anwendung.jahresabrechnung(2026), 'Hausreinigung')
  assert.equal(reinigung.schluessel, 'wohnflaeche')
  assert.deepEqual(reinigung.nachweis?.gewichte, [
    { einheitId: teile.einheiten[0], gewicht: 5000 },
    { einheitId: teile.einheiten[1], gewicht: 3000 },
  ])
})

test('eine ältere Fassung zeigt die Buchungen und Gewichte von damals', () => {
  const anwendung = frischeAnwendung()
  const teile = aufbau(anwendung)

  anwendung.wirtschaftsperiodeAbschliessen(2026)
  anwendung.wirtschaftsperiodeOeffnen(2026, 'Eine Rechnung war doppelt erfasst.')
  anwendung.buchungErfassen({
    jahr: 2026,
    datum: '2026-12-01',
    betragCent: -40000,
    bankkontoId: teile.giro,
    kostenartId: teile.hausreinigung,
    text: 'Grundreinigung nachgetragen',
  })
  anwendung.umlageschluesselFestlegen(2026, teile.hausreinigung, { typ: 'wohnflaeche' })
  anwendung.wirtschaftsperiodeAbschliessen(2026)

  const jetzt = posten(anwendung.jahresabrechnung(2026), 'Hausreinigung')
  assert.equal(jetzt.betragCent, -200000)
  assert.equal(jetzt.schluessel, 'wohnflaeche')
  assert.equal(jetzt.nachweis?.bewegungen.length, 3)
  assert.deepEqual(jetzt.nachweis?.gewichte, [
    { einheitId: teile.einheiten[0], gewicht: 5000 },
    { einheitId: teile.einheiten[1], gewicht: 3000 },
  ])

  // Die erste Fassung erklärt ihre eigenen Zahlen und nicht die heutigen: ohne
  // die nachgetragene Buchung und nach dem Schlüssel, der damals galt.
  const damals = posten(anwendung.jahresabrechnung(2026, 1), 'Hausreinigung')
  assert.equal(damals.betragCent, -160000)
  assert.equal(damals.schluessel, 'miteigentumsanteil')
  assert.deepEqual(
    damals.nachweis?.bewegungen.map((zeile) => zeile.text),
    ['Hausreinigung 1. Halbjahr', 'Hausreinigung 2. Halbjahr'],
  )
  assert.deepEqual(damals.nachweis?.gewichte, [
    { einheitId: teile.einheiten[0], gewicht: 400 },
    { einheitId: teile.einheiten[1], gewicht: 600 },
  ])
  assert.equal(nachgewiesenCent(damals), damals.betragCent)
})

test('Nachweise überdauern einen Neustart', () => {
  const datei = frischeDatenbankdatei()

  const vorher = gemeinschaftAnwendung(datei)
  aufbau(vorher)
  vorher.wirtschaftsperiodeAbschliessen(2026)
  vorher.schliessen()

  const nachher = gemeinschaftAnwendung(datei)
  try {
    const reinigung = posten(nachher.jahresabrechnung(2026), 'Hausreinigung')
    assert.equal(nachgewiesenCent(reinigung), -160000)
    assert.equal(reinigung.nachweis?.gewichte.length, 2)
  } finally {
    nachher.schliessen()
  }
})

test('eine Fassung aus der Zeit vor den Nachweisen behauptet keine', () => {
  const datei = frischeDatenbankdatei()

  const vorher = gemeinschaftAnwendung(datei)
  aufbau(vorher)
  vorher.wirtschaftsperiodeAbschliessen(2026)
  vorher.schliessen()

  // Der eine Test, der an der Anwendungsschnittstelle vorbeigreift: ein
  // Bestand, der vor diesem Ticket abgeschlossen wurde, lässt sich über sie
  // nicht mehr herstellen. Genau der soll lesbar bleiben, ohne dass ihm ein
  // Nachweis angedichtet wird, den er nie hatte.
  const roh = new DatabaseSync(datei)
  const zeile = roh.prepare('SELECT zahlen FROM fassung WHERE jahr = 2026 AND nummer = 1').get()
  const zahlen = JSON.parse(String(zeile?.['zahlen'])) as {
    gesamtaufstellung: Array<Record<string, unknown>>
  }
  for (const eintrag of zahlen.gesamtaufstellung) delete eintrag['nachweis']
  roh
    .prepare('UPDATE fassung SET zahlen = ? WHERE jahr = 2026 AND nummer = 1')
    .run(JSON.stringify(zahlen))
  roh.close()

  const nachher = gemeinschaftAnwendung(datei)
  try {
    const abrechnung = nachher.jahresabrechnung(2026)
    // Die Zahlen sind unberührt lesbar — nur der Weg zu ihren Buchungen fehlt.
    assert.equal(abrechnung.kostenCent, -160000)
    assert.equal(posten(abrechnung, 'Hausreinigung').nachweis, null)
  } finally {
    nachher.schliessen()
  }
})
