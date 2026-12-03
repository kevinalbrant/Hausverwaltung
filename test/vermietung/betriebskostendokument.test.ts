import assert from 'node:assert/strict'
import { DatabaseSync } from 'node:sqlite'
import { join } from 'node:path'
import test from 'node:test'

import type { GemeinschaftAnwendung } from '../../src/gemeinschaft/anwendung.ts'
import {
  Eingabefehler,
  type MietverhaeltnisEingabe,
  type VermietungAnwendung,
} from '../../src/vermietung/anwendung.ts'
import {
  beispielBankkonto,
  beispielStammdaten,
  frischeKontexte,
  legeAchtEinheitenAn,
} from '../hilfen/anwendung.ts'

/**
 * Das Dokument, das der vermietende Eigentümer an seinen Mieter weitergibt.
 *
 * Gerechnet wird wie in `betriebskostenabrechnung.test.ts` mit dem Schlüssel
 * `einheitenzahl` und 7.300 € je Kostenart: 912,50 € auf jede der acht
 * Einheiten und damit 2,50 € je Tag eines Jahres mit 365 Tagen. Geprüft wird
 * hier nicht die Rechnung, sondern was von ihr auf dem Blatt steht.
 */

/** Ein Mietverhältnis für Tests, die eines brauchen, aber keines prüfen. */
const beispielmietverhaeltnis = (einheitId: number): MietverhaeltnisEingabe => ({
  einheitId,
  mieter: {
    name: 'Katrin Uhlig',
    anschrift: { strasse: 'Lindenstraße 7', plz: '30159', ort: 'Hannover' },
  },
  beginn: '2026-01-01',
  ende: null,
  personenzahl: 2,
  betriebskostenvorauszahlungMonatlichCent: 9000,
  heizkostenvorauszahlungMonatlichCent: 6500,
  kaltmieteMonatlichCent: 78000,
})

type Bestand = {
  readonly gemeinschaft: GemeinschaftAnwendung
  readonly vermietung: VermietungAnwendung
  readonly einheitId: number
  readonly bankkontoId: number
  readonly datenbankpfad: string
}

/** Acht Einheiten, eine Periode, ein Konto — der Aufbau jedes Tests. */
function bestand(): Bestand {
  const { gemeinschaft, vermietung, datenbankpfad } = frischeKontexte()
  gemeinschaft.stammdatenPflegen(beispielStammdaten)
  const einheiten = legeAchtEinheitenAn(gemeinschaft)
  gemeinschaft.wirtschaftsperiodeAnlegen(2026)

  return {
    gemeinschaft,
    vermietung,
    einheitId: einheiten[0] ?? 0,
    bankkontoId: gemeinschaft.bankkontoAnlegen(beispielBankkonto),
    datenbankpfad,
  }
}

/** Zwei umlagefähige Kostenarten zu je 7.300 € und der Abschluss der Periode. */
function buchenUndAbschliessen({ gemeinschaft, bankkontoId }: Bestand): void {
  for (const bezeichnung of ['Gartenpflege', 'Sach- und Haftpflichtversicherung', 'Verwaltungskosten']) {
    const kostenartId = gemeinschaft.kostenartAnlegen({ bezeichnung })
    gemeinschaft.umlageschluesselFestlegen(2026, kostenartId, { typ: 'einheitenzahl' })
    gemeinschaft.buchungErfassen({
      jahr: 2026,
      datum: '2026-06-15',
      betragCent: -730000,
      bankkontoId,
      kostenartId,
      text: bezeichnung,
    })
  }

  gemeinschaft.wirtschaftsperiodeAbschliessen(2026)
}

/** Ein ganzes Jahr vermietet, mit erfasstem Heizkostenbetrag — der Regelfall. */
function ganzesJahr(aufbau: Bestand, betragCent = 84000): number {
  const id = aufbau.vermietung.mietverhaeltnisAnlegen(beispielmietverhaeltnis(aufbau.einheitId))
  buchenUndAbschliessen(aufbau)
  aufbau.vermietung.heizkostenbetragErfassen({
    jahr: 2026,
    ziel: { art: 'mietverhaeltnis', mietverhaeltnisId: id },
    betragCent,
  })
  return id
}

