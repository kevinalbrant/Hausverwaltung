import assert from 'node:assert/strict'
import { join } from 'node:path'
import test from 'node:test'

import { Eingabefehler, type GemeinschaftAnwendung } from '../../src/gemeinschaft/anwendung.ts'
import { beispielStammdaten, frischeAnwendung } from '../hilfen/anwendung.ts'

/**
 * Zwei Eigentümer, drei Einheiten — und einer, dem zwei davon gehören: der
 * Wirtschaftsplan geht an den Eigentümer und nicht an die Einheit, und der Fall
 * mit mehreren ist der, an dem das auffällt.
 *
 * Die Miteigentumsanteile stehen 400 zu 400 zu 200, damit jeder Betrag im Blatt
 * im Kopf nachzurechnen ist. Marlenes Name trägt ein Kaufmanns-Und: was aus den
 * Stammdaten in das Dokument gerät, muss dort als Text ankommen.
 */
function aufbau(anwendung: GemeinschaftAnwendung) {
  anwendung.stammdatenPflegen(beispielStammdaten)

  const vera = anwendung.eigentuemerAnlegen({
    name: 'Vera Brandt',
    anschrift: { strasse: 'Lindenstraße 7', plz: '30159', ort: 'Hannover' },
  })
  const marlene = anwendung.eigentuemerAnlegen({
    name: 'Kupfer & Kupfer Grundbesitz',
    anschrift: { strasse: 'Kurze Straße 12', plz: '30159', ort: 'Hannover' },
  })

  const einheiten = [
    anwendung.einheitAnlegen({
      bezeichnung: 'Wohnung 1, Erdgeschoss links',
      miteigentumsanteil: 400,
      wohnflaecheQuadratdezimeter: 6840,
      eigentuemerId: vera,
    }),
    anwendung.einheitAnlegen({
      bezeichnung: 'Wohnung 2, Erdgeschoss rechts',
      miteigentumsanteil: 400,
      wohnflaecheQuadratdezimeter: 7650,
      eigentuemerId: marlene,
    }),
    anwendung.einheitAnlegen({
      bezeichnung: 'Wohnung 3, 1. Obergeschoss links',
      miteigentumsanteil: 200,
      wohnflaecheQuadratdezimeter: 5200,
      eigentuemerId: marlene,
    }),
  ]

  const versicherung = anwendung.kostenartAnlegen({ bezeichnung: 'Versicherung' })
  const hausreinigung = anwendung.kostenartAnlegen({ bezeichnung: 'Hausreinigung' })

  anwendung.wirtschaftsperiodeAnlegen(2027)
  anwendung.umlageschluesselFestlegen(2027, versicherung, { typ: 'miteigentumsanteil' })
  anwendung.umlageschluesselFestlegen(2027, hausreinigung, { typ: 'miteigentumsanteil' })
  anwendung.wirtschaftsplanFestlegen(2027, [
    { kostenartId: versicherung, betragCent: 100000 },
    { kostenartId: hausreinigung, betragCent: 50000 },
  ])
  anwendung.wirtschaftsplanEinheitswerteFestlegen(
    2027,
    einheiten.map((einheitId) => ({
      einheitId,
      bisherigerVorschussMonatlichCent: 0,
      ruecklagenMonatlichCent: 0,
    })),
  )

  return { vera, marlene, versicherung, hausreinigung }
}

test('der Wirtschaftsplan nennt seinen Adressaten und dessen Vorschüsse', () => {
  const anwendung = frischeAnwendung()
  const teile = aufbau(anwendung)

  const dokument = anwendung.wirtschaftsplanDokument(teile.vera, 2027)

  assert.match(dokument.html, /Wirtschaftsplan 2027/)
  assert.match(dokument.html, /Vera Brandt/)
  assert.match(dokument.html, /Wohnungseigentümergemeinschaft Lindenstraße 7/)
  assert.match(dokument.html, /anbei erhalten Sie den Wirtschaftsplan/)
  // Die geplanten Kosten der Gemeinschaft — ohne sie ließe sich der eigene
  // Vorschuss nicht nachrechnen.
  assert.match(dokument.html, /1\.500,00/)
  // Ihr Anteil: 400 von 1000, also 600 € im Jahr und 50 € im Monat.
  assert.match(dokument.html, /600,00/)
  assert.match(dokument.html, /Hausgeld-Vorschüsse geplant/)
  assert.match(dokument.html, /Neu monatlich/)
  assert.match(dokument.html, /50,00/)
  assert.doesNotMatch(dokument.html, /<p class="fassungsvermerk">|Fälligkeit:/)
})

