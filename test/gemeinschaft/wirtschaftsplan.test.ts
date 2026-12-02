import assert from 'node:assert/strict'
import test from 'node:test'

import {
  Eingabefehler,
  gemeinschaftAnwendung,
  type GemeinschaftAnwendung,
  type Rueckstandszeile,
} from '../../src/gemeinschaft/anwendung.ts'
import {
  beispielBankkonto,
  beispielEigentuemer,
  frischeAnwendung,
  frischeDatenbankdatei,
} from '../hilfen/anwendung.ts'

/**
 * Zwei Eigentümer, zwei Einheiten, zwei Kostenarten — und Miteigentumsanteile
 * von 400 zu 600, damit jeder geplante Vorschuss im Kopf nachzurechnen ist.
 *
 * Die Wohnflächen stehen bewusst in einem anderen Verhältnis (2:3 wäre 400/600,
 * hier ist es 1:1): so zeigt jeder Test, der einen anderen Schlüssel wählt,
 * auch, dass er gewirkt hat.
 */
function aufbau(anwendung: GemeinschaftAnwendung) {
  const vera = anwendung.eigentuemerAnlegen(beispielEigentuemer)
  const marlene = anwendung.eigentuemerAnlegen({
    name: 'Marlene Kupfer',
    anschrift: { strasse: 'Kurze Straße 12', plz: '30159', ort: 'Hannover' },
  })

  const wohnung1 = anwendung.einheitAnlegen({
    bezeichnung: 'Wohnung 1, Erdgeschoss links',
    miteigentumsanteil: 400,
    wohnflaecheQuadratdezimeter: 7000,
    eigentuemerId: vera,
  })
  const wohnung2 = anwendung.einheitAnlegen({
    bezeichnung: 'Wohnung 2, Erdgeschoss rechts',
    miteigentumsanteil: 600,
    wohnflaecheQuadratdezimeter: 7000,
    eigentuemerId: marlene,
  })

  const versicherung = anwendung.kostenartAnlegen({ bezeichnung: 'Versicherung' })
  const hausreinigung = anwendung.kostenartAnlegen({ bezeichnung: 'Hausreinigung' })
  const giro = anwendung.bankkontoAnlegen(beispielBankkonto)

  anwendung.wirtschaftsperiodeAnlegen(2027)
  anwendung.umlageschluesselFestlegen(2027, versicherung, { typ: 'miteigentumsanteil' })
  anwendung.umlageschluesselFestlegen(2027, hausreinigung, { typ: 'miteigentumsanteil' })

  return { vera, marlene, wohnung1, wohnung2, versicherung, hausreinigung, giro }
}

/** Was ein Eigentümer nach dem Plan aufzubringen hat und was von ihm kam. */
function zeile(
  anwendung: GemeinschaftAnwendung,
  jahr: number,
  eigentuemerId: number,
): Rueckstandszeile {
  const gefunden = anwendung
    .wirtschaftsplan(jahr)
    .jeEigentuemer.find((kandidat) => kandidat.eigentuemer.id === eigentuemerId)
  assert.ok(gefunden !== undefined, `Eigentümer ${eigentuemerId} fehlt im Wirtschaftsplan`)
  return gefunden
}

/** Was eine Einheit nach dem Plan aufzubringen hat. */
function vorschussCent(
  anwendung: GemeinschaftAnwendung,
  jahr: number,
  einheitId: number,
): number {
  const gefunden = anwendung
    .wirtschaftsplan(jahr)
    .jeEinheit.find((kandidat) => kandidat.einheit.id === einheitId)
  assert.ok(gefunden !== undefined, `Einheit ${einheitId} fehlt im Wirtschaftsplan`)
  return gefunden.vorschussCent
}

test('geplante Kosten sind je Kostenart und Periode erfass- und änderbar', () => {
  const anwendung = frischeAnwendung()
  const { versicherung, hausreinigung } = aufbau(anwendung)

  anwendung.wirtschaftsplanFestlegen(2027, [
    { kostenartId: versicherung, betragCent: 120000 },
    { kostenartId: hausreinigung, betragCent: 80000 },
  ])
  assert.equal(anwendung.wirtschaftsplan(2027).kostenCent, 200000)

  // Was mitkommt, ersetzt den bisherigen Plan vollständig: er wird als Liste
  // gepflegt und nicht als Folge von Einzeländerungen.
  anwendung.wirtschaftsplanFestlegen(2027, [{ kostenartId: versicherung, betragCent: 150000 }])

  const plan = anwendung.wirtschaftsplan(2027)
  assert.equal(plan.kostenCent, 150000)
  assert.deepEqual(
    plan.posten.map((posten) => [posten.bezeichnung, posten.betragCent]),
    [
      ['Versicherung', 150000],
      ['Hausreinigung', 0],
    ],
  )
})