test('ein gespeicherter älterer Stand ohne neue Felder bleibt nachdruckbar', () => {
  const aufbau = bestand()
  const id = ganzesJahr(aufbau)
  aufbau.vermietung.betriebskostenabrechnungDokument(id)

  const datenbank = new DatabaseSync(aufbau.datenbankpfad)
  try {
    const zeile = datenbank
      .prepare(
        'SELECT zahlen FROM betriebskosten_ausgabestand WHERE jahr = ? AND mietverhaeltnis_id = ? AND nummer = 1',
      )
      .get(2026, id)
    assert.ok(zeile)
    const alteZahlen = JSON.parse(String(zeile['zahlen'])) as Record<string, unknown>
    delete alteZahlen['klaerungsbedarf']
    delete alteZahlen['alteHeizkostenAusgewiesen']
    for (const position of alteZahlen['positionen'] as Record<string, unknown>[]) {
      delete position['verteilungsgrundlage']
    }
    datenbank
      .prepare(
        'UPDATE betriebskosten_ausgabestand SET zahlen = ? WHERE jahr = ? AND mietverhaeltnis_id = ? AND nummer = 1',
      )
      .run(JSON.stringify(alteZahlen), 2026, id)
  } finally {
    datenbank.close()
  }

  const nachdruck = aufbau.vermietung.betriebskostenabrechnungDokument(
    id,
    2026,
    '2026-10-01',
    1,
  )
  assert.match(nachdruck.html, /Übernommene alte Heizkosten/u)
  assert.match(nachdruck.html, /840,00/u)
  assert.match(nachdruck.html, /Hausgrundlage in diesem früheren Ausgabestand nicht gespeichert/u)
  assert.doesNotMatch(nachdruck.html, /Ausgangsbetrag des Hauspostens/u)
})

test('das Dokument nennt Mieter, Einheit und den abgerechneten Zeitraum', () => {
  const aufbau = bestand()
  const id = ganzesJahr(aufbau)

  const dokument = aufbau.vermietung.betriebskostenabrechnungDokument(id)

  assert.match(dokument.html, /Betriebskostenabrechnung 2026/)
  assert.match(dokument.html, /Katrin Uhlig/)
  assert.match(dokument.html, /Wohnung 1, Erdgeschoss links/)
  assert.match(dokument.html, /01\.01\.2026 bis 31\.12\.2026/)
  // Aus der Fassung und nicht aus einer zweiten Rechnung (ADR-0005): der
  // Vermerk sagt, welchen Stand der Mieter in der Hand hält.
  assert.match(dokument.html, /Fassung 1/)
  assert.match(dokument.html, /anbei erhalten Sie die Abrechnung über die Betriebskosten/)
})

test('das Dokument kommt vom Vermieter und nicht von der Gemeinschaft', () => {
  const aufbau = bestand()
  const id = ganzesJahr(aufbau)

  const dokument = aufbau.vermietung.betriebskostenabrechnungDokument(id)

  // Absender ist der Eigentümer der Einheit: zu der Gemeinschaft steht ein
  // Mieter in keinem Verhältnis, und ein Brief von ihr behauptete eines.
  assert.match(dokument.html, /Vera Brandt/)
  assert.doesNotMatch(dokument.html, /Wohnungseigentümergemeinschaft/)
  // Kopfzeile und Fußzeile stammen trotzdem aus den Stammdaten — erzeugt hat
  // das Blatt die verwaltende Person.
  assert.match(dokument.html, /Selbstverwaltung ohne Verwalter/)
})

test('je Position stehen Betrag der Einheit, Maßstab und Mieteranteil', () => {
  const aufbau = bestand()
  const id = aufbau.vermietung.mietverhaeltnisAnlegen({
    ...beispielmietverhaeltnis(aufbau.einheitId),
    beginn: '2026-04-01',
  })
  buchenUndAbschliessen(aufbau)
  aufbau.vermietung.heizkostenbetragErfassen({
    jahr: 2026,
    ziel: { art: 'mietverhaeltnis', mietverhaeltnisId: id },
    betragCent: 63000,
  })

  const dokument = aufbau.vermietung.betriebskostenabrechnungDokument(id)

  assert.match(dokument.html, /Gartenpflege/)
  // 912,50 € auf die Einheit, davon 275 von 365 Tagen: 687,50 €.
  assert.match(dokument.html, /912,50/)
  assert.match(dokument.html, /275 von 365 Tagen/)
  assert.match(dokument.html, /687,50/)
  // Der Maßstab hat zwei Teile: der Umlageschlüssel sagt, wie der Betrag auf
  // die Wohnung kam, die Tage, wie er von dort zu diesem Mieter kam.
  assert.match(dokument.html, /Einheitenzahl/)
  // Was nicht umlagefähig ist, steht nicht darauf — auch nicht mit null Euro.
  assert.doesNotMatch(dokument.html, /Verwaltungskosten/)
})

