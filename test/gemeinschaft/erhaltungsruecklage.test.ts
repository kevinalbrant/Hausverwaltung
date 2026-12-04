import assert from 'node:assert/strict'
import test from 'node:test'

import {
  Eingabefehler,
  zufuehrungErhaltungsruecklage,
  type Abrechnungsposten,
  type GemeinschaftAnwendung,
  type Jahresabrechnung,
} from '../../src/gemeinschaft/anwendung.ts'
import { beispielEigentuemer, beispielStammdaten, frischeAnwendung } from '../hilfen/anwendung.ts'

/**
 * Zwei Einheiten mit den Miteigentumsanteilen 400 und 600, zwei Bankkonten und
 * zwei Wirtschaftsperioden — klein genug, dass jede Zahl im Kopf nachzurechnen
 * ist, und groß genug für den Fall, um den es hier geht: Zuführung im einen
 * Jahr, Entnahme im nächsten.
 */
function aufbau(anwendung: GemeinschaftAnwendung, ruecklagenSchluesselFestlegen = true) {
  const vera = anwendung.eigentuemerAnlegen(beispielEigentuemer)
  const hendrik = anwendung.eigentuemerAnlegen({
    name: 'Hendrik Loos',
    anschrift: { strasse: 'Lindenstraße 7', plz: '30159', ort: 'Hannover' },
  })

  const einheiten = [
    anwendung.einheitAnlegen({
      bezeichnung: 'Wohnung 1',
      miteigentumsanteil: 400,
      wohnflaecheQuadratdezimeter: 6000,
      eigentuemerId: vera,
    }),
    anwendung.einheitAnlegen({
      bezeichnung: 'Wohnung 2',
      miteigentumsanteil: 600,
      wohnflaecheQuadratdezimeter: 9000,
      eigentuemerId: hendrik,
    }),
  ] as const

  const giro = anwendung.bankkontoAnlegen({
    bezeichnung: 'Girokonto Bewirtschaftung',
    zweck: 'bewirtschaftung',
    anfangsbestandCent: 0,
    anfangsjahr: 1000,
  })
  const ruecklage = anwendung.bankkontoAnlegen({
    bezeichnung: 'Rücklagenkonto',
    zweck: 'erhaltungsruecklage',
    anfangsbestandCent: 0,
    anfangsjahr: 1000,
  })

  const versicherung = anwendung.kostenartAnlegen({ bezeichnung: 'Versicherung' })
  const dachsanierung = anwendung.kostenartAnlegen({ bezeichnung: 'Dachsanierung' })

  anwendung.wirtschaftsperiodeAnlegen(2026)
  anwendung.wirtschaftsperiodeAnlegen(2027)
  for (const jahr of [2026, 2027]) {
    anwendung.umlageschluesselFestlegen(jahr, versicherung, { typ: 'miteigentumsanteil' })
    anwendung.umlageschluesselFestlegen(jahr, dachsanierung, { typ: 'miteigentumsanteil' })
  }

  if (ruecklagenSchluesselFestlegen) {
    for (const jahr of [2026, 2027]) {
      anwendung.erhaltungsruecklageSchluesselFestlegen(jahr, { typ: 'miteigentumsanteil' })
    }
  }

  return { vera, hendrik, einheiten, giro, ruecklage, versicherung, dachsanierung }
}

/** Der Stand eines Bankkontos, wie ihn die Buchungsübersicht heute zeigt. */
function stand(anwendung: GemeinschaftAnwendung, bankkontoId: number): number {
  const konto = anwendung
    .buchungsuebersicht()
    .bankkonten.find((kandidat) => kandidat.id === bankkontoId)
  assert.ok(konto !== undefined, `Bankkonto ${bankkontoId} fehlt in der Übersicht`)
  return konto.standCent
}

/** Der Posten der Gesamtaufstellung, der diese Bezeichnung trägt. */
function posten(abrechnung: Jahresabrechnung, bezeichnung: string): Abrechnungsposten {
  const gefunden = abrechnung.gesamtaufstellung.find(
    (kandidat) => kandidat.bezeichnung === bezeichnung,
  )
  assert.ok(gefunden !== undefined, `Der Posten „${bezeichnung}" fehlt in der Gesamtaufstellung`)
  return gefunden
}