test('der Wirtschaftsplan zeigt die Verbrauchsmenge der Einheit neben ihrem Betrag', () => {
  const anwendung = frischeAnwendung()
  const teile = aufbau(anwendung)
  const einheiten = anwendung.verteilung(2027).einheiten
  anwendung.umlageschluesselFestlegen(2027, teile.versicherung, {
    typ: 'verbrauch',
    verbrauch: {
      masseinheit: 'm³',
      dezimalstellen: 0,
      mengen: [50, 75, 75].map((menge, stelle) => ({
        einheitId: einheiten[stelle]!.id,
        menge: String(menge),
      })),
    },
  })
  anwendung.wirtschaftsplanFestlegen(2027, [
    { kostenartId: teile.versicherung, betragCent: 800000 },
  ])

  const dokument = anwendung.wirtschaftsplanDokument(teile.vera, 2027)

  assert.match(dokument.html, /Gesamtverbrauch: 200 m³/)
  assert.match(dokument.html, /Direktverbrauch der Einheit: 50 m³; Gesamtverbrauch: 200 m³/)
  assert.match(dokument.html, /2\.000,00/)
})

test('die Monatsrate mehrerer eigener Einheiten leitet sich aus ihrem Jahresgesamtvorschuss ab', () => {
  const anwendung = frischeAnwendung()
  const teile = aufbau(anwendung)
  anwendung.wirtschaftsplanFestlegen(2027, [
    { kostenartId: teile.versicherung, betragCent: 100007 },
    { kostenartId: teile.hausreinigung, betragCent: 0 },
  ])

  const dokument = anwendung.wirtschaftsplanDokument(teile.marlene, 2027)

  // Die beiden eigenen Jahresanteile summieren sich auf 600,04 €; ihr Zwölftel
  // ist 50,00 € auf volle Cent gerundet.
  assert.match(dokument.html, /600,04/)
  assert.match(dokument.html, /Neufestsetzung der Beträge/)
  assert.match(dokument.html, /50,00/)
})

test('der Wirtschaftsplan enthält keine Zahl eines anderen Eigentümers', () => {
  const anwendung = frischeAnwendung()
  const teile = aufbau(anwendung)

  const dokument = anwendung.wirtschaftsplanDokument(teile.vera, 2027)

  assert.doesNotMatch(dokument.html, /Kupfer/)
  assert.doesNotMatch(dokument.html, /Erdgeschoss rechts/)
  assert.doesNotMatch(dokument.html, /Obergeschoss/)
})

test('wem mehrere Einheiten gehören, bekommt ein Blatt mit einem Abschnitt je Einheit', () => {
  const anwendung = frischeAnwendung()
  const teile = aufbau(anwendung)

  const dokument = anwendung.wirtschaftsplanDokument(teile.marlene, 2027)

  assert.match(dokument.html, /Erdgeschoss rechts/)
  assert.match(dokument.html, /Obergeschoss links/)
  // 600 € und 300 € — und die 900 €, die er zusammen aufzubringen hat.
  assert.match(dokument.html, /600,00/)
  assert.match(dokument.html, /300,00/)
  assert.match(dokument.html, /900,00/)
  // Was aus den Stammdaten kommt, kommt als Text an und nicht als Auszeichnung.
  assert.match(dokument.html, /Kupfer &amp; Kupfer Grundbesitz/)
  assert.doesNotMatch(dokument.html, /Kupfer & Kupfer/)
})

test('der Wirtschaftsplan entsteht auch aus einer offenen Periode', () => {
  const anwendung = frischeAnwendung()
  const teile = aufbau(anwendung)

  // Anders als die Jahresabrechnung: ein Plan ist eine Vorausschau und wird
  // verschickt, bevor es etwas abzuschließen gäbe.
  assert.doesNotThrow(() => anwendung.wirtschaftsplanDokument(teile.vera, 2027))
})