test('Hausgrundlage, eingefrorener Gemeinschaftsschlüssel und Mietmaßstab stehen je Position im Dokument', () => {
  const aufbau = bestand()
  const { gemeinschaft, vermietung, einheitId, bankkontoId } = aufbau
  const id = vermietung.mietverhaeltnisAnlegen({
    ...beispielmietverhaeltnis(einheitId),
    beginn: '2026-04-01',
    ende: '2026-06-30',
  })
  const versicherung = gemeinschaft.kostenartAnlegen({
    bezeichnung: 'Gebäudeversicherung',
    umlagefaehig: true,
  })
  const hauswasser = gemeinschaft.kostenartAnlegen({
    bezeichnung: 'Hauswasser',
    umlagefaehig: true,
  })
  gemeinschaft.buchungErfassen({
    jahr: 2026,
    betragCent: -800000,
    bankkontoId,
    kostenartId: versicherung,
  })
  gemeinschaft.umlageschluesselFestlegen(2026, versicherung, { typ: 'miteigentumsanteil' })
  gemeinschaft.buchungErfassen({
    jahr: 2026,
    betragCent: -730000,
    bankkontoId,
    kostenartId: hauswasser,
  })
  gemeinschaft.umlageschluesselFestlegen(2026, hauswasser, { typ: 'einheitenzahl' })
  gemeinschaft.wirtschaftsperiodeAbschliessen(2026)

  const dokument = vermietung.betriebskostenabrechnungDokument(id)
  const zeilen = dokument.html.split('\n')
  const versicherungszeile = zeilen.find((zeile) => zeile.includes('Gebäudeversicherung')) ?? ''
  const wasserzeile = zeilen.find((zeile) => zeile.includes('Hauswasser')) ?? ''

  assert.match(dokument.html, /Ausgangsbetrag/u)
  assert.match(dokument.html, /Einheitsbetrag/u)
  assert.match(versicherungszeile, /8\.000,00/u)
  assert.match(versicherungszeile, /944,00/u)
  assert.match(versicherungszeile, /118 von 1\.000 MEA/u)
  assert.match(versicherungszeile, /91 von 365 Tagen/u)
  assert.match(wasserzeile, /7\.300,00/u)
  assert.match(wasserzeile, /1 von 8 Einheiten/u)
  assert.doesNotMatch(wasserzeile, /MEA|Miteigentumsanteil/u)
})

test('ein gespeicherter Stand bewahrt Hausbetrag und Schlüsselwerte nach einer neuen Gemeinschaftsfassung', () => {
  const aufbau = bestand()
  const { gemeinschaft, vermietung, einheitId, bankkontoId } = aufbau
  const id = vermietung.mietverhaeltnisAnlegen(beispielmietverhaeltnis(einheitId))
  const versicherung = gemeinschaft.kostenartAnlegen({
    bezeichnung: 'Gebäudeversicherung',
    umlagefaehig: true,
  })
  const buchungId = gemeinschaft.buchungErfassen({
    jahr: 2026,
    datum: '2026-06-15',
    betragCent: -800000,
    bankkontoId,
    kostenartId: versicherung,
  })
  gemeinschaft.umlageschluesselFestlegen(2026, versicherung, { typ: 'miteigentumsanteil' })
  gemeinschaft.wirtschaftsperiodeAbschliessen(2026)
  vermietung.betriebskostenabrechnungDokument(id)

  gemeinschaft.wirtschaftsperiodeOeffnen(2026, 'Versicherungssumme berichtigen.')
  gemeinschaft.buchungAendern(buchungId, {
    jahr: 2026,
    datum: '2026-06-15',
    betragCent: -900000,
    bankkontoId,
    kostenartId: versicherung,
  })
  gemeinschaft.umlageschluesselFestlegen(2026, versicherung, { typ: 'einheitenzahl' })
  gemeinschaft.wirtschaftsperiodeAbschliessen(2026)

  const aktuell = vermietung.betriebskostenabrechnungDokument(id)
  const nachdruck = vermietung.betriebskostenabrechnungDokument(
    id,
    2026,
    '2026-10-01',
    1,
  )
  const aktuelleZeile =
    aktuell.html.split('\n').find((zeile) => zeile.includes('Gebäudeversicherung')) ?? ''
  const alteZeile =
    nachdruck.html.split('\n').find((zeile) => zeile.includes('Gebäudeversicherung')) ?? ''

  assert.match(aktuelleZeile, /9\.000,00/u)
  assert.match(aktuelleZeile, /1 von 8 Einheiten/u)
  assert.doesNotMatch(aktuelleZeile, /118 von 1\.000 MEA/u)
  assert.match(nachdruck.html, /Ausgabestand 1/u)
  assert.match(alteZeile, /8\.000,00/u)
  assert.match(alteZeile, /944,00/u)
  assert.match(alteZeile, /118 von 1\.000 MEA/u)
  assert.doesNotMatch(alteZeile, /9\.000,00/u)
})

