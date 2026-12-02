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
  })
  const versicherung = anwendung.kostenartAnlegen({ bezeichnung: 'Versicherung' })

  anwendung.wirtschaftsperiodeAnlegen(2026)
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

test('die Gesamtabrechnung trägt Fassungsnummer, Absender und alle Beträge', () => {
  const anwendung = frischeAnwendung()
  aufbau(anwendung)
  anwendung.wirtschaftsperiodeAbschliessen(2026)

  const dokument = anwendung.gesamtabrechnungDokument(2026)

  assert.match(dokument.html, /Fassung 1/)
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
  anwendung.wirtschaftsperiodeAbschliessen(2026)

  const dokument = anwendung.einzelabrechnungDokument(teile.vera, 2026)

  assert.match(dokument.html, /Vera Brandt/)
  assert.match(dokument.html, /Fassung 1/)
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
  anwendung.wirtschaftsperiodeAbschliessen(2026)

  const dokument = anwendung.einzelabrechnungDokument(teile.marlene, 2026)

  assert.match(dokument.html, /Kupfer &amp; Kupfer Grundbesitz/)
  assert.doesNotMatch(dokument.html, /Kupfer & Kupfer/)
})

test('eine offene Wirtschaftsperiode gibt kein Dokument her', () => {
  const anwendung = frischeAnwendung()
  const teile = aufbau(anwendung)

  for (const erzeugen of [
    () => anwendung.gesamtabrechnungDokument(2026),
    () => anwendung.einzelabrechnungDokument(teile.vera, 2026),
  ]) {
    assert.throws(erzeugen, (fehler: unknown) => fehler instanceof Eingabefehler)
  }
})

test('der Nachdruck einer älteren Fassung zeigt deren Zahlen mit den heutigen Kopfdaten', () => {
  const anwendung = frischeAnwendung()
  const teile = aufbau(anwendung)
  anwendung.wirtschaftsperiodeAbschliessen(2026)

  anwendung.wirtschaftsperiodeOeffnen(2026, 'Eine Rechnung war doppelt erfasst.')
  anwendung.buchungErfassen({
    jahr: 2026,
    datum: '2026-06-01',
    betragCent: -50000,
    bankkontoId: teile.giro,
    kostenartId: teile.versicherung,
    text: 'Nachtrag zur Gebäudeversicherung',
  })
  anwendung.wirtschaftsperiodeAbschliessen(2026)
  anwendung.stammdatenPflegen({
    ...beispielStammdaten,
    dokument: { ...beispielStammdaten.dokument, kopfzeile: 'Verwaltet von Hendrik Loos' },
  })

  const nachdruck = anwendung.gesamtabrechnungDokument(2026, 1)

  // Die Zahlen von damals: 1.000 € und nicht die 1.500 € der zweiten Fassung.
  assert.match(nachdruck.html, /Fassung 1/)
  assert.match(nachdruck.html, /1\.000,00/)
  assert.doesNotMatch(nachdruck.html, /1\.500,00/)
  // Die Kopfdaten von heute — sie sind Stammdaten und nicht Teil der Fassung
  // (ADR-0005).
  assert.match(nachdruck.html, /Verwaltet von Hendrik Loos/)
  assert.doesNotMatch(nachdruck.html, /Verwaltet von Vera Brandt/)
})

test('ohne Stammdaten der Gemeinschaft entsteht kein Dokument', () => {
  const anwendung = frischeAnwendung()
  anwendung.eigentuemerAnlegen(beispielEigentuemer)
  anwendung.wirtschaftsperiodeAnlegen(2026)
  anwendung.wirtschaftsperiodeAbschliessen(2026)

  assert.throws(
    () => anwendung.gesamtabrechnungDokument(2026),
    (fehler: unknown) => fehler instanceof Eingabefehler,
  )
})

test('wem in dieser Fassung keine Einheit gehört, für den entsteht keine Einzelabrechnung', () => {
  const anwendung = frischeAnwendung()
  const teile = aufbau(anwendung)
  const ohneEinheit = anwendung.eigentuemerAnlegen({
    name: 'Jonas Wittkopp',
    anschrift: { strasse: 'Wiesenweg 21', plz: '30974', ort: 'Wennigsen' },
  })
  anwendung.wirtschaftsperiodeAbschliessen(2026)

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
  anwendung.wirtschaftsperiodeAbschliessen(2026)

  t.assert.fileSnapshot(
    anwendung.gesamtabrechnungDokument(2026, undefined, '2026-09-18').html,
    schnappschuss('gesamtabrechnung'),
    alsHtml,
  )
})

test('die Gesamtabrechnung zeigt Jahresbestände samt Quelle getrennt von Bewegungen', () => {
  const anwendung = frischeAnwendung()
  const { giro } = aufbau(anwendung)
  const ruecklage = anwendung.bankkontoAnlegen({
    bezeichnung: 'Rücklagenkonto',
    zweck: 'erhaltungsruecklage',
  })
  anwendung.ruecklagenzufuehrungSchluesselFestlegen(2026, { typ: 'miteigentumsanteil' })
  anwendung.wirtschaftsperiodeAnlegen(2025)
  anwendung.jahreskontostaendeSpeichern(2025, [
    {
      bankkontoId: giro,
      anfangsbestandCent: 90000,
      anfangsbestandHerkunft: 'kontoauszug',
      endbestandCent: 100000,
    },
    {
      bankkontoId: ruecklage,
      anfangsbestandCent: null,
      anfangsbestandHerkunft: null,
      endbestandCent: 50000,
    },
  ])
  anwendung.jahreskontostaendeSpeichern(2026, [
    {
      bankkontoId: giro,
      anfangsbestandCent: 99900,
      anfangsbestandHerkunft: 'kontoauszug',
      endbestandCent: 123000,
    },
    {
      bankkontoId: ruecklage,
      anfangsbestandCent: 50000,
      anfangsbestandHerkunft: 'vorjahresendstand',
      endbestandCent: 55000,
    },
  ])
  anwendung.wirtschaftsperiodeAbschliessen(2026)

  const html = anwendung.gesamtabrechnungDokument(2026).html
  assert.match(html, /Jahresbestände je Bankkonto 2026/)
  assert.match(html, /Endbestand laut Kontoauszug/)
  assert.match(html, /Übernommen aus dem Vorjahresendstand 2025/)
  assert.match(html, /Abweichung zum Vorjahresendstand: -1,00/)
  assert.match(html, /Aus Bewegungen berechnetes Vermögen/)
})

test('die Einzelabrechnung sieht aus wie festgelegt', (t) => {
  const anwendung = frischeAnwendung()
  const teile = aufbau(anwendung)
  anwendung.wirtschaftsperiodeAbschliessen(2026)

  t.assert.fileSnapshot(
    anwendung.einzelabrechnungDokument(teile.vera, 2026, undefined, '2026-09-18').html,
    schnappschuss('einzelabrechnung'),
    alsHtml,
  )
})

test('jedes Dokument der Gemeinschaft trägt Ort und Drucktag ausgeschrieben', () => {
  const anwendung = frischeAnwendung()
  const teile = aufbau(anwendung)
  anwendung.wirtschaftsperiodeAbschliessen(2026)

  for (const dokument of [
    anwendung.gesamtabrechnungDokument(2026, undefined, '2026-09-08'),
    anwendung.einzelabrechnungDokument(teile.vera, 2026, undefined, '2026-09-08'),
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