test('der Vorschuss je Einheit folgt den Umlageschlüsseln derselben Periode', () => {
  const anwendung = frischeAnwendung()
  const teile = aufbau(anwendung)

  // Die Hausreinigung nach Wohnfläche — beide Einheiten sind gleich groß und
  // tragen deshalb die Hälfte, obwohl ihre Miteigentumsanteile 400 zu 600
  // stehen.
  anwendung.umlageschluesselFestlegen(2027, teile.hausreinigung, { typ: 'wohnflaeche' })
  anwendung.wirtschaftsplanFestlegen(2027, [
    { kostenartId: teile.versicherung, betragCent: 100000 },
    { kostenartId: teile.hausreinigung, betragCent: 100000 },
  ])

  // 400 € aus der Versicherung plus 500 € aus der Hausreinigung.
  assert.equal(vorschussCent(anwendung, 2027, teile.wohnung1), 90000)
  assert.equal(vorschussCent(anwendung, 2027, teile.wohnung2), 110000)

  // Und der Schlüssel steht am Posten, damit nachvollziehbar bleibt, woher die
  // Zahlen kommen.
  assert.deepEqual(
    anwendung.wirtschaftsplan(2027).posten.map((posten) => posten.schluessel),
    ['miteigentumsanteil', 'wohnflaeche'],
  )
})

test('ein später geänderter Umlageschlüssel verschiebt auch den Plan', () => {
  const anwendung = frischeAnwendung()
  const teile = aufbau(anwendung)

  anwendung.wirtschaftsplanFestlegen(2027, [
    { kostenartId: teile.versicherung, betragCent: 100000 },
  ])
  assert.equal(vorschussCent(anwendung, 2027, teile.wohnung1), 40000)

  // Der Plan speichert keine Anteile, sondern rechnet sie — sonst liefen
  // Planung und Abrechnung mit der ersten Schlüsseländerung auseinander.
  anwendung.umlageschluesselFestlegen(2027, teile.versicherung, { typ: 'einheitenzahl' })
  assert.equal(vorschussCent(anwendung, 2027, teile.wohnung1), 50000)
})

test('die Summe der Vorschüsse trifft die Summe der geplanten Kosten auf den Cent', () => {
  const anwendung = frischeAnwendung()
  const teile = aufbau(anwendung)

  // Ein Betrag, der sich nicht glatt teilen lässt: 1.000,01 € auf 400 zu 600.
  anwendung.wirtschaftsplanFestlegen(2027, [
    { kostenartId: teile.versicherung, betragCent: 100001 },
    { kostenartId: teile.hausreinigung, betragCent: 33333 },
  ])

  const plan = anwendung.wirtschaftsplan(2027)
  const summe = plan.jeEinheit.reduce((bisher, eintrag) => bisher + eintrag.vorschussCent, 0)

  assert.equal(plan.kostenCent, 133334)
  assert.equal(summe, 133334)
  assert.equal(plan.verteiltCent, 133334)
})

test('ein Posten ohne Gewicht bleibt sichtbar unverteilt stehen', () => {
  const anwendung = frischeAnwendung()
  const teile = aufbau(anwendung)

  // Nach Personenzahl, ohne dass eine Person erfasst wäre: es gibt nichts,
  // wonach verteilt werden könnte.
  anwendung.umlageschluesselFestlegen(2027, teile.hausreinigung, { typ: 'personenzahl' })
  anwendung.wirtschaftsplanFestlegen(2027, [
    { kostenartId: teile.versicherung, betragCent: 100000 },
    { kostenartId: teile.hausreinigung, betragCent: 60000 },
  ])

  const plan = anwendung.wirtschaftsplan(2027)
  assert.equal(plan.kostenCent, 160000)
  assert.equal(plan.verteiltCent, 100000)
  assert.deepEqual(
    plan.posten.map((posten) => posten.verteilbar),
    [true, false],
  )
})