test('die Heizkosten stehen getrennt, Vorauszahlungen und Saldo schließen ab', () => {
  const aufbau = bestand()
  const id = ganzesJahr(aufbau)

  const dokument = aufbau.vermietung.betriebskostenabrechnungDokument(id)

  // Die Heizkosten tragen keinen Tagesmaßstab: sie kommen vom Ablesedienst.
  assert.match(dokument.html, /Heiz- und Warmwasserkosten/)
  assert.match(dokument.html, /Ablesedienst/)
  assert.match(dokument.html, /840,00/)

  // Zwei Kostenarten zu je 912,50 € sind 1.825,00 €; 12 × 90 € und 12 × 65 €
  // an Vorauszahlungen sind 1.080,00 € und 780,00 €. Bleiben 805,00 €.
  assert.match(dokument.html, /1\.825,00/)
  assert.match(dokument.html, /1\.080,00/)
  assert.match(dokument.html, /780,00/)
  // Mit geschütztem Leerzeichen vor dem Euro, wie die Formatierung es setzt.
  assert.match(dokument.html, /805,00\s€\sNachzahlung/u)
})

test('je Mietverhältnis entsteht ein eigenes Dokument mit dem eigenen Zeitraum', () => {
  const aufbau = bestand()
  const { vermietung, einheitId } = aufbau
  const vorlage = beispielmietverhaeltnis(einheitId)
  const vornutzer = vermietung.mietverhaeltnisAnlegen({ ...vorlage, ende: '2026-06-30' })
  const nachnutzer = vermietung.mietverhaeltnisAnlegen({
    ...vorlage,
    beginn: '2026-07-01',
    mieter: {
      name: 'Bernd Sasse',
      anschrift: { strasse: 'Lindenstraße 7', plz: '30159', ort: 'Hannover' },
    },
  })
  buchenUndAbschliessen(aufbau)
  for (const mietverhaeltnisId of [vornutzer, nachnutzer]) {
    vermietung.heizkostenbetragErfassen({
      jahr: 2026,
      ziel: { art: 'mietverhaeltnis', mietverhaeltnisId },
      betragCent: 42000,
    })
  }

  const vorne = vermietung.betriebskostenabrechnungDokument(vornutzer)
  const hinten = vermietung.betriebskostenabrechnungDokument(nachnutzer)

  assert.match(vorne.html, /01\.01\.2026 bis 30\.06\.2026/)
  assert.match(vorne.html, /181 von 365 Tagen/)
  assert.match(vorne.html, /452,50/)
  assert.doesNotMatch(vorne.html, /Bernd Sasse/)

  assert.match(hinten.html, /01\.07\.2026 bis 31\.12\.2026/)
  assert.match(hinten.html, /184 von 365 Tagen/)
  assert.match(hinten.html, /460,00/)
  assert.doesNotMatch(hinten.html, /Katrin Uhlig/)

  assert.notEqual(vorne.dateiname, hinten.dateiname)
})

test('ohne alten separaten Heizkostenbestand ist der allgemeine Kostenweg vollständig', () => {
  const aufbau = bestand()
  const id = aufbau.vermietung.mietverhaeltnisAnlegen(beispielmietverhaeltnis(aufbau.einheitId))
  buchenUndAbschliessen(aufbau)

  const abrechnung = aufbau.vermietung.betriebskostenabrechnung(id)
  assert.equal(abrechnung.heizkostenCent, 0)
  assert.equal(abrechnung.alteHeizkostenAusgewiesen, false)

  // Der gemeinsame Kostenweg deckt die Abrechnung ab. Ein gesonderter
  // Heizkostenbetrag ist nur für erhaltene alte Angaben relevant.
  const dokument = aufbau.vermietung.betriebskostenabrechnungDokument(id, undefined, '2026-09-18')
  assert.doesNotMatch(dokument.html, /Übernommene alte Heizkosten/)
  assert.equal(aufbau.vermietung.betriebskostenabrechnungen(2026).offeneHeizkosten, 0)
})