/** Was in der Einzelabrechnung dieser Einheit auf diesen Posten entfällt. */
function anteil(abrechnung: Jahresabrechnung, einheitId: number, bezeichnung: string): number {
  const einzel = abrechnung.einzelabrechnungen.find((kandidat) => kandidat.einheit.id === einheitId)
  assert.ok(einzel !== undefined, `Einheit ${einheitId} fehlt in der Jahresabrechnung`)
  const gefunden = einzel.anteile.find((kandidat) => kandidat.bezeichnung === bezeichnung)
  assert.ok(gefunden !== undefined, `Der Anteil an „${bezeichnung}" fehlt`)
  return gefunden.betragCent
}

test('eine Umbuchung ist ein Vorgang und erzeugt einen Ab- und einen Zufluss', () => {
  const anwendung = frischeAnwendung()
  const teile = aufbau(anwendung)

  anwendung.umbuchungErfassen({
    datum: '2026-06-30',
    betragCent: 300000,
    vonBankkontoId: teile.giro,
    nachBankkontoId: teile.ruecklage,
    text: 'Zuführung zur Erhaltungsrücklage 2026',
  })

  assert.equal(stand(anwendung, teile.giro), -300000)
  assert.equal(stand(anwendung, teile.ruecklage), 300000)

  assert.deepEqual(
    anwendung.buchungsuebersicht().umbuchungen.map((umbuchung) => ({
      datum: umbuchung.datum,
      betragCent: umbuchung.betragCent,
      von: umbuchung.von.bezeichnung,
      nach: umbuchung.nach.bezeichnung,
      text: umbuchung.text,
    })),
    [
      {
        datum: '2026-06-30',
        betragCent: 300000,
        von: 'Girokonto Bewirtschaftung',
        nach: 'Rücklagenkonto',
        text: 'Zuführung zur Erhaltungsrücklage 2026',
      },
    ],
  )
})

test('eine Umbuchung geht in keine Kostenart der Verteilung ein', () => {
  const anwendung = frischeAnwendung()
  const teile = aufbau(anwendung)
  anwendung.buchungErfassen({
    jahr: 2026,
    datum: '2026-03-01',
    betragCent: -100000,
    bankkontoId: teile.giro,
    kostenartId: teile.versicherung,
    text: 'Gebäudeversicherung 2026',
  })

  anwendung.umbuchungErfassen({
    datum: '2026-06-30',
    betragCent: 300000,
    vonBankkontoId: teile.giro,
    nachBankkontoId: teile.ruecklage,
    text: 'Zuführung',
  })

  // Die Umbuchung trägt keine Kostenart und kann deshalb keine treffen: die
  // Beträge je Kostenart sind dieselben wie ohne sie.
  const abrechnung = anwendung.jahresabrechnung(2026)
  assert.deepEqual(
    abrechnung.gesamtaufstellung
      .filter((eintrag) => eintrag.kostenart !== null)
      .map((eintrag) => [eintrag.bezeichnung, eintrag.betragCent]),
    [
      ['Versicherung', -100000],
      ['Dachsanierung', 0],
    ],
  )
})

test('eine Umbuchung zwischen Bewirtschaftungskonten ist keine Zuführung', () => {
  const anwendung = frischeAnwendung()
  const teile = aufbau(anwendung)
  const tagesgeld = anwendung.bankkontoAnlegen({
    bezeichnung: 'Tagesgeld Bewirtschaftung',
    zweck: 'bewirtschaftung',
    anfangsbestandCent: 0,
    anfangsjahr: 1000,
  })

  anwendung.umbuchungErfassen({
    datum: '2026-06-30',
    betragCent: 300000,
    vonBankkontoId: teile.giro,
    nachBankkontoId: tagesgeld,
    text: 'Geld zinsbringend geparkt',
  })

  const abrechnung = anwendung.jahresabrechnung(2026)
  assert.equal(posten(abrechnung, zufuehrungErhaltungsruecklage).betragCent, 0)
  assert.equal(abrechnung.kostenCent, 0)
  // Verschoben ist verschoben: am Vermögen der Gemeinschaft ändert sich nichts.
  assert.equal(abrechnung.vermoegen?.summeCent, 0)
})

