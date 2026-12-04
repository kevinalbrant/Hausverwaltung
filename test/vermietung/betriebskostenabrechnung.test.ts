import assert from 'node:assert/strict'
import test from 'node:test'

import type { GemeinschaftAnwendung } from '../../src/gemeinschaft/anwendung.ts'
import {
  Eingabefehler,
  type Betriebskostenabrechnung,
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
 * Die Betriebskostenabrechnung an Seam B — gegen die echte Gemeinschaft und
 * nicht gegen eine Attrappe: die Kaskadierung vom Einheitsbetrag zum
 * Mieteranteil ist genau das, was geprüft werden soll.
 *
 * Gerechnet wird durchweg mit dem Schlüssel `einheitenzahl` und einem Betrag,
 * der auf acht Einheiten und dann auf 365 Tage glatt aufgeht: 7.300 € ergeben
 * 912,50 € je Einheit und damit 2,50 € je Tag. Was die Verteilung an
 * Restcent-Zuteilung leistet, prüft ein eigener Test mit dem
 * Miteigentumsanteil.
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
  readonly einheiten: readonly number[]
  readonly einheitId: number
  readonly bankkontoId: number
}

/** Acht Einheiten, eine Periode, ein Konto — der Aufbau jedes Tests. */
function bestand(jahr = 2026): Bestand {
  const { gemeinschaft, vermietung } = frischeKontexte()
  gemeinschaft.stammdatenPflegen(beispielStammdaten)
  const einheiten = legeAchtEinheitenAn(gemeinschaft)
  gemeinschaft.wirtschaftsperiodeAnlegen(jahr)

  return {
    gemeinschaft,
    vermietung,
    einheiten,
    einheitId: einheiten[0] ?? 0,
    bankkontoId: gemeinschaft.bankkontoAnlegen(beispielBankkonto),
  }
}

/** Der Anteil des Mieters an einer Kostenart. */
function position(abrechnung: Betriebskostenabrechnung, bezeichnung: string): number | null | undefined {
  return abrechnung.positionen.find((eintrag) => eintrag.bezeichnung === bezeichnung)?.betragCent
}

/** Eine umlagefähige Verbrauchskostenart mit einer eingefrorenen Grundmenge je Einheit. */
function verbrauchskostenart(aufbau: Bestand, mengen: readonly string[]): number {
  const { gemeinschaft, einheiten, bankkontoId } = aufbau
  if (mengen.length !== einheiten.length) throw new Error('Für jede Einheit braucht es eine Grundmenge.')
  const kostenartId = gemeinschaft.kostenartAnlegen({
    bezeichnung: 'Gartenwasser',
    umlagefaehig: true,
  })
  gemeinschaft.buchungErfassen({
    jahr: 2026,
    betragCent: -10000,
    bankkontoId,
    kostenartId,
  })
  gemeinschaft.umlageschluesselFestlegen(2026, kostenartId, {
    typ: 'verbrauch',
    verbrauch: {
      masseinheit: 'm³',
      dezimalstellen: 0,
      mengen: einheiten.map((einheitId, stelle) => ({
        einheitId,
        menge: mengen[stelle] ?? '0',
      })),
    },
  })
  return kostenartId
}

test('der Mieteranteil leitet sich aus dem Einheitsbetrag ab und nicht aus der Gesamtsumme', () => {
  const aufbau = bestand()
  const { gemeinschaft, vermietung, einheitId } = aufbau
  const id = vermietung.mietverhaeltnisAnlegen(beispielmietverhaeltnis(einheitId))
  buchenUndAbschliessen(aufbau)

  const abrechnung = vermietung.betriebskostenabrechnung(id)

  // Die Gemeinschaft hat 7.300 € auf acht Einheiten verteilt; die Einheit trägt
  // 912,50 €, und weil sie das ganze Jahr vermietet war, trägt der Mieter alles.
  const gartenpflege = abrechnung.positionen.find((zeile) => zeile.bezeichnung === 'Gartenpflege')
  assert.equal(gartenpflege?.einheitsbetragCent, -91250)
  assert.equal(gartenpflege?.betragCent, -91250)
  // Der Umlageschlüssel kommt mit dem Einheitsbetrag herüber: er ist der eine
  // Teil des Maßstabs, den die Abrechnung ausweisen muss — wonach die
  // Gemeinschaft verteilt hat, bevor die Zeit ins Spiel kam.
  assert.equal(gartenpflege?.schluessel, 'einheitenzahl')
  assert.equal(abrechnung.jahr, 2026)
  assert.equal(abrechnung.fassung, 1)
  assert.equal(abrechnung.einheit.id, einheitId)
  assert.equal(abrechnung.mietverhaeltnis.mieter.name, 'Katrin Uhlig')
  assert.deepEqual(
    [abrechnung.mietverhaeltnis.nutzungszeitraum.von, abrechnung.mietverhaeltnis.nutzungszeitraum.bis],
    ['2026-01-01', '2026-12-31'],
  )

  // Dieselbe Zahl steht in der Einzelabrechnung der Gemeinschaft: die beiden
  // Abrechnungen lassen sich gegeneinander prüfen, weil sie kaskadiert sind.
  const einzelabrechnung = gemeinschaft
    .jahresabrechnung(2026)
    .einzelabrechnungen.find((zeile) => zeile.einheit.id === einheitId)
  const anteil = einzelabrechnung?.anteile.find((zeile) => zeile.bezeichnung === 'Gartenpflege')
  assert.equal(anteil?.betragCent, gartenpflege?.einheitsbetragCent)
})

test('die Vermietung liest eingefrorene Verbrauchsmenge und Maßeinheit der Gemeinschaft', () => {
  const aufbau = bestand()
  const { gemeinschaft, vermietung, einheiten, einheitId, bankkontoId } = aufbau
  gemeinschaft.stammdatenPflegen(beispielStammdaten)
  const id = vermietung.mietverhaeltnisAnlegen(beispielmietverhaeltnis(einheitId))
  const wasser = gemeinschaft.kostenartAnlegen({
    bezeichnung: 'Gartenwasser',
    umlagefaehig: true,
  })
  gemeinschaft.buchungErfassen({
    jahr: 2026,
    betragCent: -800000,
    bankkontoId,
    kostenartId: wasser,
  })
  gemeinschaft.umlageschluesselFestlegen(2026, wasser, {
    typ: 'verbrauch',
    verbrauch: {
      masseinheit: 'm³',
      dezimalstellen: 0,
      mengen: [50, 75, 75, 0, 0, 0, 0, 0].map((menge, stelle) => ({
        einheitId: einheiten[stelle] ?? 0,
        menge: String(menge),
      })),
    },
  })
  vermietung.heizkostenbetragErfassen({
    jahr: 2026,
    ziel: { art: 'mietverhaeltnis', mietverhaeltnisId: id },
    betragCent: 0,
  })
  gemeinschaft.wirtschaftsperiodeAbschliessen(2026)

  const abrechnung = vermietung.betriebskostenabrechnung(id)
  const gartenwasser = abrechnung.positionen.find((position) => position.bezeichnung === 'Gartenwasser')
  assert.deepEqual(gartenwasser?.verbrauch, {
    masseinheit: 'm³',
    dezimalstellen: 0,
    menge: '50',
    gesamtmenge: '200',
  })
  assert.equal(gartenwasser?.schluessel, 'verbrauch')
  assert.equal(gartenwasser?.verbrauchsNutzung?.menge, '50')
  assert.equal(gartenwasser?.verbrauchsNutzung?.jahresmenge, '50')
  assert.equal(
    vermietung
      .verbrauchsaufteilungen(2026)
      .jeEinheit.find((zeile) => zeile.einheit.id === einheitId)
      ?.positionen[0]?.nutzungen[0]?.herkunft,
    'jahresmenge',
  )

  const dokument = vermietung.betriebskostenabrechnungDokument(id)
  assert.match(dokument.html, /Direktverbrauch der Einheit: 50 m³; Gesamtverbrauch: 200 m³/)
  assert.match(dokument.html, /keine Zählerstände oder vollständige externe Heizkostenberechnung/)
})

