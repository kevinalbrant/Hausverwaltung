import assert from 'node:assert/strict'
import test from 'node:test'

import { gemeinschaftAnwendung } from '../../src/gemeinschaft/anwendung.ts'
import {
  Eingabefehler,
  vermietungAnwendung,
  type Heizkostenuebersicht,
  type MietverhaeltnisEingabe,
  type VermietungAnwendung,
} from '../../src/vermietung/anwendung.ts'
import {
  beispielStammdaten,
  frischeDatenbankdatei,
  frischeKontexte,
  legeAchtEinheitenAn,
} from '../hilfen/anwendung.ts'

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

/** Der Bestand, auf dem jeder Test aufsetzt: acht Einheiten und eine Periode. */
function bestand(jahr = 2026): {
  readonly vermietung: VermietungAnwendung
  readonly einheiten: readonly number[]
  readonly gemeinschaft: ReturnType<typeof gemeinschaftAnwendung>
} {
  const { gemeinschaft, vermietung } = frischeKontexte()
  gemeinschaft.stammdatenPflegen(beispielStammdaten)
  const einheiten = legeAchtEinheitenAn(gemeinschaft)
  gemeinschaft.wirtschaftsperiodeAnlegen(jahr)
  return { vermietung, einheiten, gemeinschaft }
}

/** Die Zeile der Einheit in der Heizkostenaufstellung. */
function zurEinheit(
  vermietung: VermietungAnwendung,
  einheitId: number,
  jahr?: number,
): Heizkostenuebersicht['jeEinheit'][number] {
  const zeile = vermietung.heizkosten(jahr).jeEinheit.find((eintrag) => eintrag.einheit.id === einheitId)
  assert.ok(zeile !== undefined, `Einheit ${einheitId} fehlt in der Aufstellung`)
  return zeile
}

test('ohne Mietverhältnis steht der Einheit ein Zeitraum über die ganze Periode offen', () => {
  const { vermietung, einheiten } = bestand()

  const uebersicht = vermietung.heizkosten()

  assert.equal(uebersicht.jahr, 2026)
  assert.deepEqual(uebersicht.jahre, [2026])
  assert.equal(uebersicht.jeEinheit.length, einheiten.length)
  assert.equal(uebersicht.summeCent, 0)

  const [zeitraum, ...weitere] = zurEinheit(vermietung, einheiten[0] ?? 0).zeitraeume
  assert.deepEqual(weitere, [])
  assert.deepEqual(zeitraum?.ziel, { art: 'einheit', einheitId: einheiten[0] })
  assert.equal(zeitraum?.mieter, null)
  assert.equal(zeitraum?.von, '2026-01-01')
  assert.equal(zeitraum?.bis, '2026-12-31')
  assert.equal(zeitraum?.tage, 365)
  assert.equal(zeitraum?.betragCent, null)
})

test('für eine Einheit ohne Mietverhältnis ist ein Heizkostenbetrag erfass- und änderbar', () => {
  const { vermietung, einheiten } = bestand()
  const einheitId = einheiten[0] ?? 0

  vermietung.heizkostenbetragErfassen({
    jahr: 2026,
    ziel: { art: 'einheit', einheitId },
    betragCent: 84250,
  })
  assert.equal(zurEinheit(vermietung, einheitId).zeitraeume[0]?.betragCent, 84250)

  vermietung.heizkostenbetragErfassen({
    jahr: 2026,
    ziel: { art: 'einheit', einheitId },
    betragCent: 79900,
  })

  const zeile = zurEinheit(vermietung, einheitId)
  assert.equal(zeile.zeitraeume.length, 1)
  assert.equal(zeile.zeitraeume[0]?.betragCent, 79900)
  assert.equal(zeile.summeCent, 79900)
})