test('die Zuführung zur Erhaltungsrücklage steht als Kostenposten in der Abrechnung', () => {
  const anwendung = frischeAnwendung()
  const teile = aufbau(anwendung)
  const [erste, zweite] = teile.einheiten

  anwendung.umbuchungErfassen({
    datum: '2026-06-30',
    betragCent: 300000,
    vonBankkontoId: teile.giro,
    nachBankkontoId: teile.ruecklage,
    text: 'Zuführung zur Erhaltungsrücklage 2026',
  })

  const abrechnung = anwendung.jahresabrechnung(2026)
  const zufuehrung = posten(abrechnung, zufuehrungErhaltungsruecklage)

  // Ein Kostenposten ohne Kostenart: die Zuführung ist keine Ausgabe, aber die
  // Eigentümer tragen sie.
  assert.equal(zufuehrung.kostenart, null)
  assert.equal(zufuehrung.schluessel, 'miteigentumsanteil')
  assert.equal(zufuehrung.betragCent, -300000)
  assert.equal(zufuehrung.verteilbar, true)

  assert.equal(abrechnung.kostenCent, -300000)
  assert.equal(abrechnung.verteiltCent, -300000)
  assert.equal(anteil(abrechnung, erste, zufuehrungErhaltungsruecklage), -120000)
  assert.equal(anteil(abrechnung, zweite, zufuehrungErhaltungsruecklage), -180000)
})

test('eine Rückführung aus der Rücklage mindert die Zuführung des Jahres', () => {
  const anwendung = frischeAnwendung()
  const teile = aufbau(anwendung)

  anwendung.umbuchungErfassen({
    datum: '2026-06-30',
    betragCent: 300000,
    vonBankkontoId: teile.giro,
    nachBankkontoId: teile.ruecklage,
    text: 'Zuführung',
  })
  anwendung.umbuchungErfassen({
    datum: '2026-09-30',
    betragCent: 50000,
    vonBankkontoId: teile.ruecklage,
    nachBankkontoId: teile.giro,
    text: 'Zu viel zugeführt, zurückgeholt',
  })

  const abrechnung = anwendung.jahresabrechnung(2026)
  assert.equal(posten(abrechnung, zufuehrungErhaltungsruecklage).betragCent, -250000)
})

test('ohne Rücklagenkonto steht kein Zuführungsposten in der Aufstellung', () => {
  const anwendung = frischeAnwendung()
  anwendung.eigentuemerAnlegen(beispielEigentuemer)
  anwendung.kostenartAnlegen({ bezeichnung: 'Versicherung' })
  anwendung.bankkontoAnlegen({ bezeichnung: 'Girokonto', zweck: 'bewirtschaftung', anfangsbestandCent: 0, anfangsjahr: 2026 })
  anwendung.wirtschaftsperiodeAnlegen(2026)

  const abrechnung = anwendung.jahresabrechnung(2026)
  assert.deepEqual(
    abrechnung.gesamtaufstellung.map((eintrag) => eintrag.bezeichnung),
    ['Versicherung'],
  )
  // Kein leerer Topf, sondern gar keiner.
  assert.equal(abrechnung.vermoegen?.erhaltungsruecklageCent, null)
})

test('eine Entnahme aus der Rücklage erscheint nicht in der Kostenverteilung', () => {
  const anwendung = frischeAnwendung()
  const teile = aufbau(anwendung)

  // Ohne eigene Angabe: der Zweck des Rücklagenkontos belegt „nicht
  // umlagerelevant" vor (Ticket 04).
  anwendung.buchungErfassen({
    jahr: 2026,
    datum: '2026-08-01',
    betragCent: -250000,
    bankkontoId: teile.ruecklage,
    kostenartId: teile.dachsanierung,
    text: 'Dachdecker, Schlussrechnung',
  })

  const abrechnung = anwendung.jahresabrechnung(2026)
  assert.equal(posten(abrechnung, 'Dachsanierung').betragCent, 0)
  assert.equal(abrechnung.kostenCent, 0)
  // Das Geld ist trotzdem fort — nur eben aus dem Vermögen und nicht aus den
  // Taschen der Eigentümer.
  assert.equal(stand(anwendung, teile.ruecklage), -250000)
})