test('direkte Verbrauchsmengen verteilen den eingefrorenen Einheitsbetrag centgenau weiter', () => {
  const aufbau = bestand()
  const { gemeinschaft, vermietung, einheiten, einheitId, bankkontoId } = aufbau
  const vorlage = beispielmietverhaeltnis(einheitId)
  const vornutzer = vermietung.mietverhaeltnisAnlegen({ ...vorlage, ende: '2026-06-30' })
  const nachnutzer = vermietung.mietverhaeltnisAnlegen({ ...vorlage, beginn: '2026-07-01' })
  const wasser = gemeinschaft.kostenartAnlegen({ bezeichnung: 'Gartenwasser', umlagefaehig: true })
  gemeinschaft.buchungErfassen({
    jahr: 2026,
    betragCent: -10001,
    bankkontoId,
    kostenartId: wasser,
  })
  gemeinschaft.umlageschluesselFestlegen(2026, wasser, {
    typ: 'verbrauch',
    verbrauch: {
      masseinheit: 'm³',
      dezimalstellen: 1,
      mengen: [100, 0, 0, 0, 0, 0, 0, 0].map((menge, stelle) => ({
        einheitId: einheiten[stelle] ?? 0,
        menge: String(menge),
      })),
    },
  })
  const heizkostenZiele = [vornutzer, nachnutzer].map((mietverhaeltnisId) => ({
    art: 'mietverhaeltnis' as const,
    mietverhaeltnisId,
  }))
  heizkostenZiele.forEach((ziel) =>
    vermietung.heizkostenbetragErfassen({ jahr: 2026, ziel, betragCent: 0 }),
  )
  gemeinschaft.wirtschaftsperiodeAbschliessen(2026)
  const gemeinschaftsstand = gemeinschaft.jahresabrechnung(2026)

  vermietung.verbrauchsmengenFestlegen({
    jahr: 2026,
    kostenartId: wasser,
    einheitId,
    mengen: [
      { ziel: heizkostenZiele[0]!, menge: '30' },
      { ziel: heizkostenZiele[1]!, menge: '70' },
    ],
  })

  const vorne = vermietung.betriebskostenabrechnung(vornutzer)
  const hinten = vermietung.betriebskostenabrechnung(nachnutzer)
  const vorderePosition = vorne.positionen.find((zeile) => zeile.bezeichnung === 'Gartenwasser')
  const hinterePosition = hinten.positionen.find((zeile) => zeile.bezeichnung === 'Gartenwasser')

  assert.equal(vorderePosition?.einheitsbetragCent, -10001)
  assert.equal(vorderePosition?.betragCent, -3000)
  assert.equal(hinterePosition?.betragCent, -7001)
  assert.deepEqual(
    [
      vorderePosition?.verbrauchsNutzung?.menge,
      hinterePosition?.verbrauchsNutzung?.menge,
    ],
    ['30,0', '70,0'],
  )
  assert.equal((vorderePosition?.betragCent ?? 0) + (hinterePosition?.betragCent ?? 0), -10001)
  assert.deepEqual(gemeinschaft.jahresabrechnung(2026), gemeinschaftsstand)

  const dokument = vermietung.betriebskostenabrechnungDokument(vornutzer)
  assert.match(
    dokument.html,
    /Direktverbrauch dieser Nutzung: 30,0 m³; Summe der Nutzungsmengen: 100,0 m³; Jahresverbrauch der Einheit: 100,0 m³/,
  )
  assert.match(vermietung.betriebskostenabrechnungDokument(vornutzer).html, /Ausgabestand 1/)

  vermietung.verbrauchsmengenFestlegen({
    jahr: 2026,
    kostenartId: wasser,
    einheitId,
    mengen: [
      { ziel: heizkostenZiele[0]!, menge: '25' },
      { ziel: heizkostenZiele[1]!, menge: '75' },
    ],
  })
  const geaendert = vermietung.betriebskostenabrechnungDokument(vornutzer)
  const nachdruck = vermietung.betriebskostenabrechnungDokument(
    vornutzer,
    2026,
    '2026-09-18',
    1,
  )

  assert.match(geaendert.html, /Ausgabestand 2/)
  assert.match(geaendert.html, /Direktverbrauch dieser Nutzung: 25,0 m³/)
  assert.match(geaendert.html, /25,00\s€/u)
  assert.match(nachdruck.html, /Ausgabestand 1/)
  assert.match(nachdruck.html, /Direktverbrauch dieser Nutzung: 30,0 m³/)
  assert.match(nachdruck.html, /30,00\s€/u)
  assert.deepEqual(
    vermietung
      .betriebskostenabrechnungen(2026)
      .ausgabestaende.filter((stand) => stand.mietverhaeltnisId === vornutzer)
      .map((stand) => [stand.nummer, stand.fassung]),
    [
      [2, 1],
      [1, 1],
    ],
  )
})

test('die Eigentümernutzung trägt ihre direkt verbrauchte Menge mit', () => {
  const aufbau = bestand()
  const { gemeinschaft, vermietung, einheitId } = aufbau
  const mietverhaeltnisId = vermietung.mietverhaeltnisAnlegen({
    ...beispielmietverhaeltnis(einheitId),
    ende: '2026-06-30',
  })
  const wasser = verbrauchskostenart(aufbau, ['100', '0', '0', '0', '0', '0', '0', '0'])
  vermietung.heizkostenbetragErfassen({
    jahr: 2026,
    ziel: { art: 'mietverhaeltnis', mietverhaeltnisId },
    betragCent: 0,
  })
  gemeinschaft.wirtschaftsperiodeAbschliessen(2026)
  assert.equal(gemeinschaft.jahresabrechnung(2026).abgeschlossen, true)

  const aufteilung = vermietung.verbrauchsmengenFestlegen({
    jahr: 2026,
    kostenartId: wasser,
    einheitId,
    mengen: [
      { ziel: { art: 'mietverhaeltnis', mietverhaeltnisId }, menge: '30' },
      { ziel: { art: 'einheit', einheitId }, menge: '70' },
    ],
  })

  const anteil = position(
    vermietung.betriebskostenabrechnung(mietverhaeltnisId),
    'Gartenwasser',
  )
  const eigentuemeranteil = aufteilung.jeEinheit[0]?.positionen[0]?.nutzungen.find(
    (nutzung) => nutzung.ziel.art === 'einheit',
  )

  assert.equal(anteil, -3000)
  assert.equal(eigentuemeranteil?.menge, '70')
  assert.equal(eigentuemeranteil?.betragCent, -7000)
  assert.equal(vermietung.betriebskostenabrechnungen(2026).abrechnungen.length, 1)
  assert.equal(aufteilung.jeEinheit[0]?.positionen[0]?.status, 'vollstaendig')
})

