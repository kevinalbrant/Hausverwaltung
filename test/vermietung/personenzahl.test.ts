import assert from 'node:assert/strict'
import test from 'node:test'

import {
  Eingabefehler,
  type MietverhaeltnisEingabe,
  type Personenzahlvorschlag,
  type VermietungAnwendung,
} from '../../src/vermietung/anwendung.ts'
import { beispielStammdaten, frischeKontexte, legeAchtEinheitenAn } from '../hilfen/anwendung.ts'

/**
 * Der Personenzahlvorschlag an Seam B.
 *
 * Er ist eine Auskunft der Vermietung und keine Regel der Oberfläche
 * (ADR-0012): welche Zahl bei einem Mieterwechsel fürs Jahr gilt, kann von
 * einem Beschluss abhängen, den dieses System ausdrücklich nicht kennt — und
 * genau deshalb schlägt er dann nichts vor.
 */

const beispielmietverhaeltnis = (
  einheitId: number,
  personenzahl: number,
): MietverhaeltnisEingabe => ({
  einheitId,
  mieter: {
    name: 'Katrin Uhlig',
    anschrift: { strasse: 'Lindenstraße 7', plz: '30159', ort: 'Hannover' },
  },
  beginn: '2026-01-01',
  ende: null,
  personenzahl,
  betriebskostenvorauszahlungMonatlichCent: 9000,
  heizkostenvorauszahlungMonatlichCent: 6500,
  kaltmieteMonatlichCent: 78000,
})

/** Der Bestand jedes Tests: acht Einheiten und die Periode 2026. */
function bestand() {
  const { gemeinschaft, vermietung } = frischeKontexte()
  gemeinschaft.stammdatenPflegen(beispielStammdaten)
  const einheiten = legeAchtEinheitenAn(gemeinschaft)
  gemeinschaft.wirtschaftsperiodeAnlegen(2026)
  return { gemeinschaft, vermietung, einheiten }
}

/** Der Vorschlag zu einer Einheit. */
function zurEinheit(
  vermietung: VermietungAnwendung,
  einheitId: number,
  jahr?: number,
): Personenzahlvorschlag {
  const gefunden = vermietung
    .personenzahlvorschlaege(jahr)
    .find((kandidat) => kandidat.einheitId === einheitId)
  assert.ok(gefunden !== undefined, `Einheit ${einheitId} fehlt unter den Vorschlägen`)
  return gefunden
}

test('bei genau einem Mietverhältnis ist der Vorschlag eindeutig', () => {
  const { vermietung, einheiten } = bestand()
  const einheitId = einheiten[0] ?? 0
  vermietung.mietverhaeltnisAnlegen(beispielmietverhaeltnis(einheitId, 3))

  const vorschlag = zurEinheit(vermietung, einheitId, 2026)

  assert.equal(vorschlag.anzahl, 3)
  assert.deepEqual(
    vorschlag.zeitraeume.map((zeitraum) => ({
      von: zeitraum.von,
      bis: zeitraum.bis,
      personenzahl: zeitraum.personenzahl,
    })),
    [{ von: '2026-01-01', bis: '2026-12-31', personenzahl: 3 }],
  )
})

test('bei mehreren Mietverhältnissen wird nichts vorgeschlagen, aber alles gezeigt', () => {
  const { vermietung, einheiten } = bestand()
  const einheitId = einheiten[0] ?? 0
  vermietung.mietverhaeltnisAnlegen({
    ...beispielmietverhaeltnis(einheitId, 2),
    ende: '2026-05-31',
  })
  vermietung.mietverhaeltnisAnlegen({
    ...beispielmietverhaeltnis(einheitId, 4),
    beginn: '2026-06-01',
  })

  const vorschlag = zurEinheit(vermietung, einheitId, 2026)

  // Stichtag, tagesgewichtetes Mittel, Beschlusslage — keine dieser vier
  // vertretbaren Regeln darf sich hier stillschweigend zur Regel machen.
  assert.equal(vorschlag.anzahl, null)
  assert.deepEqual(
    vorschlag.zeitraeume.map((zeitraum) => ({
      von: zeitraum.von,
      bis: zeitraum.bis,
      tage: zeitraum.tage,
      personenzahl: zeitraum.personenzahl,
    })),
    [
      { von: '2026-01-01', bis: '2026-05-31', tage: 151, personenzahl: 2 },
      { von: '2026-06-01', bis: '2026-12-31', tage: 214, personenzahl: 4 },
    ],
  )
})