test('die Vermögensübersicht weist die Erhaltungsrücklage gesondert und zugleich im Ganzen aus', () => {
  const anwendung = frischeAnwendung()
  const teile = aufbau(anwendung)

  anwendung.buchungErfassen({
    jahr: 2026,
    datum: '2026-01-10',
    betragCent: 500000,
    bankkontoId: teile.giro,
    kostenartId: teile.versicherung,
    text: 'Anfangsbestand',
  })
  anwendung.umbuchungErfassen({
    datum: '2026-06-30',
    betragCent: 300000,
    vonBankkontoId: teile.giro,
    nachBankkontoId: teile.ruecklage,
    text: 'Zuführung',
  })
  anwendung.buchungErfassen({
    jahr: 2026,
    datum: '2026-08-01',
    betragCent: -250000,
    bankkontoId: teile.ruecklage,
    kostenartId: teile.dachsanierung,
    text: 'Dachdecker',
  })
  // Nach dem Stichtag und deshalb kein Teil dieses Vermögens.
  anwendung.umbuchungErfassen({
    datum: '2027-01-05',
    betragCent: 100000,
    vonBankkontoId: teile.giro,
    nachBankkontoId: teile.ruecklage,
    text: 'Zuführung 2027',
  })

  const vermoegen = anwendung.jahresabrechnung(2026).vermoegen
  assert.ok(vermoegen !== null)

  assert.equal(vermoegen.stichtag, '2026-12-31')
  assert.deepEqual(
    vermoegen.bankkonten.map((konto) => [konto.bezeichnung, konto.standCent]),
    [
      ['Girokonto Bewirtschaftung', 200000],
      ['Rücklagenkonto', 50000],
    ],
  )
  assert.equal(vermoegen.erhaltungsruecklageCent, 50000)
  // Gesondert ausgewiesen und trotzdem mitgezählt: die Rücklage ist
  // zweckgebunden, aber Vermögen der Gemeinschaft.
  assert.equal(vermoegen.summeCent, 250000)
})

test('Zuführung im ersten Jahr, Entnahme im zweiten — bezahlt wird nur einmal', () => {
  const anwendung = frischeAnwendung()
  const teile = aufbau(anwendung)
  const [erste, zweite] = teile.einheiten

  // Jahr 1: die Eigentümer bringen die Rücklage auf.
  anwendung.umbuchungErfassen({
    datum: '2026-06-30',
    betragCent: 300000,
    vonBankkontoId: teile.giro,
    nachBankkontoId: teile.ruecklage,
    text: 'Zuführung zur Erhaltungsrücklage 2026',
  })
  // Jahr 2: die Maßnahme wird daraus bezahlt.
  anwendung.buchungErfassen({
    jahr: 2027,
    datum: '2027-05-04',
    betragCent: -250000,
    bankkontoId: teile.ruecklage,
    kostenartId: teile.dachsanierung,
    text: 'Dachsanierung, Schlussrechnung',
  })

  const jahrEins = anwendung.jahresabrechnung(2026)
  const jahrZwei = anwendung.jahresabrechnung(2027)

  assert.equal(jahrEins.kostenCent, -300000)
  // Das zweite Jahr kostet die Eigentümer nichts: weder die Entnahme noch eine
  // erneute Zuführung stehen darin.
  assert.equal(jahrZwei.kostenCent, 0)
  assert.equal(posten(jahrZwei, 'Dachsanierung').betragCent, 0)
  assert.equal(posten(jahrZwei, zufuehrungErhaltungsruecklage).betragCent, 0)

  // Über beide Jahre trägt jede Einheit die Zuführung genau einmal.
  assert.equal(
    anteil(jahrEins, erste, zufuehrungErhaltungsruecklage) +
      anteil(jahrZwei, erste, zufuehrungErhaltungsruecklage) +
      anteil(jahrEins, erste, 'Dachsanierung') +
      anteil(jahrZwei, erste, 'Dachsanierung'),
    -120000,
  )
  assert.equal(
    anteil(jahrEins, zweite, zufuehrungErhaltungsruecklage) +
      anteil(jahrZwei, zweite, zufuehrungErhaltungsruecklage) +
      anteil(jahrEins, zweite, 'Dachsanierung') +
      anteil(jahrZwei, zweite, 'Dachsanierung'),
    -180000,
  )

  // Und die Rücklage steht am Ende auf dem, was von ihr übrig ist.
  assert.equal(anwendung.jahresabrechnung(2027).vermoegen?.erhaltungsruecklageCent, 50000)
})