test('fehlende und abweichende Nutzungsmengen lassen nur die betroffenen Mieterabrechnungen offen', () => {
  const aufbau = bestand()
  const { gemeinschaft, vermietung, einheiten, einheitId } = aufbau
  const zweiteEinheit = einheiten[1] ?? 0
  const vorlage = beispielmietverhaeltnis(einheitId)
  const erste = vermietung.mietverhaeltnisAnlegen({ ...vorlage, ende: '2026-06-30' })
  const zweite = vermietung.mietverhaeltnisAnlegen({ ...vorlage, beginn: '2026-07-01' })
  const unbeteiligter = vermietung.mietverhaeltnisAnlegen(
    beispielmietverhaeltnis(zweiteEinheit),
  )
  const wasser = verbrauchskostenart(aufbau, ['100', '0', '0', '0', '0', '0', '0', '0'])
  for (const mietverhaeltnisId of [erste, zweite, unbeteiligter]) {
    vermietung.heizkostenbetragErfassen({
      jahr: 2026,
      ziel: { art: 'mietverhaeltnis', mietverhaeltnisId },
      betragCent: 0,
    })
  }
  gemeinschaft.wirtschaftsperiodeAbschliessen(2026)

  vermietung.verbrauchsmengenFestlegen({
    jahr: 2026,
    kostenartId: wasser,
    einheitId,
    mengen: [
      { ziel: { art: 'mietverhaeltnis', mietverhaeltnisId: erste }, menge: '30' },
      { ziel: { art: 'mietverhaeltnis', mietverhaeltnisId: zweite }, menge: null },
    ],
  })

  const ersteAbrechnung = vermietung.betriebskostenabrechnung(erste)
  const zweiteAbrechnung = vermietung.betriebskostenabrechnung(zweite)
  const fremdeAbrechnung = vermietung.betriebskostenabrechnung(unbeteiligter)
  assert.equal(
    ersteAbrechnung.positionen.find((zeile) => zeile.bezeichnung === 'Gartenwasser')?.betragCent,
    null,
  )
  assert.equal(
    zweiteAbrechnung.positionen.find((zeile) => zeile.bezeichnung === 'Gartenwasser')?.betragCent,
    null,
  )
  assert.equal(
    fremdeAbrechnung.positionen.find((zeile) => zeile.bezeichnung === 'Gartenwasser')?.betragCent,
    0,
  )
  assert.equal(vermietung.betriebskostenabrechnungen(2026).offeneVerbrauchsabrechnungen, 2)
  assert.throws(
    () => vermietung.betriebskostenabrechnungDokument(erste),
    /Nutzungsmengen/,
  )
  assert.doesNotThrow(() => vermietung.betriebskostenabrechnungDokument(unbeteiligter))

  vermietung.verbrauchsmengenFestlegen({
    jahr: 2026,
    kostenartId: wasser,
    einheitId,
    mengen: [
      { ziel: { art: 'mietverhaeltnis', mietverhaeltnisId: erste }, menge: '30' },
      { ziel: { art: 'mietverhaeltnis', mietverhaeltnisId: zweite }, menge: '60' },
    ],
  })
  const abweichend = vermietung.betriebskostenabrechnung(erste)
  assert.equal(
    abweichend.positionen.find((zeile) => zeile.bezeichnung === 'Gartenwasser')?.verbrauchsstatus,
    'summe-weicht-ab',
  )
  assert.throws(
    () => vermietung.betriebskostenabrechnungDokument(erste),
    /Jahresverbrauch der Einheit/,
  )
})

test('eine nachträglich einer anderen Einheit zugeordnete Menge bleibt sichtbar und sperrt die Abrechnung', () => {
  const aufbau = bestand()
  const { gemeinschaft, vermietung, einheiten, einheitId } = aufbau
  const zweiteEinheit = einheiten[1] ?? 0
  const vorlage = beispielmietverhaeltnis(einheitId)
  const mietverhaeltnisId = vermietung.mietverhaeltnisAnlegen(vorlage)
  const wasser = verbrauchskostenart(aufbau, ['100', '0', '0', '0', '0', '0', '0', '0'])
  vermietung.heizkostenbetragErfassen({
    jahr: 2026,
    ziel: { art: 'mietverhaeltnis', mietverhaeltnisId },
    betragCent: 0,
  })
  gemeinschaft.wirtschaftsperiodeAbschliessen(2026)
  vermietung.verbrauchsmengenFestlegen({
    jahr: 2026,
    kostenartId: wasser,
    einheitId,
    mengen: [{ ziel: { art: 'mietverhaeltnis', mietverhaeltnisId }, menge: '100' }],
  })

  vermietung.mietverhaeltnisAendern(mietverhaeltnisId, {
    ...vorlage,
    einheitId: zweiteEinheit,
  })

  const abrechnung = vermietung.betriebskostenabrechnung(mietverhaeltnisId)
  const wasserPosition = abrechnung.positionen.find((zeile) => zeile.bezeichnung === 'Gartenwasser')
  const aufteilung = vermietung.verbrauchsaufteilungen(2026)
    .jeEinheit.find((zeile) => zeile.einheit.id === zweiteEinheit)
    ?.positionen[0]

  assert.equal(wasserPosition?.betragCent, null)
  assert.equal(wasserPosition?.verbrauchsstatus, 'nutzung-widerspruechlich')
  assert.equal(aufteilung?.widerspruechlicheMengen[0]?.zugeordnetZuEinheitId, einheitId)
  assert.throws(
    () => vermietung.betriebskostenabrechnungDokument(mietverhaeltnisId),
    /anderen Nutzung zugeordnet/,
  )
})

test('gespeicherte Nutzungsmengen müssen vor dem Löschen des Mietverhältnisses entfernt werden', () => {
  const aufbau = bestand()
  const { gemeinschaft, vermietung, einheitId } = aufbau
  const mietverhaeltnisId = vermietung.mietverhaeltnisAnlegen(
    beispielmietverhaeltnis(einheitId),
  )
  const wasser = verbrauchskostenart(aufbau, ['100', '0', '0', '0', '0', '0', '0', '0'])
  gemeinschaft.wirtschaftsperiodeAbschliessen(2026)
  vermietung.verbrauchsmengenFestlegen({
    jahr: 2026,
    kostenartId: wasser,
    einheitId,
    mengen: [{ ziel: { art: 'mietverhaeltnis', mietverhaeltnisId }, menge: '100' }],
  })

  assert.throws(
    () => vermietung.mietverhaeltnisLoeschen(mietverhaeltnisId),
    /gespeicherte Verbrauchsmengen/,
  )
  vermietung.verbrauchsmengenFestlegen({
    jahr: 2026,
    kostenartId: wasser,
    einheitId,
    mengen: [{ ziel: { art: 'mietverhaeltnis', mietverhaeltnisId }, menge: null }],
  })

  assert.doesNotThrow(() => vermietung.mietverhaeltnisLoeschen(mietverhaeltnisId))
  assert.equal(vermietung.mietverhaeltnisse(2026).jeEinheit[0]?.mietverhaeltnisse.length, 0)
})

test('nur umlagefähige Kostenarten gehen ein', () => {
  const aufbau = bestand()
  const { vermietung, einheitId } = aufbau
  const id = vermietung.mietverhaeltnisAnlegen(beispielmietverhaeltnis(einheitId))
  buchenUndAbschliessen(aufbau)

  const abrechnung = vermietung.betriebskostenabrechnung(id)

  assert.deepEqual(
    abrechnung.positionen.map((zeile) => zeile.bezeichnung),
    ['Gartenpflege', 'Sach- und Haftpflichtversicherung'],
    'Erhaltungsaufwand und Verwaltungskosten sind keine Betriebskosten',
  )
  assert.equal(abrechnung.betriebskostenCent, -91250 - 91250)
})