test('besteht ein Mietverhältnis, hängt der Betrag an ihm und nicht an der Einheit', () => {
  const { vermietung, einheiten } = bestand()
  const einheitId = einheiten[0] ?? 0
  const id = vermietung.mietverhaeltnisAnlegen(beispielmietverhaeltnis(einheitId))

  vermietung.heizkostenbetragErfassen({
    jahr: 2026,
    ziel: { art: 'mietverhaeltnis', mietverhaeltnisId: id },
    betragCent: 91300,
  })

  const [zeitraum, ...weitere] = zurEinheit(vermietung, einheitId).zeitraeume
  assert.deepEqual(weitere, [], 'eine durchgehend vermietete Einheit hat nur den einen Zeitraum')
  assert.deepEqual(zeitraum?.ziel, { art: 'mietverhaeltnis', mietverhaeltnisId: id })
  assert.equal(zeitraum?.mieter?.name, 'Katrin Uhlig')
  assert.equal(zeitraum?.tage, 365)
  assert.equal(zeitraum?.betragCent, 91300)
})

test('bei einem Mieterwechsel ist der Betrag je Nutzungszeitraum getrennt erfassbar', () => {
  const { vermietung, einheiten } = bestand()
  const einheitId = einheiten[0] ?? 0
  const vorlage = beispielmietverhaeltnis(einheitId)

  const vornutzer = vermietung.mietverhaeltnisAnlegen({
    ...vorlage,
    beginn: '2026-01-01',
    ende: '2026-06-30',
  })
  const nachnutzer = vermietung.mietverhaeltnisAnlegen({
    ...vorlage,
    mieter: {
      name: 'Bernd Sasse',
      anschrift: { strasse: 'Lindenstraße 7', plz: '30159', ort: 'Hannover' },
    },
    beginn: '2026-07-01',
    ende: null,
  })

  vermietung.heizkostenbetragErfassen({
    jahr: 2026,
    ziel: { art: 'mietverhaeltnis', mietverhaeltnisId: vornutzer },
    betragCent: 52000,
  })
  vermietung.heizkostenbetragErfassen({
    jahr: 2026,
    ziel: { art: 'mietverhaeltnis', mietverhaeltnisId: nachnutzer },
    betragCent: 39250,
  })

  const zeile = zurEinheit(vermietung, einheitId)
  assert.equal(zeile.zeitraeume.length, 2)
  assert.deepEqual(
    zeile.zeitraeume.map((zeitraum) => [zeitraum.mieter?.name, zeitraum.tage, zeitraum.betragCent]),
    [
      ['Katrin Uhlig', 181, 52000],
      ['Bernd Sasse', 184, 39250],
    ],
  )
  assert.equal(zeile.summeCent, 91250)
})

test('die Tage ohne Mietverhältnis stehen als eigener Zeitraum daneben', () => {
  const { vermietung, einheiten } = bestand()
  const einheitId = einheiten[0] ?? 0

  // Vermietet erst ab dem 1. April: die ersten drei Monate nutzt der Eigentümer
  // selbst, und der Ablesedienst weist auch dafür einen Betrag aus.
  vermietung.mietverhaeltnisAnlegen({
    ...beispielmietverhaeltnis(einheitId),
    beginn: '2026-04-01',
    ende: null,
  })

  const zeitraeume = zurEinheit(vermietung, einheitId).zeitraeume
  assert.equal(zeitraeume.length, 2)
  assert.deepEqual(zeitraeume[0]?.ziel, { art: 'einheit', einheitId })
  assert.equal(zeitraeume[0]?.mieter, null)
  assert.deepEqual(
    [zeitraeume[0]?.von, zeitraeume[0]?.bis, zeitraeume[0]?.tage],
    ['2026-01-01', '2026-03-31', 90],
  )
  assert.equal(zeitraeume[1]?.tage, 275)
  // Eine Lücke ist ein Zeitraum und keine Unterbrechung.
  assert.deepEqual(zeitraeume.map((zeitraum) => zeitraum.unterbrochen), [false, false])

  vermietung.heizkostenbetragErfassen({
    jahr: 2026,
    ziel: { art: 'einheit', einheitId },
    betragCent: 41000,
  })
  assert.equal(zurEinheit(vermietung, einheitId).zeitraeume[0]?.betragCent, 41000)
})