test('die Übersicht stellt je Eigentümer den Plan den Zahlungseingängen gegenüber', () => {
  const anwendung = frischeAnwendung()
  const teile = aufbau(anwendung)

  anwendung.wirtschaftsplanFestlegen(2027, [
    { kostenartId: teile.versicherung, betragCent: 100000 },
  ])
  anwendung.vorschussErfassen({
    zuordnungsjahr: 2027,
    datum: '2027-01-05',
    betragCent: 30000,
    eigentuemerId: teile.vera,
    bankkontoId: teile.giro,
  })
  anwendung.vorschussErfassen({
    zuordnungsjahr: 2027,
    datum: '2027-02-05',
    betragCent: 10000,
    eigentuemerId: teile.vera,
    bankkontoId: teile.giro,
  })
  anwendung.vorschussErfassen({
    zuordnungsjahr: 2027,
    datum: '2027-01-05',
    betragCent: 50000,
    eigentuemerId: teile.marlene,
    bankkontoId: teile.giro,
  })

  // Vera hat ihre 400 € in zwei Raten vollständig gezahlt; Marlene fehlen 100 €
  // an ihren 600 €, und genau das ist die Auskunft, um derentwillen diese
  // Aufstellung gelesen wird.
  const vera = zeile(anwendung, 2027, teile.vera)
  assert.deepEqual(
    { geplantCent: vera.geplantCent, gezahltCent: vera.gezahltCent, differenzCent: vera.differenzCent },
    { geplantCent: 40000, gezahltCent: 40000, differenzCent: 0 },
  )

  const marlene = zeile(anwendung, 2027, teile.marlene)
  assert.deepEqual(
    {
      geplantCent: marlene.geplantCent,
      gezahltCent: marlene.gezahltCent,
      differenzCent: marlene.differenzCent,
    },
    { geplantCent: 60000, gezahltCent: 50000, differenzCent: -10000 },
  )
})

test('der Rückstand ist während der laufenden Periode abrufbar', () => {
  const anwendung = frischeAnwendung()
  const teile = aufbau(anwendung)

  anwendung.wirtschaftsplanFestlegen(2027, [
    { kostenartId: teile.versicherung, betragCent: 120000 },
  ])

  // Nichts ist abgeschlossen, nichts ist gebucht — und die Auskunft steht
  // trotzdem: sie ist die eine, die nicht bis zum Jahresende warten darf.
  const plan = anwendung.wirtschaftsplan(2027)
  assert.equal(plan.abgeschlossen, false)
  assert.deepEqual(
    plan.jeEigentuemer.map((eintrag) => eintrag.differenzCent),
    [-48000, -72000],
  )

  anwendung.vorschussErfassen({
    zuordnungsjahr: 2027,
    datum: '2027-03-01',
    betragCent: 48000,
    eigentuemerId: teile.vera,
    bankkontoId: teile.giro,
  })
  assert.equal(zeile(anwendung, 2027, teile.vera).differenzCent, 0)
})

test('ein Eigentümer ohne Einheit fällt mit seiner Zahlung auf', () => {
  const anwendung = frischeAnwendung()
  const teile = aufbau(anwendung)
  const ohneEinheit = anwendung.eigentuemerAnlegen({
    name: 'Jonas Wittkopp',
    anschrift: { strasse: 'Wiesenweg 21', plz: '30974', ort: 'Wennigsen' },
  })

  anwendung.wirtschaftsplanFestlegen(2027, [
    { kostenartId: teile.versicherung, betragCent: 100000 },
  ])
  anwendung.vorschussErfassen({
    zuordnungsjahr: 2027,
    datum: '2027-01-05',
    betragCent: 5000,
    eigentuemerId: ohneEinheit,
    bankkontoId: teile.giro,
  })

  // Eingegangenes Geld, dem kein Plan gegenübersteht, ist ein Fehler in den
  // Stammdaten und soll auffallen, statt aus der Aufstellung zu verschwinden.
  const jonas = zeile(anwendung, 2027, ohneEinheit)
  assert.deepEqual(
    {
      geplantCent: jonas.geplantCent,
      gezahltCent: jonas.gezahltCent,
      differenzCent: jonas.differenzCent,
    },
    { geplantCent: 0, gezahltCent: 5000, differenzCent: 5000 },
  )
})

