import assert from 'node:assert/strict'
import { join } from 'node:path'
import { DatabaseSync } from 'node:sqlite'
import test from 'node:test'

import {
  Eingabefehler,
  gemeinschaftAnwendung,
  type GemeinschaftAnwendung,
} from '../../src/gemeinschaft/anwendung.ts'
import {
  beispielEigentuemer,
  beispielStammdaten,
  frischeAnwendung,
  frischeDatenbankdatei,
} from '../hilfen/anwendung.ts'

/**
 * Zwei Eigentümer, zwei Einheiten, ein Kostenposten von 1.000 € — nach
 * Miteigentumsanteilen 400 zu 600 verteilt, damit jeder Betrag im Dokument im
 * Kopf nachzurechnen ist und jeder von ihnen genau einem Eigentümer gehört.
 *
 * Marlenes Name trägt ein Kaufmanns-Und: was aus den Stammdaten in das Dokument
 * gerät, muss dort als Text ankommen und nicht als Auszeichnung.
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
      miteigentumsanteil: 600,
      wohnflaecheQuadratdezimeter: 7650,
      eigentuemerId: marlene,
    }),
  ] as const

  const giro = anwendung.bankkontoAnlegen({
    bezeichnung: 'Girokonto Bewirtschaftung',
    zweck: 'bewirtschaftung',
    anfangsbestandCent: 0,
    anfangsjahr: 2026,
  })
  const versicherung = anwendung.kostenartAnlegen({ bezeichnung: 'Versicherung' })

  anwendung.wirtschaftsperiodeAnlegen(2026)
  anwendung.wirtschaftsplanPlanwerteFestlegen(2026, {
    einheitswerte: einheiten.map((einheitId) => ({
      einheitId,
      bisherigerVorschussMonatlichCent: 0,
    })),
    ruecklagenGesamtCent: 0,
  })
  anwendung.umlageschluesselFestlegen(2026, versicherung, { typ: 'miteigentumsanteil' })
  anwendung.buchungErfassen({
    jahr: 2026,
    datum: '2026-03-01',
    betragCent: -100000,
    bankkontoId: giro,
    kostenartId: versicherung,
    text: 'Gebäudeversicherung 2026',
  })
  anwendung.vorschussErfassen({
    zuordnungsjahr: 2026,
    datum: '2026-01-05',
    betragCent: 30000,
    eigentuemerId: vera,
    bankkontoId: giro,
  })

  return { vera, marlene, einheiten, giro, versicherung }
}

test('die Gesamtabrechnung verwendet aktuelle Zahlen, Absender und alle Beträge', () => {
  const anwendung = frischeAnwendung()
  aufbau(anwendung)

  const dokument = anwendung.gesamtabrechnungDokument(2026)

  assert.doesNotMatch(dokument.html, /Fassung \d/)
  assert.match(dokument.html, /Wohnungseigentümergemeinschaft Lindenstraße 7/)
  assert.match(dokument.html, /Verwaltet von Vera Brandt/)
  // Die Gesamtsumme und die Anteile beider Einheiten stehen darin — es ist das
  // Blatt, das alle nebeneinanderlegt.
  assert.match(dokument.html, /1\.000,00/)
  assert.match(dokument.html, /400,00/)
  assert.match(dokument.html, /600,00/)
})

test('die Einzelabrechnung nennt ihren Adressaten und keine Zahl eines anderen Eigentümers', () => {
  const anwendung = frischeAnwendung()
  const teile = aufbau(anwendung)

  const dokument = anwendung.einzelabrechnungDokument(teile.vera, 2026)

  assert.match(dokument.html, /Vera Brandt/)
  assert.doesNotMatch(dokument.html, /Fassung \d/)
  assert.match(dokument.html, /anbei erhalten Sie die Abrechnung/)
  // Ihr Kostenanteil, ihr Vorschuss, ihre Nachzahlung: 400 − 300 = 100 €.
  assert.match(dokument.html, /400,00/)
  assert.match(dokument.html, /300,00/)
  assert.match(dokument.html, /100,00/)

  // Der andere Eigentümer kommt darin nicht vor — weder mit Namen noch mit
  // seinen 600 €, und auch nicht mit seiner Einheit.
  assert.doesNotMatch(dokument.html, /Kupfer/)
  assert.doesNotMatch(dokument.html, /600,00/)
  assert.doesNotMatch(dokument.html, /Erdgeschoss rechts/)
})

test('was aus den Stammdaten in das Dokument gerät, kommt dort als Text an', () => {
  const anwendung = frischeAnwendung()
  const teile = aufbau(anwendung)

  const dokument = anwendung.einzelabrechnungDokument(teile.marlene, 2026)

  assert.match(dokument.html, /Kupfer &amp; Kupfer Grundbesitz/)
  assert.doesNotMatch(dokument.html, /Kupfer & Kupfer/)
})

test('eine angelegte Wirtschaftsperiode kann jederzeit als Dokument ausgegeben werden', () => {
  const anwendung = frischeAnwendung()
  const teile = aufbau(anwendung)

  for (const erzeugen of [
    () => anwendung.gesamtabrechnungDokument(2026),
    () => anwendung.einzelabrechnungDokument(teile.vera, 2026),
  ]) {
    assert.doesNotThrow(erzeugen)
  }
})

test('ein erneuter Druck zeigt korrigierte Zahlen und aktuelle Kopfdaten', () => {
  const anwendung = frischeAnwendung()
  const teile = aufbau(anwendung)

  anwendung.umlageschluesselFestlegen(2026, teile.versicherung, { typ: 'wohnflaeche' })
  anwendung.buchungErfassen({
    jahr: 2026,
    datum: '2026-06-01',
    betragCent: -50000,
    bankkontoId: teile.giro,
    kostenartId: teile.versicherung,
    text: 'Nachtrag zur Gebäudeversicherung',
  })
  anwendung.stammdatenPflegen({
    ...beispielStammdaten,
    dokument: { ...beispielStammdaten.dokument, kopfzeile: 'Verwaltet von Hendrik Loos' },
  })

  const nachdruck = anwendung.gesamtabrechnungDokument(2026)

  assert.doesNotMatch(nachdruck.html, /Fassung \d/)
  assert.match(nachdruck.html, /1\.500,00/)
  assert.match(nachdruck.html, /68,40 m² von/)
  assert.match(nachdruck.html, /Verwaltet von Hendrik Loos/)
  assert.doesNotMatch(nachdruck.html, /Verwaltet von Vera Brandt/)
})

test('ohne Stammdaten der Gemeinschaft entsteht kein Dokument', () => {
  const anwendung = frischeAnwendung()
  anwendung.eigentuemerAnlegen(beispielEigentuemer)
  anwendung.wirtschaftsperiodeAnlegen(2026)

  assert.throws(
    () => anwendung.gesamtabrechnungDokument(2026),
    (fehler: unknown) => fehler instanceof Eingabefehler,
  )
})

test('vorhandene alte Fassungen ersetzen die live berechneten Dokumentzahlen nicht', () => {
  const datei = frischeDatenbankdatei()
  const anwendung = gemeinschaftAnwendung(datei)
  aufbau(anwendung)
  anwendung.stammdatenPflegen(beispielStammdaten)

  const datenbank = new DatabaseSync(datei)
  datenbank
    .prepare('INSERT INTO fassung (jahr, nummer, abgeschlossen_am, zahlen) VALUES (?, ?, ?, ?)')
    .run(2026, 1, '2026-12-31T12:00:00.000Z', JSON.stringify({ kostenCent: -999999 }))
  datenbank.close()

  try {
    const html = anwendung.gesamtabrechnungDokument(2026).html
    assert.match(html, /1\.000,00/)
    assert.doesNotMatch(html, /9\.999,99/)
    assert.doesNotMatch(html, /Fassung \d/)
  } finally {
    anwendung.schliessen()
  }
})

test('wem in dieser Periode keine Einheit gehört, für den entsteht keine Einzelabrechnung', () => {
  const anwendung = frischeAnwendung()
  const teile = aufbau(anwendung)
  const ohneEinheit = anwendung.eigentuemerAnlegen({
    name: 'Jonas Wittkopp',
    anschrift: { strasse: 'Wiesenweg 21', plz: '30974', ort: 'Wennigsen' },
  })

  assert.throws(
    () => anwendung.einzelabrechnungDokument(ohneEinheit, 2026),
    (fehler: unknown) => fehler instanceof Eingabefehler,
  )
  assert.throws(
    () => anwendung.einzelabrechnungDokument(teile.vera + 10000, 2026),
    (fehler: unknown) => fehler instanceof Eingabefehler,
  )
})

/**
 * Je Dokumenttyp ein Schnappschuss des erzeugten HTML.
 *
 * Er wird nicht gelesen, um zu prüfen, ob eine Zahl stimmt — dafür stehen die
 * Tests darüber. Er ist das Gegengewicht dazu: eine Änderung am Layout wird
 * sichtbar, bevor sie in einem Brief steht, den acht Eigentümer bekommen. Als
 * Datei und nicht als eingebettete Zeichenkette, damit sie sich im Browser
 * ansehen lässt.
 */