test('ohne Mietverhältnis ist die Antwort leer und kein Fehler', () => {
  const { vermietung, einheiten } = bestand()

  // Die selbstgenutzte Einheit: hier erfasst die verwaltende Person weiterhin
  // von Hand, und ein leerer Vorschlag spricht sie nicht als Fehler an.
  const vorschlag = zurEinheit(vermietung, einheiten[1] ?? 0, 2026)

  assert.equal(vorschlag.anzahl, null)
  assert.deepEqual(vorschlag.zeitraeume, [])
})

test('der Vorschlag nennt jede Einheit der Periode', () => {
  const { vermietung, einheiten } = bestand()

  assert.deepEqual(
    vermietung.personenzahlvorschlaege(2026).map((eintrag) => eintrag.einheitId),
    einheiten,
  )
})

test('ein Mietverhältnis einer anderen Periode geht nicht ein', () => {
  const { gemeinschaft, vermietung, einheiten } = bestand()
  const einheitId = einheiten[0] ?? 0
  gemeinschaft.wirtschaftsperiodeAnlegen(2027)
  vermietung.mietverhaeltnisAnlegen({
    ...beispielmietverhaeltnis(einheitId, 3),
    beginn: '2027-01-01',
  })

  assert.equal(zurEinheit(vermietung, einheitId, 2026).anzahl, null)
  assert.equal(zurEinheit(vermietung, einheitId, 2027).anzahl, 3)
})

test('ohne Jahresangabe gilt die jüngste Periode', () => {
  const { gemeinschaft, vermietung, einheiten } = bestand()
  const einheitId = einheiten[0] ?? 0
  gemeinschaft.wirtschaftsperiodeAnlegen(2027)
  vermietung.mietverhaeltnisAnlegen({
    ...beispielmietverhaeltnis(einheitId, 5),
    beginn: '2027-01-01',
  })

  assert.equal(zurEinheit(vermietung, einheitId).anzahl, 5)
})

test('eine unbekannte Periode wird abgewiesen, keine angelegte bleibt leer', () => {
  const { vermietung } = bestand()

  assert.throws(
    () => vermietung.personenzahlvorschlaege(2019),
    (fehler: unknown) => fehler instanceof Eingabefehler,
  )

  const { vermietung: ohnePeriode } = frischeKontexte()
  assert.deepEqual(ohnePeriode.personenzahlvorschlaege(), [])
})

test('der Vorschlag schreibt nichts in die Gemeinschaft', () => {
  const { gemeinschaft, vermietung, einheiten } = bestand()
  const einheitId = einheiten[0] ?? 0
  vermietung.mietverhaeltnisAnlegen(beispielmietverhaeltnis(einheitId, 3))

  // Er ist eine Auskunft; das Festlegen bleibt ein Befehl der Gemeinschaft, den
  // die verwaltende Person auslöst (ADR-0012).
  vermietung.personenzahlvorschlaege(2026)
  assert.deepEqual(gemeinschaft.verteilung(2026).personenzahlen, [])

  gemeinschaft.personenzahlenFestlegen(2026, [{ einheitId, anzahl: 3 }])
  assert.deepEqual(gemeinschaft.verteilung(2026).personenzahlen, [{ einheitId, anzahl: 3 }])
})