test('mehrere Lücken einer Periode sind ein Zeitraum, dessen Tage nur die Lücken zählen', () => {
  const { vermietung, einheiten } = bestand()
  const einheitId = einheiten[0] ?? 0
  const vorlage = beispielmietverhaeltnis(einheitId)

  // Das ganze Jahr nicht vermietet: ein Zeitraum am Stück, nicht unterbrochen.
  assert.equal(zurEinheit(vermietung, einheiten[1] ?? 0).zeitraeume[0]?.unterbrochen, false)

  vermietung.mietverhaeltnisAnlegen({ ...vorlage, beginn: '2026-02-01', ende: '2026-03-31' })
  vermietung.mietverhaeltnisAnlegen({ ...vorlage, beginn: '2026-09-01', ende: '2026-11-30' })

  const [leerstand] = zurEinheit(vermietung, einheitId).zeitraeume
  assert.deepEqual(leerstand?.ziel, { art: 'einheit', einheitId })
  // Januar, April bis August und Dezember: 31 + 153 + 31.
  assert.deepEqual([leerstand?.von, leerstand?.bis, leerstand?.tage], ['2026-01-01', '2026-12-31', 215])
  assert.equal(leerstand?.unterbrochen, true)
})

test('eine durchgehend vermietete Einheit nimmt keinen Betrag auf die Einheit selbst an', () => {
  const { vermietung, einheiten } = bestand()
  const einheitId = einheiten[0] ?? 0
  vermietung.mietverhaeltnisAnlegen(beispielmietverhaeltnis(einheitId))

  assert.throws(
    () =>
      vermietung.heizkostenbetragErfassen({
        jahr: 2026,
        ziel: { art: 'einheit', einheitId },
        betragCent: 41000,
      }),
    (fehler: unknown) => fehler instanceof Eingabefehler,
  )
})

test('die Beträge sind Ganzzahlen in Cent', () => {
  const { vermietung, einheiten } = bestand()
  const einheitId = einheiten[0] ?? 0

  for (const betragCent of [84.25, -84.25, Number.NaN, '84250' as never]) {
    assert.throws(
      () =>
        vermietung.heizkostenbetragErfassen({
          jahr: 2026,
          ziel: { art: 'einheit', einheitId },
          betragCent,
        }),
      (fehler: unknown) => fehler instanceof Eingabefehler,
      `erwartet für ${String(betragCent)}`,
    )
  }

  assert.equal(zurEinheit(vermietung, einheitId).zeitraeume[0]?.betragCent, null)
})

test('null ist ein erfasster Betrag und keine fehlende Angabe', () => {
  const { vermietung, einheiten } = bestand()
  const einheitId = einheiten[0] ?? 0

  vermietung.heizkostenbetragErfassen({
    jahr: 2026,
    ziel: { art: 'einheit', einheitId },
    betragCent: 0,
  })

  assert.equal(zurEinheit(vermietung, einheitId).zeitraeume[0]?.betragCent, 0)
})

test('ein erfasster Betrag lässt sich wieder entfernen, und das Entfernen wiederholen', () => {
  const { vermietung, einheiten } = bestand()
  const einheitId = einheiten[0] ?? 0
  const ziel = { art: 'einheit', einheitId } as const

  vermietung.heizkostenbetragErfassen({ jahr: 2026, ziel, betragCent: 84250 })
  vermietung.heizkostenbetragEntfernen(2026, ziel)
  vermietung.heizkostenbetragEntfernen(2026, ziel)

  assert.equal(zurEinheit(vermietung, einheitId).zeitraeume[0]?.betragCent, null)
  assert.equal(vermietung.heizkosten().summeCent, 0)
})