test('eine Umbuchung lässt sich ändern und löschen', () => {
  const anwendung = frischeAnwendung()
  const teile = aufbau(anwendung)

  const id = anwendung.umbuchungErfassen({
    datum: '2026-06-30',
    betragCent: 300000,
    vonBankkontoId: teile.giro,
    nachBankkontoId: teile.ruecklage,
    text: 'Zuführung',
  })

  anwendung.umbuchungAendern(id, {
    datum: '2026-07-01',
    betragCent: 250000,
    vonBankkontoId: teile.giro,
    nachBankkontoId: teile.ruecklage,
    text: 'Zuführung, berichtigt',
  })
  assert.equal(stand(anwendung, teile.ruecklage), 250000)
  assert.equal(posten(anwendung.jahresabrechnung(2026), zufuehrungErhaltungsruecklage).betragCent, -250000)

  anwendung.umbuchungLoeschen(id)
  assert.equal(stand(anwendung, teile.ruecklage), 0)
  assert.deepEqual(anwendung.buchungsuebersicht().umbuchungen, [])
})

test('eine Umbuchung auf dasselbe Konto wird abgewiesen', () => {
  const anwendung = frischeAnwendung()
  const teile = aufbau(anwendung)

  assert.throws(
    () =>
      anwendung.umbuchungErfassen({
        datum: '2026-06-30',
        betragCent: 300000,
        vonBankkontoId: teile.giro,
        nachBankkontoId: teile.giro,
        text: 'Von hier nach hier',
      }),
    (fehler: unknown) => fehler instanceof Eingabefehler,
  )
})

test('eine Umbuchung ohne Betrag oder mit unbekanntem Konto wird abgewiesen', () => {
  const anwendung = frischeAnwendung()
  const teile = aufbau(anwendung)

  const abgewiesen = (eingabe: Parameters<typeof anwendung.umbuchungErfassen>[0]) =>
    assert.throws(
      () => anwendung.umbuchungErfassen(eingabe),
      (fehler: unknown) => fehler instanceof Eingabefehler,
    )

  abgewiesen({
    datum: '2026-06-30',
    betragCent: 0,
    vonBankkontoId: teile.giro,
    nachBankkontoId: teile.ruecklage,
    text: 'Nichts',
  })
  abgewiesen({
    datum: '2026-06-30',
    betragCent: -1000,
    vonBankkontoId: teile.giro,
    nachBankkontoId: teile.ruecklage,
    text: 'Rückwärts',
  })
  abgewiesen({
    datum: '2026-06-30',
    betragCent: 1000,
    vonBankkontoId: teile.giro,
    nachBankkontoId: 999,
    text: 'Ins Leere',
  })
  assert.deepEqual(anwendung.buchungsuebersicht().umbuchungen, [])
})