test('die Zuführung zur Erhaltungsrücklage bleibt außen vor', () => {
  const aufbau = bestand()
  const { gemeinschaft, vermietung, einheitId, bankkontoId } = aufbau
  const ruecklage = gemeinschaft.bankkontoAnlegen({
    bezeichnung: 'Rücklagenkonto',
    zweck: 'erhaltungsruecklage',
    anfangsbestandCent: 0,
    anfangsjahr: 2026,
  })
  gemeinschaft.erhaltungsruecklageSchluesselFestlegen(2026, { typ: 'miteigentumsanteil' })
  gemeinschaft.umbuchungErfassen({
    datum: '2026-03-01',
    betragCent: 400000,
    vonBankkontoId: bankkontoId,
    nachBankkontoId: ruecklage,
    text: 'Zuführung',
  })
  const id = vermietung.mietverhaeltnisAnlegen(beispielmietverhaeltnis(einheitId))
  buchenUndAbschliessen(aufbau)

  const abrechnung = vermietung.betriebskostenabrechnung(id)

  // In der Jahresabrechnung steht sie — sie ist von den Eigentümern
  // aufzubringen. Beim Mieter hat sie nichts verloren: sie ist
  // Vermögensbildung der Gemeinschaft und trägt nicht einmal eine Kostenart.
  assert.ok(
    gemeinschaft
      .jahresabrechnung(2026)
      .gesamtaufstellung.some((posten) => posten.kostenart === null),
    'die Zuführung fehlt in der Jahresabrechnung — der Aufbau trägt nicht',
  )
  assert.ok(
    !abrechnung.positionen.some((zeile) => /rücklage/iu.test(zeile.bezeichnung)),
    'die Zuführung steht in der Betriebskostenabrechnung',
  )
})

test('bei einem Mieterwechsel wird der Einheitsbetrag tagesanteilig aufgeteilt', () => {
  const aufbau = bestand()
  const { vermietung, einheitId } = aufbau
  const vorlage = beispielmietverhaeltnis(einheitId)
  const vornutzer = vermietung.mietverhaeltnisAnlegen({ ...vorlage, ende: '2026-06-30' })
  const nachnutzer = vermietung.mietverhaeltnisAnlegen({ ...vorlage, beginn: '2026-07-01' })
  buchenUndAbschliessen(aufbau)

  const vorne = vermietung.betriebskostenabrechnung(vornutzer)
  const hinten = vermietung.betriebskostenabrechnung(nachnutzer)

  // 912,50 € auf 365 Tage sind 2,50 € je Tag: 181 und 184 Tage.
  assert.equal(vorne.mietverhaeltnis.nutzungszeitraum.tage, 181)
  assert.equal(hinten.mietverhaeltnis.nutzungszeitraum.tage, 184)
  assert.equal(position(vorne, 'Gartenpflege'), -45250)
  assert.equal(position(hinten, 'Gartenpflege'), -46000)
  assert.equal(
    (position(vorne, 'Gartenpflege') ?? 0) + (position(hinten, 'Gartenpflege') ?? 0),
    -91250,
    'die Summe der Anteile entspricht exakt dem Einheitsbetrag',
  )
})

test('die Summe der Anteile geht auch dann exakt auf, wenn sie sich nicht glatt teilt', () => {
  const aufbau = bestand()
  const { gemeinschaft, vermietung, einheitId, bankkontoId } = aufbau
  // Der Schlüssel wird bewusst als Miteigentumsanteil gewählt.
  const kostenartId = gemeinschaft.kostenartAnlegen({ bezeichnung: 'Gartenpflege' })
  gemeinschaft.umlageschluesselFestlegen(2026, kostenartId, { typ: 'miteigentumsanteil' })
  gemeinschaft.buchungErfassen({
    jahr: 2026,
    datum: '2026-06-15',
    betragCent: -800000,
    bankkontoId,
    kostenartId,
    text: 'Gartenpflege',
  })

  const vorlage = beispielmietverhaeltnis(einheitId)
  const vornutzer = vermietung.mietverhaeltnisAnlegen({ ...vorlage, ende: '2026-06-30' })
  const nachnutzer = vermietung.mietverhaeltnisAnlegen({ ...vorlage, beginn: '2026-07-01' })
  gemeinschaft.wirtschaftsperiodeAbschliessen(2026)

  const vorne = vermietung.betriebskostenabrechnung(vornutzer)
  const hinten = vermietung.betriebskostenabrechnung(nachnutzer)

  // Nach Miteigentumsanteil: 118 von 1000, also 944 € auf die Einheit — und
  // die teilen sich auf 181 und 184 Tage nicht glatt.
  const einheitsbetragCent = vorne.positionen[0]?.einheitsbetragCent
  assert.equal(einheitsbetragCent, -94400)
  assert.equal(
    (position(vorne, 'Gartenpflege') ?? 0) + (position(hinten, 'Gartenpflege') ?? 0),
    einheitsbetragCent,
  )
  assert.ok(
    (position(vorne, 'Gartenpflege') ?? 0) < 0 && (position(hinten, 'Gartenpflege') ?? 0) < 0,
  )
})

test('die Tage ohne Mietverhältnis tragen ihren Anteil und mindern den des Mieters', () => {
  const aufbau = bestand()
  const { vermietung, einheitId } = aufbau
  const id = vermietung.mietverhaeltnisAnlegen({
    ...beispielmietverhaeltnis(einheitId),
    beginn: '2026-04-01',
  })
  buchenUndAbschliessen(aufbau)

  const abrechnung = vermietung.betriebskostenabrechnung(id)

  // 275 Tage zu 2,50 €. Die ersten 90 Tage hat der Eigentümer selbst genutzt;
  // sie bleiben bei ihm und tauchen in keiner Abrechnung auf.
  assert.equal(abrechnung.mietverhaeltnis.nutzungszeitraum.tage, 275)
  assert.equal(position(abrechnung, 'Gartenpflege'), -68750)
  assert.equal(vermietung.betriebskostenabrechnungen(2026).abrechnungen.length, 1)
})

test('ein Mietverhältnis über den Periodenrand wird an ihm abgeschnitten', () => {
  const aufbau = bestand()
  const { vermietung, einheitId } = aufbau
  const id = vermietung.mietverhaeltnisAnlegen({
    ...beispielmietverhaeltnis(einheitId),
    beginn: '2025-11-01',
    ende: '2026-02-28',
  })
  buchenUndAbschliessen(aufbau)

  const abrechnung = vermietung.betriebskostenabrechnung(id)

  assert.deepEqual(
    [
      abrechnung.mietverhaeltnis.nutzungszeitraum.von,
      abrechnung.mietverhaeltnis.nutzungszeitraum.bis,
      abrechnung.mietverhaeltnis.nutzungszeitraum.tage,
    ],
    ['2026-01-01', '2026-02-28', 59],
    'abgerechnet wird ein Jahr und nicht ein Mietverhältnis',
  )
  assert.equal(position(abrechnung, 'Gartenpflege'), -14750)
})