const schnappschuss = (name: string) =>
  join(import.meta.dirname, '..', 'schnappschuesse', `${name}.html`)

/** Das HTML unverändert und nicht als Zeichenkette in Anführungszeichen. */
const alsHtml = { serializers: [(wert: unknown) => String(wert)] }

test('die Gesamtabrechnung sieht aus wie festgelegt', (t) => {
  const anwendung = frischeAnwendung()
  aufbau(anwendung)

  t.assert.fileSnapshot(
    anwendung.gesamtabrechnungDokument(2026, '2026-09-18').html,
    schnappschuss('gesamtabrechnung'),
    alsHtml,
  )
})

test('die Gesamtabrechnung zeigt Jahresbestände samt Quelle getrennt von Bewegungen', () => {
  const anwendung = frischeAnwendung()
  const { giro } = aufbau(anwendung)
  anwendung.bankkontoAendern(giro, {
    bezeichnung: 'Girokonto Bewirtschaftung',
    zweck: 'bewirtschaftung',
    anfangsbestandCent: 90000,
    anfangsjahr: 2025,
  })
  anwendung.bankkontoAnlegen({
    bezeichnung: 'Rücklagenkonto',
    zweck: 'erhaltungsruecklage',
    anfangsbestandCent: 50000,
    anfangsjahr: 2026,
  })
  anwendung.erhaltungsruecklageSchluesselFestlegen(2026, { typ: 'miteigentumsanteil' })
  anwendung.wirtschaftsperiodeAnlegen(2025)

  const html = anwendung.gesamtabrechnungDokument(2026).html
  assert.match(html, /Jahresbestände je Bankkonto 2026/)
  assert.match(html, /Übernommen aus dem Vorjahresendstand 2025/)
  assert.match(html, /Berechneter Endbestand/)
  assert.match(html, /Aus Bewegungen berechnetes Vermögen/)
})