test('der Buchungsfilter grenzt auch die Umbuchungen ein', () => {
  const anwendung = frischeAnwendung()
  const teile = aufbau(anwendung)
  const tagesgeld = anwendung.bankkontoAnlegen({
    bezeichnung: 'Tagesgeld',
    zweck: 'bewirtschaftung',
    anfangsbestandCent: 0,
    anfangsjahr: 2026,
  })

  anwendung.umbuchungErfassen({
    datum: '2026-06-30',
    betragCent: 300000,
    vonBankkontoId: teile.giro,
    nachBankkontoId: teile.ruecklage,
    text: 'Zuführung 2026',
  })
  anwendung.umbuchungErfassen({
    datum: '2027-06-30',
    betragCent: 100000,
    vonBankkontoId: teile.giro,
    nachBankkontoId: tagesgeld,
    text: 'Geparkt',
  })

  const texte = (filter: Parameters<typeof anwendung.buchungsuebersicht>[0]) =>
    anwendung.buchungsuebersicht(filter).umbuchungen.map((umbuchung) => umbuchung.text)

  assert.deepEqual(texte({ von: '2026-01-01', bis: '2026-12-31' }), ['Zuführung 2026'])
  // Ein Konto gehört zu einer Umbuchung von beiden Seiten.
  assert.deepEqual(texte({ bankkontoId: teile.ruecklage }), ['Zuführung 2026'])
  assert.deepEqual(texte({ bankkontoId: teile.giro }), ['Zuführung 2026', 'Geparkt'])
  // Eine Umbuchung hat keine Kostenart: wer nach einer filtert, meint sie nicht.
  assert.deepEqual(texte({ kostenartId: teile.versicherung }), [])
})

test('ein manueller Jahresbetrag ersetzt Umbuchungen und friert seinen Ursprung mit der Fassung ein', () => {
  const anwendung = frischeAnwendung()
  const teile = aufbau(anwendung, false)
  const [erste, zweite] = teile.einheiten
  anwendung.stammdatenPflegen(beispielStammdaten)

  anwendung.umbuchungErfassen({
    datum: '2026-03-01',
    betragCent: 200000,
    vonBankkontoId: teile.giro,
    nachBankkontoId: teile.ruecklage,
    text: 'Historische Zuführung',
  })
  anwendung.umbuchungErfassen({
    datum: '2026-10-01',
    betragCent: 25000,
    vonBankkontoId: teile.ruecklage,
    nachBankkontoId: teile.giro,
    text: 'Historische Rückübertragung',
  })

  const bisher = posten(anwendung.jahresabrechnung(2026), zufuehrungErhaltungsruecklage)
  assert.equal(bisher.betragCent, -175000)
  assert.equal(bisher.schluessel, null)
  assert.equal(anwendung.verteilung(2026).vollstaendigkeit.vollstaendig, false)
  assert.throws(() => anwendung.wirtschaftsperiodeAbschliessen(2026), Eingabefehler)

  assert.throws(() => anwendung.gesamtabrechnungDokument(2026), Eingabefehler)

  const ruecklagenstand = stand(anwendung, teile.ruecklage)
  anwendung.jahresbetragErhaltungsruecklageFestlegen(2026, 100000)
  anwendung.erhaltungsruecklageSchluesselFestlegen(2026, { typ: 'einheitenzahl' })

  // Zinsen und eine spätere Rückübertragung ändern den manuell festgehaltenen
  // Betrag nicht und werden ihm auch nicht ein zweites Mal zugeschlagen.
  anwendung.buchungErfassen({
    jahr: 2026,
    datum: '2026-11-01',
    betragCent: 5000,
    bankkontoId: teile.ruecklage,
    kostenartId: teile.dachsanierung,
    text: 'Zinsen',
    umlagerelevant: false,
  })
  anwendung.umbuchungErfassen({
    datum: '2026-12-01',
    betragCent: 50000,
    vonBankkontoId: teile.ruecklage,
    nachBankkontoId: teile.giro,
    text: 'Spätere Rückübertragung',
  })

  const offen = anwendung.verteilung(2026)
  const verteilung = offen.posten.find((eintrag) => eintrag.bezeichnung === zufuehrungErhaltungsruecklage)
  assert.ok(verteilung !== undefined)
  assert.equal(verteilung.betragCent, -100000)
  assert.equal(verteilung.schluessel, 'einheitenzahl')
  assert.deepEqual(verteilung.anteile.map((eintrag) => eintrag.betragCent), [-50000, -50000])
  assert.equal(offen.vollstaendigkeit.vollstaendig, true)
  assert.equal(stand(anwendung, teile.ruecklage), ruecklagenstand + 5000 - 50000)

  anwendung.wirtschaftsperiodeAbschliessen(2026)
  const ersteFassung = posten(anwendung.jahresabrechnung(2026, 1), zufuehrungErhaltungsruecklage)
  assert.equal(ersteFassung.betragCent, -100000)
  assert.equal(ersteFassung.schluessel, 'einheitenzahl')
  assert.equal(ersteFassung.nachweis?.herkunft, 'jahresbetrag')
  assert.equal(ersteFassung.nachweis?.nettoZugefuehrtCent, 100000)
  assert.deepEqual(ersteFassung.nachweis?.bewegungen, [])
  assert.equal(anteil(anwendung.jahresabrechnung(2026, 1), erste, zufuehrungErhaltungsruecklage), -50000)
  assert.equal(anteil(anwendung.jahresabrechnung(2026, 1), zweite, zufuehrungErhaltungsruecklage), -50000)

  assert.throws(() => anwendung.jahresbetragErhaltungsruecklageFestlegen(2026, 200000), Eingabefehler)
  anwendung.wirtschaftsperiodeOeffnen(2026, 'Der Jahresbetrag wurde berichtigt.')
  anwendung.jahresbetragErhaltungsruecklageFestlegen(2026, 120000)
  anwendung.wirtschaftsperiodeAbschliessen(2026)

  assert.equal(
    posten(anwendung.jahresabrechnung(2026, 1), zufuehrungErhaltungsruecklage).betragCent,
    -100000,
  )
  assert.equal(
    posten(anwendung.jahresabrechnung(2026, 2), zufuehrungErhaltungsruecklage).betragCent,
    -120000,
  )
})