test('ein noch nicht befüllter Wirtschaftsplan behauptet nicht fälschlich „keine Einheit"', () => {
  const anwendung = frischeAnwendung()
  const teile = aufbau(anwendung)

  // Kein wirtschaftsplanFestlegen: geplante Kosten sind 0 € für alle
  // Kostenarten, damit auch der geplante Vorschuss jedes Eigentümers 0 Cent
  // beträgt — obwohl beide eine Einheit besitzen.
  anwendung.vorschussErfassen({
    zuordnungsjahr: 2027,
    datum: '2027-01-05',
    betragCent: 10000,
    eigentuemerId: teile.vera,
    bankkontoId: teile.giro,
  })

  assert.equal(zeile(anwendung, 2027, teile.vera).hatEinheit, true)
  assert.equal(zeile(anwendung, 2027, teile.marlene).hatEinheit, true)
})

test('ein Eigentümer ohne Einheit trägt hatEinheit: false', () => {
  const anwendung = frischeAnwendung()
  const teile = aufbau(anwendung)
  const ohneEinheit = anwendung.eigentuemerAnlegen({
    name: 'Jonas Wittkopp',
    anschrift: { strasse: 'Wiesenweg 21', plz: '30974', ort: 'Wennigsen' },
  })

  anwendung.wirtschaftsplanFestlegen(2027, [
    { kostenartId: teile.versicherung, betragCent: 100000 },
  ])
  anwendung.vorschussErfassen({
    zuordnungsjahr: 2027,
    datum: '2027-01-05',
    betragCent: 5000,
    eigentuemerId: ohneEinheit,
    bankkontoId: teile.giro,
  })

  assert.equal(zeile(anwendung, 2027, ohneEinheit).hatEinheit, false)
})

test('wer seine Einheit im Lauf der Periode verkauft, trägt für diese Periode hatEinheit: false', () => {
  const anwendung = frischeAnwendung()
  const teile = aufbau(anwendung)
  const kaeufer = anwendung.eigentuemerAnlegen({
    name: 'Jonas Wittkopp',
    anschrift: { strasse: 'Wiesenweg 21', plz: '30974', ort: 'Wennigsen' },
  })

  anwendung.wirtschaftsplanFestlegen(2027, [
    { kostenartId: teile.versicherung, betragCent: 100000 },
  ])
  anwendung.vorschussErfassen({
    zuordnungsjahr: 2027,
    datum: '2027-01-05',
    betragCent: 10000,
    eigentuemerId: teile.vera,
    bankkontoId: teile.giro,
  })
  anwendung.eigentuemerwechselErfassen({
    einheitId: teile.wohnung1,
    eigentuemerId: kaeufer,
    ab: '2027-07-01',
  })

  // Zum Ende der Periode gehört wohnung1 dem Käufer — der Plan der Periode
  // gehört ihm, nicht mehr Vera, die vor dem Verkauf gezahlt hat.
  const vera = zeile(anwendung, 2027, teile.vera)
  assert.equal(vera.hatEinheit, false)
  assert.equal(vera.gezahltCent, 10000)
})

test('der Plan gilt für seine Periode und keine andere', () => {
  const anwendung = frischeAnwendung()
  const teile = aufbau(anwendung)
  anwendung.wirtschaftsperiodeAnlegen(2028)

  anwendung.wirtschaftsplanFestlegen(2027, [
    { kostenartId: teile.versicherung, betragCent: 100000 },
  ])
  anwendung.wirtschaftsplanFestlegen(2028, [
    { kostenartId: teile.versicherung, betragCent: 130000 },
  ])

  assert.equal(anwendung.wirtschaftsplan(2027).kostenCent, 100000)
  assert.equal(anwendung.wirtschaftsplan(2028).kostenCent, 130000)
})

test('ohne Jahresangabe zeigt der Plan die jüngste Periode', () => {
  const anwendung = frischeAnwendung()
  const teile = aufbau(anwendung)
  anwendung.wirtschaftsperiodeAnlegen(2028)

  anwendung.wirtschaftsplanFestlegen(2028, [
    { kostenartId: teile.versicherung, betragCent: 130000 },
  ])

  const plan = anwendung.wirtschaftsplan()
  assert.equal(plan.jahr, 2028)
  assert.deepEqual(plan.jahre, [2028, 2027])
  assert.equal(plan.kostenCent, 130000)
})

test('ohne angelegte Periode bleibt der Plan leer, statt zu scheitern', () => {
  const anwendung = frischeAnwendung()
  anwendung.eigentuemerAnlegen(beispielEigentuemer)

  const plan = anwendung.wirtschaftsplan()
  assert.equal(plan.jahr, null)
  assert.deepEqual(plan.jahre, [])
  assert.equal(plan.kostenCent, 0)
  assert.deepEqual(plan.posten, [])
  assert.deepEqual(plan.jeEinheit, [])
  assert.deepEqual(plan.jeEigentuemer, [])
})