test('ein Betrag, dem sein Zeitraum abhandenkommt, wird angezeigt und ist entfernbar', () => {
  const { vermietung, einheiten } = bestand()
  const einheitId = einheiten[0] ?? 0
  const ziel = { art: 'einheit', einheitId } as const

  // Für die Einheit gibt es einen Zeitraum, solange sie nicht durchgehend
  // vermietet ist.
  vermietung.heizkostenbetragErfassen({ jahr: 2026, ziel, betragCent: 41000 })

  // Ein Mietverhältnis über das ganze Jahr nimmt ihn ihr wieder weg. Der
  // erfasste Betrag steht damit ohne Zeile da — angezeigt, nicht verschwunden.
  vermietung.mietverhaeltnisAnlegen(beispielmietverhaeltnis(einheitId))

  const uebersicht = vermietung.heizkosten()
  assert.deepEqual(uebersicht.verwaisteBetraege, [{ ziel, betragCent: 41000 }])
  assert.equal(uebersicht.summeCent, 0, 'ein verwaister Betrag geht in keine Summe ein')
  assert.equal(zurEinheit(vermietung, einheitId).zeitraeume.length, 1)

  vermietung.heizkostenbetragEntfernen(2026, ziel)
  assert.deepEqual(vermietung.heizkosten().verwaisteBetraege, [])
})

test('die Zahl der offenen Zeiträume steht neben der Summe', () => {
  const { vermietung, einheiten } = bestand()
  const einheitId = einheiten[0] ?? 0

  assert.equal(vermietung.heizkosten().offeneZeitraeume, einheiten.length)

  vermietung.heizkostenbetragErfassen({
    jahr: 2026,
    ziel: { art: 'einheit', einheitId },
    betragCent: 0,
  })

  // Null Cent ist eine Angabe: der Zeitraum ist danach nicht mehr offen,
  // obwohl die Summe unverändert bleibt.
  const uebersicht = vermietung.heizkosten()
  assert.equal(uebersicht.offeneZeitraeume, einheiten.length - 1)
  assert.equal(uebersicht.summeCent, 0)
})

test('die Summen stehen je Einheit und für die ganze Periode', () => {
  const { vermietung, einheiten } = bestand()
  const erste = einheiten[0] ?? 0
  const zweite = einheiten[1] ?? 0
  const vorlage = beispielmietverhaeltnis(erste)

  const vornutzer = vermietung.mietverhaeltnisAnlegen({
    ...vorlage,
    beginn: '2026-01-01',
    ende: '2026-06-30',
  })
  const nachnutzer = vermietung.mietverhaeltnisAnlegen({ ...vorlage, beginn: '2026-07-01' })

  vermietung.heizkostenbetragErfassen({
    jahr: 2026,
    ziel: { art: 'mietverhaeltnis', mietverhaeltnisId: vornutzer },
    betragCent: 52000,
  })
  vermietung.heizkostenbetragErfassen({
    jahr: 2026,
    ziel: { art: 'mietverhaeltnis', mietverhaeltnisId: nachnutzer },
    betragCent: 39250,
  })
  vermietung.heizkostenbetragErfassen({
    jahr: 2026,
    ziel: { art: 'einheit', einheitId: zweite },
    betragCent: 63000,
  })

  const uebersicht = vermietung.heizkosten()
  assert.equal(zurEinheit(vermietung, erste).summeCent, 91250)
  assert.equal(zurEinheit(vermietung, zweite).summeCent, 63000)
  assert.equal(uebersicht.summeCent, 154250)
  assert.equal(
    uebersicht.jeEinheit.reduce((summe, zeile) => summe + zeile.summeCent, 0),
    uebersicht.summeCent,
  )
})

test('derselbe Mieter bekommt in jeder Periode einen eigenen Betrag', () => {
  const { vermietung, einheiten, gemeinschaft } = bestand()
  const einheitId = einheiten[0] ?? 0
  gemeinschaft.wirtschaftsperiodeAnlegen(2027)
  const id = vermietung.mietverhaeltnisAnlegen(beispielmietverhaeltnis(einheitId))
  const ziel = { art: 'mietverhaeltnis', mietverhaeltnisId: id } as const

  vermietung.heizkostenbetragErfassen({ jahr: 2026, ziel, betragCent: 91300 })
  vermietung.heizkostenbetragErfassen({ jahr: 2027, ziel, betragCent: 88700 })

  assert.equal(zurEinheit(vermietung, einheitId, 2026).zeitraeume[0]?.betragCent, 91300)
  assert.equal(zurEinheit(vermietung, einheitId, 2027).zeitraeume[0]?.betragCent, 88700)
})