test('im Schaltjahr wird auf 366 Tage geteilt', () => {
  const aufbau = bestand(2028)
  const { gemeinschaft, vermietung, einheitId, bankkontoId } = aufbau
  const vorlage = { ...beispielmietverhaeltnis(einheitId), beginn: '2028-01-01' }
  const vornutzer = vermietung.mietverhaeltnisAnlegen({ ...vorlage, ende: '2028-02-29' })
  const nachnutzer = vermietung.mietverhaeltnisAnlegen({ ...vorlage, beginn: '2028-03-01' })

  // 7.320 € auf acht Einheiten sind 915 € je Einheit — und auf 366 Tage
  // wieder 2,50 € je Tag.
  const kostenartId = gemeinschaft.kostenartAnlegen({ bezeichnung: 'Gartenpflege' })
  gemeinschaft.umlageschluesselFestlegen(2028, kostenartId, { typ: 'einheitenzahl' })
  gemeinschaft.buchungErfassen({
    jahr: 2028,
    datum: '2028-06-15',
    betragCent: -732000,
    bankkontoId,
    kostenartId,
    text: 'Gartenpflege',
  })
  gemeinschaft.wirtschaftsperiodeAbschliessen(2028)

  const vorne = vermietung.betriebskostenabrechnung(vornutzer)
  const hinten = vermietung.betriebskostenabrechnung(nachnutzer)

  assert.equal(vorne.mietverhaeltnis.nutzungszeitraum.tage, 60, 'der 29. Februar zählt mit')
  assert.equal(hinten.mietverhaeltnis.nutzungszeitraum.tage, 306)
  assert.equal(position(vorne, 'Gartenpflege'), -15000)
  assert.equal(position(hinten, 'Gartenpflege'), -76500)
  assert.equal(
    (position(vorne, 'Gartenpflege') ?? 0) + (position(hinten, 'Gartenpflege') ?? 0),
    -91500,
  )
})

test('die Heizkosten stehen getrennt neben den übrigen Betriebskosten', () => {
  const aufbau = bestand()
  const { vermietung, einheitId } = aufbau
  const vorlage = beispielmietverhaeltnis(einheitId)
  const vornutzer = vermietung.mietverhaeltnisAnlegen({ ...vorlage, ende: '2026-06-30' })
  const nachnutzer = vermietung.mietverhaeltnisAnlegen({ ...vorlage, beginn: '2026-07-01' })
  buchenUndAbschliessen(aufbau)

  vermietung.heizkostenbetragErfassen({
    jahr: 2026,
    ziel: { art: 'mietverhaeltnis', mietverhaeltnisId: vornutzer },
    betragCent: 52000,
  })

  const vorne = vermietung.betriebskostenabrechnung(vornutzer)
  const hinten = vermietung.betriebskostenabrechnung(nachnutzer)

  // Der Ablesedienst weist einen Betrag ohne Vorzeichen aus; in der Abrechnung
  // ist er Aufwand wie jede andere Kostenzeile.
  assert.equal(vorne.heizkostenCent, -52000)
  assert.equal(
    vorne.betriebskostenCent,
    -45250 - 45250,
    'die Heizkosten stehen nicht in den Positionen',
  )
  assert.equal(vorne.kostenCent, -90500 - 52000)

  // Der zweite Betrag fehlt noch — das ist etwas anderes als null Euro.
  assert.equal(hinten.heizkostenCent, null)
  assert.equal(hinten.kostenCent, hinten.betriebskostenCent)
  assert.equal(vermietung.betriebskostenabrechnungen(2026).offeneHeizkosten, 1)
})

test('die Vorauszahlungen des Nutzungszeitraums ergeben mit den Kosten den Saldo', () => {
  const aufbau = bestand()
  const { vermietung, einheitId } = aufbau
  const id = vermietung.mietverhaeltnisAnlegen(beispielmietverhaeltnis(einheitId))
  buchenUndAbschliessen(aufbau)
  vermietung.heizkostenbetragErfassen({
    jahr: 2026,
    ziel: { art: 'mietverhaeltnis', mietverhaeltnisId: id },
    betragCent: 84000,
  })

  const abrechnung = vermietung.betriebskostenabrechnung(id)

  assert.equal(abrechnung.betriebskostenvorauszahlung.betragCent, 12 * 9000)
  assert.equal(abrechnung.heizkostenvorauszahlung.betragCent, 12 * 6500)
  assert.equal(abrechnung.vorauszahlungenCent, 186000)
  assert.equal(abrechnung.kostenCent, -182500 - 84000)
  assert.equal(abrechnung.saldoCent, 186000 - 266500)
  assert.ok(abrechnung.saldoCent < 0, 'hier bleibt eine Nachzahlung')
})

test('ein Mieter zahlt für die Monate, die er bewohnt hat', () => {
  const aufbau = bestand()
  const { vermietung, einheitId } = aufbau
  const id = vermietung.mietverhaeltnisAnlegen({
    ...beispielmietverhaeltnis(einheitId),
    beginn: '2026-04-01',
  })
  buchenUndAbschliessen(aufbau)

  // Neun volle Monate, nicht 275 von 365 Zwölfteln: ein Mieter zahlt monatlich.
  assert.equal(
    vermietung.betriebskostenabrechnung(id).betriebskostenvorauszahlung.betragCent,
    9 * 9000,
  )
})

test('ein angebrochener Monat teilt sich tagesanteilig auf beide Mieter auf', () => {
  const aufbau = bestand()
  const { vermietung, einheitId } = aufbau
  const vorlage = beispielmietverhaeltnis(einheitId)
  const vornutzer = vermietung.mietverhaeltnisAnlegen({ ...vorlage, ende: '2026-04-14' })
  const nachnutzer = vermietung.mietverhaeltnisAnlegen({ ...vorlage, beginn: '2026-04-15' })
  buchenUndAbschliessen(aufbau)

  const vorne = vermietung.betriebskostenabrechnung(vornutzer).betriebskostenvorauszahlung.betragCent
  const hinten = vermietung.betriebskostenabrechnung(nachnutzer).betriebskostenvorauszahlung.betragCent

  // Der April hat 30 Tage: 14 davon dem einen, 16 dem anderen.
  assert.equal(vorne, 3 * 9000 + 4200)
  assert.equal(hinten, 4800 + 8 * 9000)
  assert.equal(vorne + hinten, 12 * 9000)
})

test('jedes Mietverhältnis wird für sich gerundet, auch wenn es beiden nützt', () => {
  const aufbau = bestand()
  const { vermietung, einheitId } = aufbau
  // 90,01 € im Monat und ein Wechsel zur Monatsmitte: 15 von 30 Tagen sind
  // 45,005 € — für beide.
  const vorlage = {
    ...beispielmietverhaeltnis(einheitId),
    betriebskostenvorauszahlungMonatlichCent: 9001,
  }
  const vornutzer = vermietung.mietverhaeltnisAnlegen({ ...vorlage, ende: '2026-04-15' })
  const nachnutzer = vermietung.mietverhaeltnisAnlegen({ ...vorlage, beginn: '2026-04-16' })
  buchenUndAbschliessen(aufbau)

  const vorne = vermietung.betriebskostenabrechnung(vornutzer).betriebskostenvorauszahlung.betragCent
  const hinten = vermietung.betriebskostenabrechnung(nachnutzer).betriebskostenvorauszahlung.betragCent

  // Beiden wird aufgerundet. Zwei Mietverhältnisse sind zwei Verträge und
  // nicht die Anteile an einem Topf: jede Abrechnung ist für sich richtig
  // gerundet, und deshalb ergeben beide zusammen einen Cent mehr als zwölf
  // Monatsbeträge. Keine der beiden darf zulasten der anderen abweichen.
  assert.equal(vorne, 3 * 9001 + 4501)
  assert.equal(hinten, 4501 + 8 * 9001)
  assert.equal(vorne + hinten, 12 * 9001 + 1)
})