test('eine abgeschlossene Periode nimmt keinen geänderten Plan mehr an', () => {
  const anwendung = frischeAnwendung()
  const teile = aufbau(anwendung)

  anwendung.wirtschaftsplanFestlegen(2027, [
    { kostenartId: teile.versicherung, betragCent: 100000 },
  ])
  anwendung.wirtschaftsperiodeAbschliessen(2027)

  assert.throws(
    () =>
      anwendung.wirtschaftsplanFestlegen(2027, [
        { kostenartId: teile.versicherung, betragCent: 200000 },
      ]),
    (fehler: unknown) => fehler instanceof Eingabefehler,
  )

  // Gelesen wird er weiter — und zeigt, dass nichts angekommen ist.
  const plan = anwendung.wirtschaftsplan(2027)
  assert.equal(plan.kostenCent, 100000)
  assert.equal(plan.abgeschlossen, true)
})

test('unbrauchbare Angaben werden abgewiesen', () => {
  const anwendung = frischeAnwendung()
  const teile = aufbau(anwendung)

  for (const eingabe of [
    // Ein geplanter Betrag sagt, was aufzubringen ist — er trägt kein
    // Vorzeichen.
    [{ kostenartId: teile.versicherung, betragCent: -100000 }],
    // Cent sind ganze Zahlen; Nachkommastellen sind ein Vertipper.
    [{ kostenartId: teile.versicherung, betragCent: 1000.5 }],
    // Eine Kostenart, die es nicht gibt.
    [{ kostenartId: 999, betragCent: 100000 }],
  ]) {
    assert.throws(
      () => anwendung.wirtschaftsplanFestlegen(2027, eingabe),
      (fehler: unknown) => fehler instanceof Eingabefehler,
    )
  }

  assert.throws(
    () => anwendung.wirtschaftsplan(2019),
    (fehler: unknown) => fehler instanceof Eingabefehler,
  )
  // Nach einer abgewiesenen Eingabe steht der Plan da, wo er stand.
  assert.equal(anwendung.wirtschaftsplan(2027).kostenCent, 0)
})

test('ein erfasster Plan überdauert einen Neustart', () => {
  const datei = frischeDatenbankdatei()

  const vorher = gemeinschaftAnwendung(datei)
  const teile = aufbau(vorher)
  vorher.wirtschaftsplanFestlegen(2027, [{ kostenartId: teile.versicherung, betragCent: 100000 }])
  vorher.schliessen()

  const nachher = gemeinschaftAnwendung(datei)
  try {
    assert.equal(nachher.wirtschaftsplan(2027).kostenCent, 100000)
  } finally {
    nachher.schliessen()
  }
})

test('der Rückstand lässt Erstattungen aus, der Zahlungssaldo zählt sie', () => {
  const anwendung = frischeAnwendung()
  const teile = aufbau(anwendung)

  anwendung.wirtschaftsplanFestlegen(2027, [
    { kostenartId: teile.versicherung, betragCent: 100000 },
  ])

  // Vera bekommt im März das Guthaben des Vorjahres zurück und zahlt danach
  // ihre vollen 400 € — versäumt hat sie damit nichts.
  anwendung.vorschussErfassen({
    zuordnungsjahr: 2027,
    datum: '2027-03-01',
    betragCent: -15000,
    eigentuemerId: teile.vera,
    bankkontoId: teile.giro,
  })
  anwendung.vorschussErfassen({
    zuordnungsjahr: 2027,
    datum: '2027-04-01',
    betragCent: 40000,
    eigentuemerId: teile.vera,
    bankkontoId: teile.giro,
  })

  assert.deepEqual(
    {
      geplantCent: zeile(anwendung, 2027, teile.vera).geplantCent,
      gezahltCent: zeile(anwendung, 2027, teile.vera).gezahltCent,
      differenzCent: zeile(anwendung, 2027, teile.vera).differenzCent,
    },
    { geplantCent: 40000, gezahltCent: 40000, differenzCent: 0 },
  )

  // Die Vorschussübersicht zählt dagegen beide Richtungen — sie ist die
  // Grundlage des Zahlungssaldos und darf nichts auslassen.
  assert.equal(anwendung.vorschuesse(2027).summeCent, 25000)
})
