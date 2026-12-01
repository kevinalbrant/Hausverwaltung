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
 * Die geleistete Vorauszahlung an Seam B.
 *
 * Ohne sie behauptet das Blatt Zahlungen, die das System nicht kennt: es
 * rechnet aus dem Monatsbetrag des Mietvertrags und weist auch dem, der vier
 * Monate nicht gezahlt hat, zwölf Monate aus.
 *
 * Gerechnet wird wie in `betriebskostenabrechnung.test.ts`: 7.300 € auf acht
 * Einheiten nach `einheitenzahl` ergeben 912,50 € je Einheit.
 */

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

function bestand(): Bestand {
  const { gemeinschaft, vermietung } = frischeKontexte()
  gemeinschaft.stammdatenPflegen(beispielStammdaten)
  const einheiten = legeAchtEinheitenAn(gemeinschaft)
  gemeinschaft.wirtschaftsperiodeAnlegen(2026)

  return {
    gemeinschaft,
    vermietung,
    einheiten,
    einheitId: einheiten[0] ?? 0,
    bankkontoId: gemeinschaft.bankkontoAnlegen(beispielBankkonto),
  }
}

/** Eine umlagefähige Kostenart, ein Aufwand von 7.300 € und der Abschluss. */
function buchenUndAbschliessen(aufbau: Bestand): void {
  const { gemeinschaft, bankkontoId } = aufbau
  const gartenpflege = gemeinschaft.kostenartAnlegen({ bezeichnung: 'Gartenpflege' })
  gemeinschaft.umlageschluesselFestlegen(2026, gartenpflege, { typ: 'einheitenzahl' })
  gemeinschaft.buchungErfassen({
    jahr: 2026,
    datum: '2026-05-01',
    betragCent: -730000,
    bankkontoId,
    kostenartId: gartenpflege,
    text: 'Gartenpflege 2026',
  })
  gemeinschaft.wirtschaftsperiodeAbschliessen(2026)
}

/** Eine Abrechnung mit erfasstem Heizkostenbetrag — der Regelfall hier. */
function abrechnungMitHeizkosten(
  aufbau: Bestand,
  mietverhaeltnisId: number,
): Betriebskostenabrechnung {
  aufbau.vermietung.heizkostenbetragErfassen({
    jahr: 2026,
    ziel: { art: 'mietverhaeltnis', mietverhaeltnisId },
    betragCent: 84000,
  })
  return aufbau.vermietung.betriebskostenabrechnung(mietverhaeltnisId, 2026)
}

test('ohne erfassten Wert gilt die vereinbarte Vorauszahlung, mit ihrer Rechnung', () => {
  const aufbau = bestand()
  const id = aufbau.vermietung.mietverhaeltnisAnlegen(beispielmietverhaeltnis(aufbau.einheitId))
  buchenUndAbschliessen(aufbau)

  const abrechnung = abrechnungMitHeizkosten(aufbau, id)

  // Für pünktlich zahlende Mieter ändert sich nichts: die Regel aus Ticket 16
  // bleibt unverändert.
  assert.deepEqual(abrechnung.betriebskostenvorauszahlung, {
    herkunft: 'vereinbart',
    betragCent: 12 * 9000,
    monatlichCent: 9000,
    monate: 12,
  })
  assert.deepEqual(abrechnung.heizkostenvorauszahlung, {
    herkunft: 'vereinbart',
    betragCent: 12 * 6500,
    monatlichCent: 6500,
    monate: 12,
  })
})

test('bei angebrochenem Monat nennt die vereinbarte Angabe keine Monatszahl', () => {
  const aufbau = bestand()
  const id = aufbau.vermietung.mietverhaeltnisAnlegen({
    ...beispielmietverhaeltnis(aufbau.einheitId),
    beginn: '2026-04-15',
  })
  buchenUndAbschliessen(aufbau)

  const angabe = abrechnungMitHeizkosten(aufbau, id).betriebskostenvorauszahlung

  // „11,53 × 90,00 €" wäre eine Rechnung, die niemand so angestellt hat.
  assert.equal(angabe.herkunft, 'vereinbart')
  assert.equal(angabe.herkunft === 'vereinbart' ? angabe.monate : 0, null)
})

test('ein erfasster Wert schlägt den abgeleiteten und wirkt auf den Saldo', () => {
  const aufbau = bestand()
  const { vermietung } = aufbau
  const id = vermietung.mietverhaeltnisAnlegen(beispielmietverhaeltnis(aufbau.einheitId))
  buchenUndAbschliessen(aufbau)

  const vorher = abrechnungMitHeizkosten(aufbau, id)

  // Vier Monate nicht gezahlt: acht Monatsbeträge sind angekommen.
  vermietung.geleisteteVorauszahlungErfassen({
    jahr: 2026,
    mietverhaeltnisId: id,
    art: 'betriebskosten',
    betragCent: 8 * 9000,
  })

  const abrechnung = vermietung.betriebskostenabrechnung(id, 2026)
  assert.deepEqual(abrechnung.betriebskostenvorauszahlung, {
    herkunft: 'geleistet',
    betragCent: 8 * 9000,
  })
  assert.equal(abrechnung.vorauszahlungenCent, 8 * 9000 + 12 * 6500)
  // Der Fehlbetrag wirkt auf den Saldo — als eigene Zeile steht er nirgends.
  assert.equal(abrechnung.saldoCent, vorher.saldoCent - 4 * 9000)
})