test('ein Aufruf für eine offene Wirtschaftsperiode ist ein Fehler', () => {
  const aufbau = bestand()
  const { gemeinschaft, vermietung, einheitId } = aufbau
  const id = vermietung.mietverhaeltnisAnlegen(beispielmietverhaeltnis(einheitId))
  gemeinschaft.kostenartAnlegen({ bezeichnung: 'Gartenpflege' })

  assert.throws(
    () => vermietung.betriebskostenabrechnungen(2026),
    (fehler: unknown) => fehler instanceof Eingabefehler,
  )
  assert.throws(
    () => vermietung.betriebskostenabrechnung(id, 2026),
    (fehler: unknown) => fehler instanceof Eingabefehler,
  )

  // Ohne Jahresangabe steht keine abgeschlossene Periode zur Auswahl — dann
  // gibt es nichts zu zeigen, und das ist kein Fehler, sondern die Auskunft.
  const uebersicht = vermietung.betriebskostenabrechnungen()
  assert.equal(uebersicht.jahr, null)
  assert.deepEqual(uebersicht.jahre, [])
  assert.deepEqual(uebersicht.abrechnungen, [])
})

test('eine wieder geöffnete Periode ist bis zum erneuten Abschluss nicht abrechenbar', () => {
  const aufbau = bestand()
  const { gemeinschaft, vermietung, einheitId } = aufbau
  vermietung.mietverhaeltnisAnlegen(beispielmietverhaeltnis(einheitId))
  buchenUndAbschliessen(aufbau)
  gemeinschaft.wirtschaftsperiodeOeffnen(2026, 'Eine Rechnung war doppelt erfasst.')

  assert.throws(
    () => vermietung.betriebskostenabrechnungen(2026),
    (fehler: unknown) => fehler instanceof Eingabefehler,
  )

  assert.equal(gemeinschaft.wirtschaftsperiodeAbschliessen(2026), 2)
  assert.equal(vermietung.betriebskostenabrechnungen(2026).fassung, 2)
})

test('die Abrechnung folgt der Fassung und nicht dem heutigen Stand der Kostenart', () => {
  const aufbau = bestand()
  const { gemeinschaft, vermietung, einheitId } = aufbau
  const id = vermietung.mietverhaeltnisAnlegen(beispielmietverhaeltnis(einheitId))
  buchenUndAbschliessen(aufbau)
  const gartenpflege = gemeinschaft
    .kostenartenuebersicht()
    .kostenarten.find((kostenart) => kostenart.bezeichnung === 'Gartenpflege')

  gemeinschaft.kostenartAendern(gartenpflege?.id ?? 0, {
    bezeichnung: 'Gartenpflege',
    umlagefaehig: false,
  })

  // Die Umlagefähigkeit steht in der Fassung. Eine herausgegebene Abrechnung
  // ändert sich nicht, weil jemand die Kostenart später anders einordnet.
  assert.equal(position(vermietung.betriebskostenabrechnung(id), 'Gartenpflege'), -91250)
})

test('eine unvermietete Einheit erzeugt keine Abrechnung', () => {
  const aufbau = bestand()
  const { vermietung } = aufbau
  buchenUndAbschliessen(aufbau)

  assert.deepEqual(vermietung.betriebskostenabrechnungen(2026).abrechnungen, [])
})

test('die Abrechnungen stehen je Einheit und darin nach Beginn', () => {
  const aufbau = bestand()
  const { vermietung, einheiten } = aufbau
  const erste = einheiten[0] ?? 0
  const zweite = einheiten[1] ?? 0

  // Absichtlich in der falschen Reihenfolge erfasst.
  vermietung.mietverhaeltnisAnlegen(beispielmietverhaeltnis(zweite))
  const spaet = vermietung.mietverhaeltnisAnlegen({
    ...beispielmietverhaeltnis(erste),
    beginn: '2026-07-01',
  })
  const frueh = vermietung.mietverhaeltnisAnlegen({
    ...beispielmietverhaeltnis(erste),
    ende: '2026-06-30',
  })
  buchenUndAbschliessen(aufbau)

  assert.deepEqual(
    vermietung
      .betriebskostenabrechnungen(2026)
      .abrechnungen.map((abrechnung) => [abrechnung.einheit.id, abrechnung.mietverhaeltnis.id]),
    [
      [erste, frueh],
      [erste, spaet],
      [zweite, 1],
    ],
  )
})

test('unbekanntes Jahr und unbekanntes Mietverhältnis werden abgewiesen', () => {
  const aufbau = bestand()
  const { vermietung, einheitId } = aufbau
  vermietung.mietverhaeltnisAnlegen(beispielmietverhaeltnis(einheitId))
  buchenUndAbschliessen(aufbau)

  assert.throws(
    () => vermietung.betriebskostenabrechnungen(1999),
    (fehler: unknown) => fehler instanceof Eingabefehler,
  )
  assert.throws(
    () => vermietung.betriebskostenabrechnung(999, 2026),
    (fehler: unknown) => fehler instanceof Eingabefehler,
  )
  assert.throws(
    () => vermietung.betriebskostenabrechnung(Number.NaN, 2026),
    (fehler: unknown) => fehler instanceof Eingabefehler,
  )
})

test('im Kontext Gemeinschaft ist keine Betriebskostenabrechnung sichtbar', () => {
  const aufbau = bestand()
  const { gemeinschaft, vermietung, einheitId } = aufbau
  vermietung.mietverhaeltnisAnlegen(beispielmietverhaeltnis(einheitId))
  buchenUndAbschliessen(aufbau)

  assert.equal('betriebskostenabrechnungen' in gemeinschaft, false)
  assert.ok(
    !/Uhlig/u.test(JSON.stringify(gemeinschaft.jahresabrechnung(2026))),
    'ein Mieter steht in einer Auskunft der Gemeinschaft',
  )
})

/**
 * Vier Kostenarten, von denen zwei umlagefähig sind, und der Abschluss.
 *
 * Je 7.300 € auf acht Einheiten: 912,50 € auf jede — und damit 2,50 € je Tag
 * eines Jahres mit 365 Tagen.
 */
function buchenUndAbschliessen(
  { gemeinschaft, bankkontoId }: Bestand,
  jahr = 2026,
): void {
  for (const bezeichnung of [
    'Gartenpflege',
    'Sach- und Haftpflichtversicherung',
    'Erhaltungsaufwand',
    'Verwaltungskosten',
  ]) {
    const kostenartId = gemeinschaft.kostenartAnlegen({ bezeichnung })
    gemeinschaft.umlageschluesselFestlegen(jahr, kostenartId, { typ: 'einheitenzahl' })
    gemeinschaft.buchungErfassen({
      jahr,
      datum: `${jahr}-06-15`,
      betragCent: -730000,
      bankkontoId,
      kostenartId,
      text: bezeichnung,
    })
  }

  gemeinschaft.wirtschaftsperiodeAbschliessen(jahr)
}

test('eine Gutschrift des Ablesedienstes wirkt auf den Saldo und sperrt das Dokument nicht', () => {
  const aufbau = bestand()
  const { vermietung, einheitId } = aufbau
  const id = vermietung.mietverhaeltnisAnlegen(beispielmietverhaeltnis(einheitId))
  buchenUndAbschliessen(aufbau)
  // Der Ablesedienst schreibt gut — für ein Jahr, das längst abgeschlossen ist.
  vermietung.heizkostenbetragErfassen({
    jahr: 2026,
    ziel: { art: 'mietverhaeltnis', mietverhaeltnisId: id },
    betragCent: -1200,
  })

  const abrechnung = vermietung.betriebskostenabrechnung(id)

  // Die Gutschrift mindert die Kosten und hebt damit den Saldo: was der Mieter
  // bekommt, steht in derselben Zeile wie das, was er sonst zahlt.
  assert.equal(abrechnung.heizkostenCent, 1200)
  assert.equal(abrechnung.kostenCent, -182500 + 1200)
  assert.equal(abrechnung.saldoCent, 186000 - 181300)

  // Und sie ist eine Angabe: die Abrechnung ist vollständig.
  assert.equal(vermietung.betriebskostenabrechnungen(2026).offeneHeizkosten, 0)
})