test('ein unvollständiger Plan wird nicht ausgegeben und feste Eurobeträge bleiben direkt lesbar', () => {
  const anwendung = frischeAnwendung()
  const teile = aufbau(anwendung)
  const einheiten = anwendung.verteilung(2027).einheiten

  const festeEurobetraege = (letzter: number) =>
    anwendung.umlageschluesselFestlegen(2027, teile.versicherung, {
      typ: 'festeEurobetraege',
      festeEurobetraege: [
        { einheitId: einheiten[0]!.id, betragCent: 40000 },
        { einheitId: einheiten[1]!.id, betragCent: 40000 },
        { einheitId: einheiten[2]!.id, betragCent: letzter },
      ],
    })

  festeEurobetraege(10000)
  assert.equal(anwendung.wirtschaftsplan(2027).vollstaendigkeit.vollstaendig, false)
  assert.throws(
    () => anwendung.wirtschaftsplanDokument(teile.vera, 2027),
    (fehler: unknown) => fehler instanceof Eingabefehler,
  )

  festeEurobetraege(20000)
  assert.equal(anwendung.wirtschaftsplan(2027).vollstaendigkeit.vollstaendig, true)
  const dokument = anwendung.wirtschaftsplanDokument(teile.vera, 2027)
  assert.match(dokument.html, /Feste Eurobeträge/)
  assert.match(dokument.html, /400,00/)
})

test('ohne Stammdaten der Gemeinschaft entsteht kein Wirtschaftsplan', () => {
  const anwendung = frischeAnwendung()
  const vera = anwendung.eigentuemerAnlegen({
    name: 'Vera Brandt',
    anschrift: { strasse: 'Lindenstraße 7', plz: '30159', ort: 'Hannover' },
  })
  anwendung.einheitAnlegen({
    bezeichnung: 'Wohnung 1',
    miteigentumsanteil: 1000,
    wohnflaecheQuadratdezimeter: 6840,
    eigentuemerId: vera,
  })
  anwendung.wirtschaftsperiodeAnlegen(2027)

  assert.throws(
    () => anwendung.wirtschaftsplanDokument(vera, 2027),
    (fehler: unknown) => fehler instanceof Eingabefehler,
  )
})

test('wem keine Einheit gehört, für den entsteht kein Wirtschaftsplan', () => {
  const anwendung = frischeAnwendung()
  const teile = aufbau(anwendung)
  const ohneEinheit = anwendung.eigentuemerAnlegen({
    name: 'Jonas Wittkopp',
    anschrift: { strasse: 'Wiesenweg 21', plz: '30974', ort: 'Wennigsen' },
  })

  assert.throws(
    () => anwendung.wirtschaftsplanDokument(ohneEinheit, 2027),
    (fehler: unknown) => fehler instanceof Eingabefehler,
  )
  assert.throws(
    () => anwendung.wirtschaftsplanDokument(teile.vera + 10000, 2027),
    (fehler: unknown) => fehler instanceof Eingabefehler,
  )
})

test('ohne angelegte Periode entsteht kein Wirtschaftsplan', () => {
  const anwendung = frischeAnwendung()
  anwendung.stammdatenPflegen(beispielStammdaten)
  const vera = anwendung.eigentuemerAnlegen({
    name: 'Vera Brandt',
    anschrift: { strasse: 'Lindenstraße 7', plz: '30159', ort: 'Hannover' },
  })

  assert.throws(
    () => anwendung.wirtschaftsplanDokument(vera),
    (fehler: unknown) => fehler instanceof Eingabefehler,
  )
})

/**
 * Der Schnappschuss des erzeugten HTML — dasselbe Gegengewicht wie bei der
 * Jahresabrechnung: eine Änderung am Layout wird sichtbar, bevor sie in einem
 * Brief steht, den acht Eigentümer bekommen.
 */
test('der Wirtschaftsplan sieht aus wie festgelegt', (t) => {
  const anwendung = frischeAnwendung()
  const teile = aufbau(anwendung)

  t.assert.fileSnapshot(
    anwendung.wirtschaftsplanDokument(teile.marlene, 2027, '2026-09-18').html,
    join(import.meta.dirname, '..', 'schnappschuesse', 'wirtschaftsplan.html'),
    { serializers: [(wert: unknown) => String(wert)] },
  )
})