test('erfasst wird getrennt nach Art', () => {
  const aufbau = bestand()
  const { vermietung } = aufbau
  const id = vermietung.mietverhaeltnisAnlegen(beispielmietverhaeltnis(aufbau.einheitId))
  buchenUndAbschliessen(aufbau)

  // Der Mieter hat die Heizkosten gezahlt und die Betriebskosten nicht.
  vermietung.geleisteteVorauszahlungErfassen({
    jahr: 2026,
    mietverhaeltnisId: id,
    art: 'heizkosten',
    betragCent: 12 * 6500,
  })

  const abrechnung = abrechnungMitHeizkosten(aufbau, id)
  assert.equal(abrechnung.betriebskostenvorauszahlung.herkunft, 'vereinbart')
  assert.equal(abrechnung.heizkostenvorauszahlung.herkunft, 'geleistet')
})

test('ein erfasster Wert von null ist etwas anderes als kein erfasster Wert', () => {
  const aufbau = bestand()
  const { vermietung } = aufbau
  const id = vermietung.mietverhaeltnisAnlegen(beispielmietverhaeltnis(aufbau.einheitId))
  buchenUndAbschliessen(aufbau)

  vermietung.geleisteteVorauszahlungErfassen({
    jahr: 2026,
    mietverhaeltnisId: id,
    art: 'betriebskosten',
    betragCent: 0,
  })

  // „Hat nichts gezahlt" ist abbildbar und nicht dasselbe wie „nichts erfasst".
  const erfasst = abrechnungMitHeizkosten(aufbau, id).betriebskostenvorauszahlung
  assert.deepEqual(erfasst, { herkunft: 'geleistet', betragCent: 0 })

  vermietung.geleisteteVorauszahlungEntfernen(2026, id, 'betriebskosten')
  const entfernt = vermietung.betriebskostenabrechnung(id, 2026).betriebskostenvorauszahlung
  assert.equal(entfernt.herkunft, 'vereinbart')
  assert.equal(entfernt.betragCent, 12 * 9000)
})

test('ein erneutes Erfassen ersetzt den Wert', () => {
  const aufbau = bestand()
  const { vermietung } = aufbau
  const id = vermietung.mietverhaeltnisAnlegen(beispielmietverhaeltnis(aufbau.einheitId))
  buchenUndAbschliessen(aufbau)

  for (const betragCent of [1000, 2000]) {
    vermietung.geleisteteVorauszahlungErfassen({
      jahr: 2026,
      mietverhaeltnisId: id,
      art: 'betriebskosten',
      betragCent,
    })
  }

  assert.equal(abrechnungMitHeizkosten(aufbau, id).betriebskostenvorauszahlung.betragCent, 2000)
})

test('ein Ziel, das die Periode nicht kennt, wird abgewiesen', () => {
  const aufbau = bestand()
  const { gemeinschaft, vermietung } = aufbau
  gemeinschaft.wirtschaftsperiodeAnlegen(2027)
  const id = vermietung.mietverhaeltnisAnlegen({
    ...beispielmietverhaeltnis(aufbau.einheitId),
    beginn: '2027-01-01',
  })

  // Das Mietverhältnis bestand 2026 nicht: ein Wert darauf ginge in keine
  // Abrechnung ein, und wer ihn erfasst hat, hielte ihn für wirksam.
  assert.throws(
    () =>
      vermietung.geleisteteVorauszahlungErfassen({
        jahr: 2026,
        mietverhaeltnisId: id,
        art: 'betriebskosten',
        betragCent: 1000,
      }),
    (fehler: unknown) => fehler instanceof Eingabefehler,
  )
  assert.throws(
    () =>
      vermietung.geleisteteVorauszahlungErfassen({
        jahr: 2026,
        mietverhaeltnisId: 999,
        art: 'betriebskosten',
        betragCent: 1000,
      }),
    (fehler: unknown) => fehler instanceof Eingabefehler,
  )
})