test('ein Betrag auf ein Mietverhältnis außerhalb der Periode wird abgewiesen', () => {
  const { vermietung, einheiten, gemeinschaft } = bestand()
  gemeinschaft.wirtschaftsperiodeAnlegen(2025)
  const id = vermietung.mietverhaeltnisAnlegen({
    ...beispielmietverhaeltnis(einheiten[0] ?? 0),
    beginn: '2026-01-01',
    ende: '2026-12-31',
  })

  assert.throws(
    () =>
      vermietung.heizkostenbetragErfassen({
        jahr: 2025,
        ziel: { art: 'mietverhaeltnis', mietverhaeltnisId: id },
        betragCent: 12000,
      }),
    (fehler: unknown) => fehler instanceof Eingabefehler,
  )
})

test('unbekannte Periode, Einheit oder Mietverhältnis werden abgewiesen', () => {
  const { vermietung, einheiten } = bestand()
  const einheitId = einheiten[0] ?? 0

  for (const eingabe of [
    { jahr: 1999, ziel: { art: 'einheit', einheitId }, betragCent: 1000 },
    { jahr: 2026, ziel: { art: 'einheit', einheitId: 999 }, betragCent: 1000 },
    { jahr: 2026, ziel: { art: 'mietverhaeltnis', mietverhaeltnisId: 999 }, betragCent: 1000 },
    { jahr: 2026, ziel: { art: 'unfug' } as never, betragCent: 1000 },
  ] as const) {
    assert.throws(
      () => vermietung.heizkostenbetragErfassen(eingabe),
      (fehler: unknown) => fehler instanceof Eingabefehler,
      `erwartet für ${JSON.stringify(eingabe)}`,
    )
  }

  assert.throws(
    () => vermietung.heizkosten(1999),
    (fehler: unknown) => fehler instanceof Eingabefehler,
  )
})

test('ohne angelegte Wirtschaftsperiode ist die Auskunft leer statt ein Fehler', () => {
  const { gemeinschaft, vermietung } = frischeKontexte()
  gemeinschaft.stammdatenPflegen(beispielStammdaten)

  const uebersicht = vermietung.heizkosten()

  assert.equal(uebersicht.jahr, null)
  assert.deepEqual(uebersicht.jahre, [])
  assert.deepEqual(uebersicht.jeEinheit, [])
  assert.equal(uebersicht.summeCent, 0)
})

test('der Abschluss der Wirtschaftsperiode hindert das Erfassen nicht', () => {
  const { vermietung, einheiten, gemeinschaft } = bestand()
  const einheitId = einheiten[0] ?? 0
  gemeinschaft.wirtschaftsperiodeAbschliessen(2026)

  // Die Heizkostenabrechnung des Ablesedienstes kommt fast immer nach dem
  // Abschluss — wäre sie danach gesperrt, ließe sie sich nie erfassen.
  vermietung.heizkostenbetragErfassen({
    jahr: 2026,
    ziel: { art: 'einheit', einheitId },
    betragCent: 84250,
  })

  assert.equal(zurEinheit(vermietung, einheitId).zeitraeume[0]?.betragCent, 84250)
})

test('die Heizkostenbeträge überstehen einen Neustart der Anwendung', () => {
  const datei = frischeDatenbankdatei()

  const gemeinschaft = gemeinschaftAnwendung(datei)
  const einheiten = legeAchtEinheitenAn(gemeinschaft)
  gemeinschaft.wirtschaftsperiodeAnlegen(2026)
  gemeinschaft.schliessen()

  const ersterStart = vermietungAnwendung(datei)
  ersterStart.heizkostenbetragErfassen({
    jahr: 2026,
    ziel: { art: 'einheit', einheitId: einheiten[0] ?? 0 },
    betragCent: 84250,
  })
  const vorher = ersterStart.heizkosten()
  ersterStart.schliessen()

  const zweiterStart = vermietungAnwendung(datei)
  try {
    assert.deepEqual(zweiterStart.heizkosten(), vorher)
  } finally {
    zweiterStart.schliessen()
  }
})