test('gemischte Schlüssel bleiben positionsbezogen nachvollziehbar und die Einzelabrechnung zeigt nur eigene Schlüsselwerte', () => {
  const anwendung = frischeAnwendung()
  const teile = aufbau(anwendung)
  const einheiten = anwendung.verteilung(2026).einheiten
  const wasser = anwendung.kostenartAnlegen({ bezeichnung: 'Kaltwasser' })
  const hausreinigung = anwendung.kostenartAnlegen({ bezeichnung: 'Hausreinigung' })

  anwendung.umlageschluesselFestlegen(2026, wasser, {
    typ: 'verbrauch',
    verbrauch: {
      masseinheit: 'm³',
      dezimalstellen: 0,
      mengen: [12, 18].map((menge, stelle) => ({
        einheitId: einheiten[stelle]!.id,
        menge: String(menge),
      })),
    },
  })
  anwendung.buchungErfassen({
    jahr: 2026,
    datum: '2026-04-01',
    betragCent: -60000,
    bankkontoId: teile.giro,
    kostenartId: wasser,
    text: 'Wasserverbrauch',
  })

  anwendung.umlageschluesselFestlegen(2026, hausreinigung, {
    typ: 'festeEurobetraege',
    festeEurobetraege: [
      { einheitId: einheiten[0]!.id, betragCent: -20000 },
      { einheitId: einheiten[1]!.id, betragCent: -30000 },
    ],
  })
  anwendung.buchungErfassen({
    jahr: 2026,
    datum: '2026-05-01',
    betragCent: -50000,
    bankkontoId: teile.giro,
    kostenartId: hausreinigung,
    text: 'Hausreinigung',
  })

  const gesamt = anwendung.gesamtabrechnungDokument(2026).html
  assert.match(gesamt, /Ausgangsbetrag -1\.000,00/)
  assert.match(gesamt, /400 von 1\.000 MEA/)
  assert.match(gesamt, /Direktverbrauch der Einheit: 12 m³; Gesamtverbrauch: 30 m³/)
  assert.match(gesamt, /Feste Zuordnung: -200,00/)
  assert.doesNotMatch(gesamt, /<th[^>]*>MEA<\/th>/)

  const einzel = anwendung.einzelabrechnungDokument(teile.vera, 2026).html
  assert.match(einzel, /400 von 1\.000 MEA/)
  assert.match(einzel, /Direktverbrauch der Einheit: 12 m³; Gesamtverbrauch: 30 m³/)
  assert.match(einzel, /Feste Zuordnung: -200,00/)
  assert.doesNotMatch(einzel, /Wohnung 2, Erdgeschoss rechts/)
  assert.doesNotMatch(einzel, /Direktverbrauch der Einheit: 18 m³/)
  assert.doesNotMatch(einzel, /Feste Zuordnung: -300,00/)
})