test('externe Eurobeträge je Nutzung ersetzen die Zeitverteilung genau einmal und nennen ihre Quelle', () => {
  const aufbau = bestand()
  const { gemeinschaft, vermietung, einheiten, bankkontoId } = aufbau
  gemeinschaft.stammdatenPflegen(beispielStammdaten)
  const einheitId = einheiten[0] ?? 0
  const vorlage = beispielmietverhaeltnis(einheitId)
  const erste = vermietung.mietverhaeltnisAnlegen({
    ...vorlage,
    beginn: '2026-01-01',
    ende: '2026-06-30',
  })
  const zweite = vermietung.mietverhaeltnisAnlegen({ ...vorlage, beginn: '2026-07-01' })
  const heizung = gemeinschaft.kostenartAnlegen({ bezeichnung: 'Heizung', umlagefaehig: true })
  gemeinschaft.buchungErfassen({ jahr: 2026, betragCent: -80000, bankkontoId, kostenartId: heizung })
  gemeinschaft.umlageschluesselFestlegen(2026, heizung, {
    typ: 'festeEurobetraege',
    festeEurobetraege: einheiten.map((id) => ({ einheitId: id, betragCent: -10000 })),
  })
  gemeinschaft.wirtschaftsperiodeAbschliessen(2026)

  const extern = vermietung.externeBetragsaufteilungFestlegen({
    jahr: 2026,
    kostenartId: heizung,
    einheitId,
    quelle: 'Messdienst-Abrechnung 2026, Seite 4',
    betraege: [
      { ziel: { art: 'mietverhaeltnis', mietverhaeltnisId: erste }, betragCent: 4000 },
      { ziel: { art: 'mietverhaeltnis', mietverhaeltnisId: zweite }, betragCent: 6000 },
    ],
  })

  const ersteAbrechnung = vermietung.betriebskostenabrechnung(erste)
  const zweiteAbrechnung = vermietung.betriebskostenabrechnung(zweite)
  const positionErste = ersteAbrechnung.positionen.find((zeile) => zeile.bezeichnung === 'Heizung')
  const positionZweite = zweiteAbrechnung.positionen.find((zeile) => zeile.bezeichnung === 'Heizung')
  assert.equal(extern.positionen.find((zeile) => zeile.einheit.id === einheitId)?.status, 'vollstaendig')
  assert.equal(positionErste?.betragCent, -4000)
  assert.equal(positionErste?.externeBetragsquelle, 'Messdienst-Abrechnung 2026, Seite 4')
  assert.equal(positionZweite?.betragCent, -6000)
  assert.equal(ersteAbrechnung.heizkostenCent, 0)
  assert.equal(ersteAbrechnung.alteHeizkostenAusgewiesen, false)
  assert.equal(ersteAbrechnung.kostenCent, -4000)
  assert.equal(zweiteAbrechnung.kostenCent, -6000)
  assert.equal(vermietung.betriebskostenabrechnungen(2026).offeneExterneBetragsabrechnungen, 0)

  const dokument = vermietung.betriebskostenabrechnungDokument(erste)
  assert.match(dokument.html, /Messdienst-Abrechnung 2026, Seite 4/u)
  assert.match(dokument.html, /Ihr Anteil[\s\S]*?40,00/u)
  assert.doesNotMatch(dokument.html, /Übernommene alte Heizkosten/u)
  assert.doesNotMatch(dokument.html, /181 von 365 Tagen/u)
})

test('externe Beträge werden mit fehlender Quelle, fehlendem Ziel und abweichender Summe nicht ausgegeben', () => {
  const aufbau = bestand()
  const { gemeinschaft, vermietung, einheiten, bankkontoId, einheitId } = aufbau
  const vorlage = beispielmietverhaeltnis(einheitId)
  const erste = vermietung.mietverhaeltnisAnlegen({ ...vorlage, ende: '2026-06-30' })
  const zweite = vermietung.mietverhaeltnisAnlegen({ ...vorlage, beginn: '2026-07-01' })
  const heizung = gemeinschaft.kostenartAnlegen({ bezeichnung: 'Heizung', umlagefaehig: true })
  gemeinschaft.buchungErfassen({ jahr: 2026, betragCent: -80000, bankkontoId, kostenartId: heizung })
  gemeinschaft.umlageschluesselFestlegen(2026, heizung, {
    typ: 'festeEurobetraege',
    festeEurobetraege: einheiten.map((id) => ({ einheitId: id, betragCent: -10000 })),
  })
  gemeinschaft.wirtschaftsperiodeAbschliessen(2026)

  vermietung.externeBetragsaufteilungFestlegen({
    jahr: 2026,
    kostenartId: heizung,
    einheitId,
    quelle: '',
    betraege: [
      { ziel: { art: 'mietverhaeltnis', mietverhaeltnisId: erste }, betragCent: 4000 },
      { ziel: { art: 'mietverhaeltnis', mietverhaeltnisId: zweite }, betragCent: null },
    ],
  })
  let externe = vermietung.externeBetragsaufteilungen(2026).positionen.find(
    (zeile) => zeile.einheit.id === einheitId,
  )
  assert.equal(externe?.status, 'betraege-fehlen')
  assert.equal(vermietung.betriebskostenabrechnung(erste).positionen.find((zeile) => zeile.bezeichnung === 'Heizung')?.betragCent, null)

  vermietung.externeBetragsaufteilungFestlegen({
    jahr: 2026,
    kostenartId: heizung,
    einheitId,
    quelle: 'Ablesedienst 2026',
    betraege: [
      { ziel: { art: 'mietverhaeltnis', mietverhaeltnisId: erste }, betragCent: 4000 },
      { ziel: { art: 'mietverhaeltnis', mietverhaeltnisId: zweite }, betragCent: 6001 },
    ],
  })
  externe = vermietung.externeBetragsaufteilungen(2026).positionen.find(
    (zeile) => zeile.einheit.id === einheitId,
  )
  assert.equal(externe?.status, 'summe-weicht-ab')
  assert.equal(externe?.summeCent, 10001)
  assert.throws(
    () => vermietung.betriebskostenabrechnungDokument(erste),
    (fehler: unknown) => fehler instanceof Eingabefehler && /Summe/u.test(fehler.message),
  )

  vermietung.externeBetragsaufteilungFestlegen({
    jahr: 2026,
    kostenartId: heizung,
    einheitId,
    quelle: '',
    betraege: [
      { ziel: { art: 'mietverhaeltnis', mietverhaeltnisId: erste }, betragCent: 4000 },
      { ziel: { art: 'mietverhaeltnis', mietverhaeltnisId: zweite }, betragCent: 6000 },
    ],
  })
  externe = vermietung.externeBetragsaufteilungen(2026).positionen.find(
    (zeile) => zeile.einheit.id === einheitId,
  )
  assert.equal(externe?.status, 'quelle-fehlt')
  assert.throws(
    () => vermietung.betriebskostenabrechnungDokument(erste),
    (fehler: unknown) => fehler instanceof Eingabefehler && /Quelle/u.test(fehler.message),
  )
})