test('eine offene Periode und ein fremdes Mietverhältnis geben kein Dokument her', () => {
  const aufbau = bestand()
  const id = aufbau.vermietung.mietverhaeltnisAnlegen(beispielmietverhaeltnis(aufbau.einheitId))

  assert.throws(
    () => aufbau.vermietung.betriebskostenabrechnungDokument(id, 2026),
    (fehler: unknown) => fehler instanceof Eingabefehler,
  )

  buchenUndAbschliessen(aufbau)
  assert.throws(
    () => aufbau.vermietung.betriebskostenabrechnungDokument(id + 1000, 2026),
    (fehler: unknown) => fehler instanceof Eingabefehler,
  )
})

test('ohne Stammdaten der Gemeinschaft entsteht kein Dokument', () => {
  const { gemeinschaft, vermietung } = frischeKontexte()
  const einheiten = legeAchtEinheitenAn(gemeinschaft)
  gemeinschaft.wirtschaftsperiodeAnlegen(2026)
  const id = vermietung.mietverhaeltnisAnlegen(beispielmietverhaeltnis(einheiten[0] ?? 0))
  gemeinschaft.wirtschaftsperiodeAbschliessen(2026)
  vermietung.heizkostenbetragErfassen({
    jahr: 2026,
    ziel: { art: 'mietverhaeltnis', mietverhaeltnisId: id },
    betragCent: 84000,
  })

  assert.throws(
    () => vermietung.betriebskostenabrechnungDokument(id),
    (fehler: unknown) => fehler instanceof Eingabefehler,
  )
  assert.equal(vermietung.betriebskostenabrechnungen(2026).ausgabestaende.length, 0)
})

test('was aus den Stammdaten in das Dokument gerät, kommt dort als Text an', () => {
  const aufbau = bestand()
  const mietverhaeltnisId = aufbau.vermietung.mietverhaeltnisAnlegen({
    ...beispielmietverhaeltnis(aufbau.einheitId),
    mieter: {
      name: 'Kupfer & Kupfer Wohnen',
      anschrift: { strasse: 'Kurze Straße 12', plz: '30159', ort: 'Hannover' },
    },
  })
  buchenUndAbschliessen(aufbau)
  aufbau.vermietung.heizkostenbetragErfassen({
    jahr: 2026,
    ziel: { art: 'mietverhaeltnis', mietverhaeltnisId },
    betragCent: 84000,
  })

  const dokument = aufbau.vermietung.betriebskostenabrechnungDokument(mietverhaeltnisId)

  assert.match(dokument.html, /Kupfer &amp; Kupfer Wohnen/)
  assert.doesNotMatch(dokument.html, /Kupfer & Kupfer/)
})

/**
 * Der Schnappschuss des erzeugten HTML — wie bei den Dokumenten der
 * Gemeinschaft.
 *
 * Er wird nicht gelesen, um zu prüfen, ob eine Zahl stimmt; dafür stehen die
 * Tests darüber. Er sichert Beträge, Adressat und Zeitraum gegen eine
 * Layoutänderung ab, bevor sie in einem Brief steht, den ein Mieter bekommt.
 */
test('die Betriebskostenabrechnung sieht aus wie festgelegt', (t) => {
  const aufbau = bestand()
  const id = ganzesJahr(aufbau)

  t.assert.fileSnapshot(
    aufbau.vermietung.betriebskostenabrechnungDokument(id, undefined, '2026-09-18').html,
    join(import.meta.dirname, '..', 'schnappschuesse', 'betriebskostenabrechnung.html'),
    { serializers: [(wert: unknown) => String(wert)] },
  )
})