test('die Einzelabrechnung sieht aus wie festgelegt', (t) => {
  const anwendung = frischeAnwendung()
  const teile = aufbau(anwendung)

  t.assert.fileSnapshot(
    anwendung.einzelabrechnungDokument(teile.vera, 2026, '2026-09-18').html,
    schnappschuss('einzelabrechnung'),
    alsHtml,
  )
})

test('jedes Dokument der Gemeinschaft trägt Ort und Drucktag ausgeschrieben', () => {
  const anwendung = frischeAnwendung()
  const teile = aufbau(anwendung)

  for (const dokument of [
    anwendung.gesamtabrechnungDokument(2026, '2026-09-08'),
    anwendung.einzelabrechnungDokument(teile.vera, 2026, '2026-09-08'),
    anwendung.wirtschaftsplanDokument(teile.vera, 2026, '2026-09-08'),
  ]) {
    assert.match(dokument.html, /<p class="drucktag">Hannover, 8\. September 2026<\/p>/)
  }
})

test('ohne Drucktag gilt heute, und ohne Ort steht der Tag allein', () => {
  const datei = frischeDatenbankdatei()
  const anwendung = gemeinschaftAnwendung(datei)
  const teile = aufbau(anwendung)

  // Der eine Test, der an der Anwendungsschnittstelle vorbeigreift: ein Ort
  // lässt sich über sie nicht mehr leer anlegen, seit die Anschrift zur
  // Pflichtangabe wurde. Ein Bestand von vor dieser Änderung soll trotzdem
  // lesbar bleiben.
  const roh = new DatabaseSync(datei)
  roh.prepare("UPDATE gemeinschaft SET ort = ''").run()
  roh.close()

  const html = anwendung.wirtschaftsplanDokument(teile.vera, 2026).html
  assert.match(html, /<p class="drucktag">\d{1,2}\. [A-Zä]\p{L}+ \d{4}<\/p>/u)
  anwendung.schliessen()
})