test('alte Heizkosten werden erst nach ausdrücklicher Zuordnung übernommen und nicht doppelt belastet', () => {
  const aufbau = bestand()
  const { gemeinschaft, vermietung, einheiten, bankkontoId, einheitId } = aufbau
  const vorlage = beispielmietverhaeltnis(einheitId)
  const erste = vermietung.mietverhaeltnisAnlegen({ ...vorlage, ende: '2026-06-30' })
  const zweite = vermietung.mietverhaeltnisAnlegen({ ...vorlage, beginn: '2026-07-01' })
  const heizung = gemeinschaft.kostenartAnlegen({ bezeichnung: 'Heizung', umlagefaehig: true })
  gemeinschaft.buchungErfassen({ jahr: 2026, betragCent: -80000, bankkontoId, kostenartId: heizung })
  gemeinschaft.umlageschluesselFestlegen(2026, heizung, {
    typ: 'festeEurobetraege',
    festeEurobetraege: einheiten.map((id) => ({ einheitId: id, betragCent: -10000 })),
  })
  gemeinschaft.wirtschaftsperiodeAbschliessen(2026)
  vermietung.heizkostenbetragErfassen({
    jahr: 2026,
    ziel: { art: 'mietverhaeltnis', mietverhaeltnisId: erste },
    betragCent: 4000,
  })
  vermietung.heizkostenbetragErfassen({
    jahr: 2026,
    ziel: { art: 'mietverhaeltnis', mietverhaeltnisId: zweite },
    betragCent: 6000,
  })

  const vorUebernahme = vermietung.betriebskostenabrechnung(erste)
  assert.equal(vorUebernahme.klaerungsbedarf.length, 1)
  assert.equal(vorUebernahme.heizkostenCent, 0)
  assert.equal(vorUebernahme.kostenCent, -4959)
  assert.throws(
    () => vermietung.betriebskostenabrechnungDokument(erste),
    (fehler: unknown) => fehler instanceof Eingabefehler && /eindeutig verbunden/u.test(fehler.message),
  )

  const nachUebernahme = vermietung.alteHeizkostenUebernehmen({
    jahr: 2026,
    kostenartId: heizung,
    einheitId,
    quelle: 'Alte Messdienstabrechnung, 2026',
  })
  assert.equal(nachUebernahme.positionen.find((zeile) => zeile.einheit.id === einheitId)?.status, 'vollstaendig')
  assert.equal(vermietung.heizkosten(2026).summeCent, 10000, 'alte Beträge bleiben erhalten')

  const ersteNachUebernahme = vermietung.betriebskostenabrechnung(erste)
  const zweiteNachUebernahme = vermietung.betriebskostenabrechnung(zweite)
  assert.equal(ersteNachUebernahme.positionen.find((zeile) => zeile.bezeichnung === 'Heizung')?.betragCent, -4000)
  assert.equal(zweiteNachUebernahme.positionen.find((zeile) => zeile.bezeichnung === 'Heizung')?.betragCent, -6000)
  assert.equal(ersteNachUebernahme.kostenCent, -4000)
  assert.equal(zweiteNachUebernahme.kostenCent, -6000)
  assert.equal(ersteNachUebernahme.alteHeizkostenAusgewiesen, false)
  assert.equal(ersteNachUebernahme.klaerungsbedarf.length, 0)
})

test('verwaiste alte Heizkosten sperren die neue allgemeine Heizkostenabrechnung', () => {
  const aufbau = bestand()
  const { gemeinschaft, vermietung, einheiten, bankkontoId, einheitId } = aufbau
  const vorlage = beispielmietverhaeltnis(einheitId)
  const altesMietverhaeltnis = vermietung.mietverhaeltnisAnlegen({
    ...vorlage,
    ende: '2026-06-30',
  })
  const heizung = gemeinschaft.kostenartAnlegen({ bezeichnung: 'Heizung', umlagefaehig: true })
  gemeinschaft.buchungErfassen({ jahr: 2026, betragCent: -80000, bankkontoId, kostenartId: heizung })
  gemeinschaft.umlageschluesselFestlegen(2026, heizung, {
    typ: 'festeEurobetraege',
    festeEurobetraege: einheiten.map((id) => ({ einheitId: id, betragCent: -10000 })),
  })
  gemeinschaft.wirtschaftsperiodeAbschliessen(2026)
  vermietung.heizkostenbetragErfassen({
    jahr: 2026,
    ziel: { art: 'mietverhaeltnis', mietverhaeltnisId: altesMietverhaeltnis },
    betragCent: 5000,
  })
  vermietung.mietverhaeltnisAendern(altesMietverhaeltnis, {
    ...vorlage,
    beginn: '2027-01-01',
  })
  const neuesMietverhaeltnis = vermietung.mietverhaeltnisAnlegen(vorlage)

  const alt = vermietung.heizkosten(2026).verwaisteBetraege
  assert.deepEqual(alt, [
    { ziel: { art: 'mietverhaeltnis', mietverhaeltnisId: altesMietverhaeltnis }, betragCent: 5000 },
  ])

  const abrechnung = vermietung.betriebskostenabrechnung(neuesMietverhaeltnis)
  assert.equal(abrechnung.klaerungsbedarf.length, 1)
  assert.equal(abrechnung.heizkostenCent, 0)
  assert.equal(abrechnung.kostenCent, -10000, 'der verwaiste alte Betrag wird nicht doppelt belastet')
  assert.throws(
    () => vermietung.betriebskostenabrechnungDokument(neuesMietverhaeltnis),
    (fehler: unknown) => fehler instanceof Eingabefehler && /eindeutig verbunden/u.test(fehler.message),
  )
})

test('externe Eurobeträge prüfen die Eigentümernutzung gegen den Einheitsbetrag', () => {
  const aufbau = bestand()
  const { gemeinschaft, vermietung, einheiten, bankkontoId, einheitId } = aufbau
  const mieter = vermietung.mietverhaeltnisAnlegen({
    ...beispielmietverhaeltnis(einheitId),
    ende: '2026-06-30',
  })
  const heizung = gemeinschaft.kostenartAnlegen({ bezeichnung: 'Heizung', umlagefaehig: true })
  gemeinschaft.buchungErfassen({ jahr: 2026, betragCent: -80000, bankkontoId, kostenartId: heizung })
  gemeinschaft.umlageschluesselFestlegen(2026, heizung, {
    typ: 'festeEurobetraege',
    festeEurobetraege: einheiten.map((id) => ({ einheitId: id, betragCent: -10000 })),
  })
  gemeinschaft.wirtschaftsperiodeAbschliessen(2026)

  const externe = vermietung.externeBetragsaufteilungFestlegen({
    jahr: 2026,
    kostenartId: heizung,
    einheitId,
    quelle: 'Abrechnung 2026',
    betraege: [
      { ziel: { art: 'mietverhaeltnis', mietverhaeltnisId: mieter }, betragCent: 5500 },
      { ziel: { art: 'einheit', einheitId }, betragCent: 4500 },
    ],
  })
  const aufteilung = externe.positionen.find((zeile) => zeile.einheit.id === einheitId)

  assert.equal(aufteilung?.status, 'vollstaendig')
  assert.deepEqual(
    aufteilung?.nutzungen.map((nutzung) => [nutzung.mieter?.name ?? 'Eigentümer', nutzung.betragCent]),
    [
      ['Katrin Uhlig', 5500],
      ['Eigentümer', 4500],
    ],
  )
  assert.equal(
    vermietung.betriebskostenabrechnung(mieter).positionen.find((zeile) => zeile.bezeichnung === 'Heizung')?.betragCent,
    -5500,
  )
})