test('das Blatt unterscheidet die vereinbarte von der geleisteten Vorauszahlung', () => {
  const aufbau = bestand()
  const id = ganzesJahr(aufbau)

  // Ohne erfassten Wert trägt das Blatt die Rechnung mit, aus der die Zahl
  // folgt — der Mieter soll nachprüfen können, woher sie kommt.
  const vereinbart = aufbau.vermietung.betriebskostenabrechnungDokument(id).html
  assert.match(vereinbart, /Vereinbarte Vorauszahlungen auf die Betriebskosten/)
  assert.match(vereinbart, /12 × 90,00\s€/u)
  assert.doesNotMatch(vereinbart, /geleisteten Vorauszahlungen/)

  aufbau.vermietung.geleisteteVorauszahlungErfassen({
    jahr: 2026,
    mietverhaeltnisId: id,
    art: 'betriebskosten',
    betragCent: 8 * 9000,
  })

  // Mit erfasstem Wert nennt es die Zahl als geleistete und behauptet keine
  // Rechnung, die es nicht angestellt hat.
  const geleistet = aufbau.vermietung.betriebskostenabrechnungDokument(id).html
  assert.match(geleistet, /Ihre geleisteten Vorauszahlungen auf die Betriebskosten/)
  assert.doesNotMatch(geleistet, /Vereinbarte Vorauszahlungen auf die Betriebskosten/)
  // Die Heizkosten bleiben davon unberührt: erfasst wird je Art.
  assert.match(geleistet, /Vereinbarte Vorauszahlungen auf die Heizkosten/)
  // Ein Fehlbetrag steht nirgends als eigene Zeile.
  assert.doesNotMatch(geleistet, /Fehlbetrag|Rückstand/)
})

test('die Betriebskostenabrechnung mit erfasster Vorauszahlung sieht aus wie festgelegt', (t) => {
  const aufbau = bestand()
  const id = ganzesJahr(aufbau)
  aufbau.vermietung.geleisteteVorauszahlungErfassen({
    jahr: 2026,
    mietverhaeltnisId: id,
    art: 'betriebskosten',
    betragCent: 8 * 9000,
  })

  t.assert.fileSnapshot(
    aufbau.vermietung.betriebskostenabrechnungDokument(id, undefined, '2026-09-18').html,
    join(import.meta.dirname, '..', 'schnappschuesse', 'betriebskostenabrechnung-geleistet.html'),
    { serializers: [(wert: unknown) => String(wert)] },
  )
})

test('eine Gutschrift des Ablesedienstes sperrt das Dokument nicht', () => {
  const aufbau = bestand()
  const id = ganzesJahr(aufbau, -1200)

  // Ein negativer Betrag ist eine Angabe wie jede andere: anders als ein
  // fehlender lässt er das Blatt entstehen.
  const dokument = aufbau.vermietung.betriebskostenabrechnungDokument(id)

  assert.match(dokument.html, /Heiz- und Warmwasserkosten/)
  assert.match(dokument.html, /12,00\s€/u)
})

test('überschneidende Mietzeiträume bleiben als Entwurf sichtbar und blockieren endgültige Dokumente', () => {
  const aufbau = bestand()
  const vorlage = beispielmietverhaeltnis(aufbau.einheitId)
  const vorher = aufbau.vermietung.mietverhaeltnisAnlegen({
    ...vorlage,
    beginn: '2026-01-01',
    ende: '2026-06-30',
  })
  const nachher = aufbau.vermietung.mietverhaeltnisAnlegen({
    ...vorlage,
    mieter: {
      name: 'Bernd Sasse',
      anschrift: { strasse: 'Lindenstraße 7', plz: '30159', ort: 'Hannover' },
    },
    beginn: '2026-06-15',
    ende: null,
  })
  buchenUndAbschliessen(aufbau)
  for (const mietverhaeltnisId of [vorher, nachher]) {
    aufbau.vermietung.heizkostenbetragErfassen({
      jahr: 2026,
      ziel: { art: 'mietverhaeltnis', mietverhaeltnisId },
      betragCent: 42000,
    })
  }

  const entwurf = aufbau.vermietung.betriebskostenabrechnungen(2026)
  assert.equal(entwurf.abrechnungen.length, 2)
  assert.deepEqual(entwurf.ueberschneidungen, [
    { einheitId: aufbau.einheitId, mietverhaeltnisIds: [vorher, nachher], von: '2026-06-15', bis: '2026-06-30' },
  ])
  assert.throws(
    () => aufbau.vermietung.betriebskostenabrechnungDokument(vorher),
    (fehler: unknown) =>
      fehler instanceof Eingabefehler && /überschneiden/i.test(fehler.message),
  )
  assert.throws(
    () => aufbau.vermietung.betriebskostenabrechnungDokument(nachher),
    (fehler: unknown) =>
      fehler instanceof Eingabefehler && /überschneiden/i.test(fehler.message),
  )
})