test('der Jahresbetrag der Erhaltungsrücklage kann vollständig mit festen Eurobeträgen verteilt werden', () => {
  const anwendung = frischeAnwendung()
  const teile = aufbau(anwendung)
  const [erste, zweite] = teile.einheiten

  anwendung.jahresbetragErhaltungsruecklageFestlegen(2026, 100000)
  anwendung.erhaltungsruecklageSchluesselFestlegen(2026, {
    typ: 'festeEurobetraege',
    festeEurobetraege: [
      { einheitId: erste, betragCent: -40000 },
      { einheitId: zweite, betragCent: -60000 },
    ],
  })

  const verteilung = anwendung.verteilung(2026)
  const zufuehrung = verteilung.posten.find((eintrag) => eintrag.bezeichnung === zufuehrungErhaltungsruecklage)
  assert.ok(zufuehrung !== undefined)
  assert.equal(zufuehrung.schluessel, 'festeEurobetraege')
  assert.deepEqual(zufuehrung.anteile.map((eintrag) => eintrag.betragCent), [-40000, -60000])
  assert.equal(zufuehrung.offenCent, 0)
  assert.equal(verteilung.vollstaendigkeit.vollstaendig, true)
})


test('der Jahresbetrag der Erhaltungsrücklage kann nach Verbrauch verteilt werden', () => {
  const anwendung = frischeAnwendung()
  const teile = aufbau(anwendung)
  const [erste, zweite] = teile.einheiten

  anwendung.jahresbetragErhaltungsruecklageFestlegen(2026, 100000)
  anwendung.erhaltungsruecklageSchluesselFestlegen(2026, {
    typ: 'verbrauch',
    verbrauch: {
      masseinheit: 'm³',
      dezimalstellen: 0,
      mengen: [
        { einheitId: erste, menge: '1' },
        { einheitId: zweite, menge: '3' },
      ],
    },
  })

  const verteilung = anwendung.verteilung(2026)
  const posten = verteilung.posten.find(
    (eintrag) => eintrag.bezeichnung === zufuehrungErhaltungsruecklage,
  )
  assert.ok(posten !== undefined)
  assert.equal(posten.schluessel, 'verbrauch')
  assert.equal(posten.verbrauch?.gesamtmenge, '4')
  assert.deepEqual(posten.anteile.map((anteil) => anteil.betragCent), [-25000, -75000])
  assert.equal(verteilung.vollstaendigkeit.vollstaendig, true)
})