test('unbrauchbare Angaben werden abgewiesen', () => {
  const aufbau = bestand()
  const { vermietung } = aufbau
  const id = vermietung.mietverhaeltnisAnlegen(beispielmietverhaeltnis(aufbau.einheitId))

  for (const betragCent of [90.5, -9000, Number.NaN, '9000' as never]) {
    assert.throws(
      () =>
        vermietung.geleisteteVorauszahlungErfassen({
          jahr: 2026,
          mietverhaeltnisId: id,
          art: 'betriebskosten',
          betragCent,
        }),
      (fehler: unknown) => fehler instanceof Eingabefehler,
      `erwartet für ${String(betragCent)}`,
    )
  }

  assert.throws(
    () =>
      vermietung.geleisteteVorauszahlungErfassen({
        jahr: 2026,
        mietverhaeltnisId: id,
        art: 'kaltmiete' as never,
        betragCent: 1000,
      }),
    (fehler: unknown) => fehler instanceof Eingabefehler,
  )
  assert.throws(
    () =>
      vermietung.geleisteteVorauszahlungErfassen({
        jahr: 2019,
        mietverhaeltnisId: id,
        art: 'betriebskosten',
        betragCent: 1000,
      }),
    (fehler: unknown) => fehler instanceof Eingabefehler,
  )
})

test('ein verschobenes Mietverhältnis lässt den Wert verwaist zurück — sichtbar und entfernbar', () => {
  const aufbau = bestand()
  const { vermietung } = aufbau
  const id = vermietung.mietverhaeltnisAnlegen(beispielmietverhaeltnis(aufbau.einheitId))
  buchenUndAbschliessen(aufbau)
  vermietung.geleisteteVorauszahlungErfassen({
    jahr: 2026,
    mietverhaeltnisId: id,
    art: 'betriebskosten',
    betragCent: 5000,
  })

  // Nachträglich aus dem Jahr geschoben: der erfasste Wert geht in keine
  // Abrechnung mehr ein und darf deshalb nicht stillschweigend verschwinden.
  aufbau.gemeinschaft.wirtschaftsperiodeAnlegen(2027)
  vermietung.mietverhaeltnisAendern(id, {
    ...beispielmietverhaeltnis(aufbau.einheitId),
    beginn: '2027-01-01',
  })

  const uebersicht = vermietung.betriebskostenabrechnungen(2026)
  assert.deepEqual(uebersicht.verwaisteVorauszahlungen, [
    { mietverhaeltnisId: id, art: 'betriebskosten', betragCent: 5000 },
  ])

  vermietung.geleisteteVorauszahlungEntfernen(2026, id, 'betriebskosten')
  assert.deepEqual(vermietung.betriebskostenabrechnungen(2026).verwaisteVorauszahlungen, [])
})

test('die Übersicht zeigt, für welche Mietverhältnisse ein Wert erfasst ist', () => {
  const aufbau = bestand()
  const { vermietung, einheiten } = aufbau
  const mitWert = vermietung.mietverhaeltnisAnlegen(beispielmietverhaeltnis(einheiten[0] ?? 0))
  const ohneWert = vermietung.mietverhaeltnisAnlegen(beispielmietverhaeltnis(einheiten[1] ?? 0))
  buchenUndAbschliessen(aufbau)
  vermietung.geleisteteVorauszahlungErfassen({
    jahr: 2026,
    mietverhaeltnisId: mitWert,
    art: 'betriebskosten',
    betragCent: 5000,
  })

  assert.deepEqual(
    vermietung.betriebskostenabrechnungen(2026).abrechnungen.map((abrechnung) => [
      abrechnung.mietverhaeltnis.id,
      abrechnung.betriebskostenvorauszahlung.herkunft,
      abrechnung.heizkostenvorauszahlung.herkunft,
    ]),
    [
      [mitWert, 'geleistet', 'vereinbart'],
      [ohneWert, 'vereinbart', 'vereinbart'],
    ],
  )
})

test('ein Mietverhältnis ist löschbar, solange nichts daran hängt', () => {
  const aufbau = bestand()
  const { vermietung, einheiten } = aufbau

  const frei = vermietung.mietverhaeltnisAnlegen(beispielmietverhaeltnis(einheiten[1] ?? 0))
  vermietung.mietverhaeltnisLoeschen(frei)
  assert.equal(anzahl(vermietung), 0)

  const id = vermietung.mietverhaeltnisAnlegen(beispielmietverhaeltnis(aufbau.einheitId))
  vermietung.geleisteteVorauszahlungErfassen({
    jahr: 2026,
    mietverhaeltnisId: id,
    art: 'betriebskosten',
    betragCent: 1,
  })
  assert.throws(() => vermietung.mietverhaeltnisLoeschen(id), Eingabefehler)
  assert.equal(anzahl(vermietung), 1)

  vermietung.geleisteteVorauszahlungEntfernen(2026, id, 'betriebskosten')
  vermietung.heizkostenbetragErfassen({
    jahr: 2026,
    ziel: { art: 'mietverhaeltnis', mietverhaeltnisId: id },
    betragCent: 100,
  })
  assert.throws(() => vermietung.mietverhaeltnisLoeschen(id), Eingabefehler)
})

const anzahl = (vermietung: VermietungAnwendung): number =>
  vermietung.mietverhaeltnisse(2026).jeEinheit.flatMap((e) => e.mietverhaeltnisse).length