test('im Kontext Gemeinschaft ist kein Heizkostenbetrag sichtbar', () => {
  const { vermietung, einheiten, gemeinschaft } = bestand()
  vermietung.heizkostenbetragErfassen({
    jahr: 2026,
    ziel: { art: 'einheit', einheitId: einheiten[0] ?? 0 },
    betragCent: 84250,
  })

  const auskuenfte = JSON.stringify([
    gemeinschaft.verteilung(2026),
    gemeinschaft.jahresabrechnung(2026),
    gemeinschaft.wirtschaftsplan(2026),
  ])

  assert.ok(!/heizkosten/i.test(auskuenfte), 'ein Heizkostenbetrag steht in einer Auskunft der Gemeinschaft')
  assert.equal('heizkosten' in gemeinschaft, false)
})

test('ein negativer Betrag ist eine Gutschrift des Ablesedienstes und erfassbar', () => {
  const { vermietung, einheiten } = bestand()
  const einheitId = einheiten[0] ?? 0

  vermietung.heizkostenbetragErfassen({
    jahr: 2026,
    ziel: { art: 'einheit', einheitId },
    betragCent: -1200,
  })

  const zeile = zurEinheit(vermietung, einheitId)
  assert.equal(zeile.zeitraeume[0]?.betragCent, -1200)
  assert.equal(zeile.summeCent, -1200)
  assert.equal(vermietung.heizkosten(2026).summeCent, -1200)
})

test('eine Gutschrift ist eine vollwertige Angabe und zählt nicht zu den offenen', () => {
  const { vermietung, einheiten } = bestand()
  const [erste, zweite] = einheiten

  vermietung.heizkostenbetragErfassen({
    jahr: 2026,
    ziel: { art: 'einheit', einheitId: erste ?? 0 },
    betragCent: -1200,
  })

  // Sieben der acht Einheiten tragen noch keinen Betrag; die mit der Gutschrift
  // ist keine davon.
  const uebersicht = vermietung.heizkosten(2026)
  assert.equal(uebersicht.offeneZeitraeume, einheiten.length - 1)
  assert.equal(zurEinheit(vermietung, zweite ?? 0).zeitraeume[0]?.betragCent, null)
})

test('eine Gutschrift ist wieder änderbar und entfernbar wie jeder Betrag', () => {
  const { vermietung, einheiten } = bestand()
  const einheitId = einheiten[0] ?? 0
  const ziel = { art: 'einheit', einheitId } as const

  vermietung.heizkostenbetragErfassen({ jahr: 2026, ziel, betragCent: -1200 })
  vermietung.heizkostenbetragErfassen({ jahr: 2026, ziel, betragCent: -800 })
  assert.equal(zurEinheit(vermietung, einheitId).zeitraeume[0]?.betragCent, -800)

  vermietung.heizkostenbetragEntfernen(2026, ziel)
  assert.equal(zurEinheit(vermietung, einheitId).zeitraeume[0]?.betragCent, null)
})

test('ein Mietverhältnis in der Jahresmitte lässt zwei Lücken, aber eine Nutzung mit einem Betrag', () => {
  const { vermietung, einheiten } = bestand()
  const einheitId = einheiten[0] ?? 0
  vermietung.mietverhaeltnisAnlegen({
    ...beispielmietverhaeltnis(einheitId),
    beginn: '2026-04-01',
    ende: '2026-09-30',
  })

  const einheit = zurEinheit(vermietung, einheitId).zeitraeume.find((z) => z.mieter === null)
  assert.deepEqual([einheit?.von, einheit?.bis, einheit?.tage], ['2026-01-01', '2026-12-31', 182])
  assert.equal(einheit?.unterbrochen, true)
})
