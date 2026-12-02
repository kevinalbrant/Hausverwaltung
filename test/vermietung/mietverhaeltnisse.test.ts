import assert from 'node:assert/strict'
import test from 'node:test'

import { gemeinschaftAnwendung } from '../../src/gemeinschaft/anwendung.ts'
import {
  Eingabefehler,
  vermietungAnwendung,
  type MietverhaeltnisEingabe,
  type VermietungAnwendung,
} from '../../src/vermietung/anwendung.ts'
import {
  beispielEigentuemer,
  beispielStammdaten,
  frischeDatenbankdatei,
  frischeKontexte,
  legeAchtEinheitenAn,
} from '../hilfen/anwendung.ts'

/**
 * Ein Mietverhältnis für Tests, die eines brauchen, aber keine bestimmte
 * Angabe daran prüfen. Die Einheit trägt jeder Test selbst ein — ohne sie gäbe
 * es nichts zu vermieten.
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

/** Die Einheit, um die es geht — samt ihrer Mietverhältnisse in der Periode. */
function zurEinheit(
  vermietung: VermietungAnwendung,
  einheitId: number,
  jahr?: number,
): ReturnType<VermietungAnwendung['mietverhaeltnisse']>['jeEinheit'][number] {
  const zeile = vermietung
    .mietverhaeltnisse(jahr)
    .jeEinheit.find((eintrag) => eintrag.einheit.id === einheitId)
  assert.ok(zeile !== undefined, `Einheit ${einheitId} fehlt in der Übersicht`)
  return zeile
}

test('solange nichts erfasst ist, kennt die Vermietung keine Mietverhältnisse', () => {
  const { vermietung, einheiten } = bestand()

  const uebersicht = vermietung.mietverhaeltnisse()

  assert.equal(uebersicht.jahr, 2026)
  assert.deepEqual(uebersicht.jahre, [2026])
  assert.equal(uebersicht.jeEinheit.length, einheiten.length)
  assert.deepEqual(uebersicht.ueberschneidungen, [])
  for (const zeile of uebersicht.jeEinheit) {
    assert.deepEqual(zeile.mietverhaeltnisse, [])
  }
})

test('ein Mietverhältnis wird mit Mieter, Zeitraum, Personenzahl, beiden Vorauszahlungen und Kaltmiete geführt', () => {
  const { vermietung, einheiten } = bestand()
  const eingabe = beispielmietverhaeltnis(einheiten[0] ?? 0)

  const id = vermietung.mietverhaeltnisAnlegen(eingabe)

  const [gefuehrt] = zurEinheit(vermietung, eingabe.einheitId).mietverhaeltnisse
  assert.equal(gefuehrt?.id, id)
  assert.deepEqual(gefuehrt?.mieter, eingabe.mieter)
  assert.equal(gefuehrt?.beginn, '2026-01-01')
  assert.equal(gefuehrt?.ende, null)
  assert.equal(gefuehrt?.personenzahl, 2)
  assert.equal(gefuehrt?.betriebskostenvorauszahlungMonatlichCent, 9000)
  assert.equal(gefuehrt?.heizkostenvorauszahlungMonatlichCent, 6500)
  assert.equal(gefuehrt?.kaltmieteMonatlichCent, 78000)
})

test('ein Mietverhältnis ist änderbar, ohne dass ein zweites entsteht', () => {
  const { vermietung, einheiten } = bestand()
  const eingabe = beispielmietverhaeltnis(einheiten[0] ?? 0)
  const id = vermietung.mietverhaeltnisAnlegen(eingabe)

  vermietung.mietverhaeltnisAendern(id, {
    ...eingabe,
    mieter: {
      name: 'Katrin Uhlig-Bode',
      anschrift: { strasse: 'Lindenstraße 7', plz: '30159', ort: 'Hannover' },
    },
    personenzahl: 3,
    betriebskostenvorauszahlungMonatlichCent: 9500,
  })

  const { mietverhaeltnisse } = zurEinheit(vermietung, eingabe.einheitId)
  assert.equal(mietverhaeltnisse.length, 1)
  assert.equal(mietverhaeltnisse[0]?.mieter.name, 'Katrin Uhlig-Bode')
  assert.equal(mietverhaeltnisse[0]?.personenzahl, 3)
  assert.equal(mietverhaeltnisse[0]?.betriebskostenvorauszahlungMonatlichCent, 9500)
})

test('ein Mietverhältnis wird zu einem Tag beendet und bleibt danach lesbar', () => {
  const { vermietung, einheiten } = bestand()
  const eingabe = beispielmietverhaeltnis(einheiten[0] ?? 0)
  const id = vermietung.mietverhaeltnisAnlegen(eingabe)

  vermietung.mietverhaeltnisBeenden(id, '2026-06-30')

  const [beendet] = zurEinheit(vermietung, eingabe.einheitId).mietverhaeltnisse
  assert.equal(beendet?.ende, '2026-06-30')
  assert.equal(beendet?.nutzungszeitraum.bis, '2026-06-30')
})

test('die vereinfachte Eingabe lässt Personenzahl und Kaltmiete offen und erhält alte Werte', () => {
  const { vermietung, einheiten } = bestand()
  const eingabe = beispielmietverhaeltnis(einheiten[0] ?? 0)
  const { kaltmieteMonatlichCent, personenzahl, ...vereinfachteEingabe } = eingabe
  assert.equal(kaltmieteMonatlichCent, 78000)
  assert.equal(personenzahl, 2)

  const neu = vermietung.mietverhaeltnisAnlegen(vereinfachteEingabe)
  const [angelegt] = zurEinheit(vermietung, eingabe.einheitId).mietverhaeltnisse
  assert.equal(angelegt?.id, neu)
  assert.equal(angelegt?.kaltmieteMonatlichCent, 0)
  assert.equal(angelegt?.personenzahl, null)
  const [vorschlag] = vermietung.personenzahlvorschlaege(2026).filter(
    (eintrag) => eintrag.einheitId === eingabe.einheitId,
  )
  assert.equal(vorschlag?.anzahl, null)
  assert.equal(vorschlag?.zeitraeume[0]?.personenzahl, null)

  const alt = vermietung.mietverhaeltnisAnlegen(eingabe)
  vermietung.mietverhaeltnisAendern(alt, vereinfachteEingabe)
  const bestehend = zurEinheit(vermietung, eingabe.einheitId).mietverhaeltnisse.find(
    (eintrag) => eintrag.id === alt,
  )
  assert.equal(bestehend?.kaltmieteMonatlichCent, 78000)
  assert.equal(bestehend?.personenzahl, 2)
})

test('ein Ende vor dem Beginn wird abgewiesen — auch beim Beenden', () => {
  const { vermietung, einheiten } = bestand()
  const eingabe = beispielmietverhaeltnis(einheiten[0] ?? 0)
  const id = vermietung.mietverhaeltnisAnlegen({ ...eingabe, beginn: '2026-03-01' })

  assert.throws(
    () => vermietung.mietverhaeltnisBeenden(id, '2026-02-28'),
    (fehler: unknown) => fehler instanceof Eingabefehler,
  )
  assert.throws(
    () => vermietung.mietverhaeltnisAnlegen({ ...eingabe, beginn: '2026-03-01', ende: '2026-02-28' }),
    (fehler: unknown) => fehler instanceof Eingabefehler,
  )

  assert.equal(zurEinheit(vermietung, eingabe.einheitId).mietverhaeltnisse.length, 1)
  assert.equal(zurEinheit(vermietung, eingabe.einheitId).mietverhaeltnisse[0]?.ende, null)
})

test('mehrere aufeinanderfolgende Mietverhältnisse einer Einheit und Periode sind möglich', () => {
  const { vermietung, einheiten } = bestand()
  const einheitId = einheiten[0] ?? 0
  const vorlage = beispielmietverhaeltnis(einheitId)

  vermietung.mietverhaeltnisAnlegen({ ...vorlage, beginn: '2026-01-01', ende: '2026-06-30' })
  vermietung.mietverhaeltnisAnlegen({
    ...vorlage,
    mieter: {
      name: 'Bernd Sasse',
      anschrift: { strasse: 'Lindenstraße 7', plz: '30159', ort: 'Hannover' },
    },
    beginn: '2026-07-01',
    ende: null,
  })

  const { mietverhaeltnisse } = zurEinheit(vermietung, einheitId)
  assert.equal(mietverhaeltnisse.length, 2)
  assert.deepEqual(
    mietverhaeltnisse.map((eintrag) => eintrag.mieter.name),
    ['Katrin Uhlig', 'Bernd Sasse'],
  )
  assert.deepEqual(vermietung.mietverhaeltnisse().ueberschneidungen, [])
})

test('der Nutzungszeitraum ist der Teil der Periode, in dem das Mietverhältnis bestand', () => {
  const { vermietung, einheiten } = bestand()
  const einheitId = einheiten[0] ?? 0
  const vorlage = beispielmietverhaeltnis(einheitId)

  // Beginnt vor der Periode und reicht über sie hinaus: der Nutzungszeitraum
  // ist das ganze Jahr, nicht der gesamte Mietzeitraum.
  vermietung.mietverhaeltnisAnlegen({ ...vorlage, beginn: '2024-09-15', ende: '2027-03-31' })

  const [zeile] = zurEinheit(vermietung, einheitId, 2026).mietverhaeltnisse
  assert.deepEqual(zeile?.nutzungszeitraum, { von: '2026-01-01', bis: '2026-12-31', tage: 365 })
})

test('der Nutzungszeitraum zählt die Tage einschließlich und kennt den Schalttag', () => {
  const { vermietung, einheiten, gemeinschaft } = bestand(2028)
  const einheitId = einheiten[0] ?? 0
  const vorlage = beispielmietverhaeltnis(einheitId)
  gemeinschaft.wirtschaftsperiodeAnlegen(2027)

  vermietung.mietverhaeltnisAnlegen({ ...vorlage, beginn: '2028-01-01', ende: null })
  const durchlaufend = zurEinheit(vermietung, einheitId, 2028).mietverhaeltnisse[0]
  assert.equal(durchlaufend?.nutzungszeitraum.tage, 366)

  const id = vermietung.mietverhaeltnisAnlegen({
    ...vorlage,
    einheitId: einheiten[1] ?? 0,
    beginn: '2027-01-01',
    ende: '2027-01-31',
  })
  const januar = zurEinheit(vermietung, einheiten[1] ?? 0, 2027).mietverhaeltnisse[0]
  assert.equal(januar?.id, id)
  assert.equal(januar?.nutzungszeitraum.tage, 31)
})

test('ein Mietverhältnis außerhalb der Periode erscheint in deren Aufstellung nicht', () => {
  const { vermietung, einheiten, gemeinschaft } = bestand()
  const einheitId = einheiten[0] ?? 0
  gemeinschaft.wirtschaftsperiodeAnlegen(2025)

  vermietung.mietverhaeltnisAnlegen({
    ...beispielmietverhaeltnis(einheitId),
    beginn: '2025-02-01',
    ende: '2025-11-30',
  })

  assert.deepEqual(zurEinheit(vermietung, einheitId, 2026).mietverhaeltnisse, [])
  assert.equal(zurEinheit(vermietung, einheitId, 2025).mietverhaeltnisse.length, 1)
})

test('nicht jede Einheit muss ein Mietverhältnis haben', () => {
  const { vermietung, einheiten } = bestand()
  vermietung.mietverhaeltnisAnlegen(beispielmietverhaeltnis(einheiten[0] ?? 0))

  const uebersicht = vermietung.mietverhaeltnisse()

  assert.equal(uebersicht.jeEinheit.length, einheiten.length)
  const vermietet = uebersicht.jeEinheit.filter((zeile) => zeile.mietverhaeltnisse.length > 0)
  assert.equal(vermietet.length, 1)
  assert.equal(vermietet[0]?.einheit.id, einheiten[0])
})

test('sich überlappende Mietverhältnisse derselben Einheit werden angezeigt, nicht abgewiesen', () => {
  const { vermietung, einheiten } = bestand()
  const einheitId = einheiten[0] ?? 0
  const vorlage = beispielmietverhaeltnis(einheitId)

  const frueher = vermietung.mietverhaeltnisAnlegen({
    ...vorlage,
    beginn: '2026-01-01',
    ende: '2026-07-15',
  })
  const spaeter = vermietung.mietverhaeltnisAnlegen({
    ...vorlage,
    mieter: {
      name: 'Bernd Sasse',
      anschrift: { strasse: 'Lindenstraße 7', plz: '30159', ort: 'Hannover' },
    },
    beginn: '2026-07-01',
    ende: null,
  })

  const uebersicht = vermietung.mietverhaeltnisse()
  assert.equal(zurEinheit(vermietung, einheitId).mietverhaeltnisse.length, 2)
  assert.deepEqual(uebersicht.ueberschneidungen, [
    { einheitId, mietverhaeltnisIds: [frueher, spaeter], von: '2026-07-01', bis: '2026-07-15' },
  ])
})

test('zwei offene Mietverhältnisse derselben Einheit überlappen sich ohne Ende', () => {
  const { vermietung, einheiten } = bestand()
  const einheitId = einheiten[0] ?? 0
  const vorlage = beispielmietverhaeltnis(einheitId)

  vermietung.mietverhaeltnisAnlegen({ ...vorlage, beginn: '2026-01-01', ende: null })
  vermietung.mietverhaeltnisAnlegen({ ...vorlage, beginn: '2026-05-01', ende: null })

  const [ueberschneidung] = vermietung.mietverhaeltnisse().ueberschneidungen
  assert.equal(ueberschneidung?.von, '2026-05-01')
  assert.equal(ueberschneidung?.bis, null)
})

test('Mietverhältnisse verschiedener Einheiten überlappen einander nicht', () => {
  const { vermietung, einheiten } = bestand()

  vermietung.mietverhaeltnisAnlegen(beispielmietverhaeltnis(einheiten[0] ?? 0))
  vermietung.mietverhaeltnisAnlegen(beispielmietverhaeltnis(einheiten[1] ?? 0))

  assert.deepEqual(vermietung.mietverhaeltnisse().ueberschneidungen, [])
})

test('eine Überlappung außerhalb der gezeigten Periode bleibt sichtbar', () => {
  const { vermietung, einheiten, gemeinschaft } = bestand()
  const einheitId = einheiten[0] ?? 0
  const vorlage = beispielmietverhaeltnis(einheitId)
  gemeinschaft.wirtschaftsperiodeAnlegen(2024)

  vermietung.mietverhaeltnisAnlegen({ ...vorlage, beginn: '2024-01-01', ende: '2024-08-31' })
  vermietung.mietverhaeltnisAnlegen({ ...vorlage, beginn: '2024-06-01', ende: '2024-12-31' })

  // Gezeigt wird 2026; der Erfassungsfehler liegt in 2024 und ist trotzdem der,
  // von dem die verwaltende Person erfahren soll.
  const uebersicht = vermietung.mietverhaeltnisse(2026)
  assert.equal(uebersicht.jahr, 2026)
  assert.equal(uebersicht.ueberschneidungen.length, 1)
})

test('ein Mietverhältnis ohne bestehende Einheit wird abgewiesen', () => {
  const { vermietung } = bestand()

  assert.throws(
    () => vermietung.mietverhaeltnisAnlegen(beispielmietverhaeltnis(999)),
    (fehler: unknown) => fehler instanceof Eingabefehler,
  )
})

test('gebrochene oder negative Angaben werden abgewiesen', () => {
  const { vermietung, einheiten } = bestand()
  const vorlage = beispielmietverhaeltnis(einheiten[0] ?? 0)

  for (const abweichung of [
    { personenzahl: 2.5 },
    { personenzahl: -1 },
    { betriebskostenvorauszahlungMonatlichCent: 90.5 },
    { heizkostenvorauszahlungMonatlichCent: -6500 },
    { kaltmieteMonatlichCent: 780.25 },
    { beginn: '2026-02-30' },
    { beginn: '01.01.2026' },
    { mieter: undefined as never },
    { ende: '' },
    // Beide Enden werden am Kalender dieses Systems gemessen, nicht nur der
    // Beginn: ein Auszug im Jahr 9999 ist derselbe Vertipper wie ein Einzug.
    { beginn: '1899-12-31' },
    { beginn: '2026-01-01', ende: '9999-12-31' },
  ]) {
    assert.throws(
      () => vermietung.mietverhaeltnisAnlegen({ ...vorlage, ...abweichung }),
      (fehler: unknown) => fehler instanceof Eingabefehler,
      `erwartet für ${JSON.stringify(abweichung)}`,
    )
  }

  assert.deepEqual(zurEinheit(vermietung, vorlage.einheitId).mietverhaeltnisse, [])
})

test('das Ändern und Beenden eines unbekannten Mietverhältnisses wird abgewiesen', () => {
  const { vermietung, einheiten } = bestand()

  assert.throws(
    () => vermietung.mietverhaeltnisAendern(999, beispielmietverhaeltnis(einheiten[0] ?? 0)),
    (fehler: unknown) => fehler instanceof Eingabefehler,
  )
  assert.throws(
    () => vermietung.mietverhaeltnisBeenden(999, '2026-06-30'),
    (fehler: unknown) => fehler instanceof Eingabefehler,
  )
})

test('ein Ende außerhalb des Kalenders dieses Systems wird auch beim Beenden abgewiesen', () => {
  const { vermietung, einheiten } = bestand()
  const id = vermietung.mietverhaeltnisAnlegen(beispielmietverhaeltnis(einheiten[0] ?? 0))

  for (const zum of ['9999-12-31', '1899-12-31', '30.06.2026']) {
    assert.throws(
      () => vermietung.mietverhaeltnisBeenden(id, zum),
      (fehler: unknown) => fehler instanceof Eingabefehler,
      `erwartet für ${zum}`,
    )
  }

  assert.equal(zurEinheit(vermietung, einheiten[0] ?? 0).mietverhaeltnisse[0]?.ende, null)
})

test('ohne angelegte Wirtschaftsperiode ist die Auskunft leer statt ein Fehler', () => {
  const { gemeinschaft, vermietung } = frischeKontexte()
  gemeinschaft.stammdatenPflegen(beispielStammdaten)
  gemeinschaft.eigentuemerAnlegen(beispielEigentuemer)

  const uebersicht = vermietung.mietverhaeltnisse()

  assert.equal(uebersicht.jahr, null)
  assert.deepEqual(uebersicht.jahre, [])
  assert.deepEqual(uebersicht.jeEinheit, [])
})

test('eine unbekannte Wirtschaftsperiode ist ein Fehler', () => {
  const { vermietung } = bestand()

  assert.throws(
    () => vermietung.mietverhaeltnisse(1999),
    (fehler: unknown) => fehler instanceof Eingabefehler,
  )
})

test('der Abschluss der Wirtschaftsperiode hindert das Erfassen nicht', () => {
  const { vermietung, einheiten, gemeinschaft } = bestand()
  gemeinschaft.wirtschaftsperiodeAbschliessen(2026)

  // Die Betriebskostenabrechnung entsteht erst nach dem Abschluss — wäre das
  // Mietverhältnis danach gesperrt, ließe sie sich nie erfassen.
  const id = vermietung.mietverhaeltnisAnlegen(beispielmietverhaeltnis(einheiten[0] ?? 0))
  vermietung.mietverhaeltnisBeenden(id, '2026-09-30')

  assert.equal(zurEinheit(vermietung, einheiten[0] ?? 0).mietverhaeltnisse[0]?.ende, '2026-09-30')
})

test('im Kontext Gemeinschaft ist kein Mieter und kein Mietverhältnis sichtbar', () => {
  const { vermietung, einheiten, gemeinschaft } = bestand()
  vermietung.mietverhaeltnisAnlegen(beispielmietverhaeltnis(einheiten[0] ?? 0))

  const auskuenfte = JSON.stringify([
    gemeinschaft.stammdaten(),
    gemeinschaft.einheitenuebersicht(),
    gemeinschaft.kostenartenuebersicht(),
    gemeinschaft.buchungsuebersicht(),
    gemeinschaft.verteilung(2026),
    gemeinschaft.wirtschaftsplan(2026),
    gemeinschaft.vorschuesse(2026),
    gemeinschaft.jahresabrechnung(2026),
  ])

  assert.ok(
    !auskuenfte.includes('Katrin Uhlig'),
    'der Mieter steht in einer Auskunft der Gemeinschaft',
  )
  assert.ok(
    !/mietverh/i.test(auskuenfte),
    'ein Mietverhältnis steht in einer Auskunft der Gemeinschaft',
  )
  assert.equal('mietverhaeltnisse' in gemeinschaft, false)
})

test('die Mietverhältnisse überstehen einen Neustart der Anwendung', () => {
  const datei = frischeDatenbankdatei()

  const gemeinschaft = gemeinschaftAnwendung(datei)
  const einheiten = legeAchtEinheitenAn(gemeinschaft)
  gemeinschaft.wirtschaftsperiodeAnlegen(2026)
  gemeinschaft.schliessen()

  const ersterStart = vermietungAnwendung(datei)
  ersterStart.mietverhaeltnisAnlegen(beispielmietverhaeltnis(einheiten[0] ?? 0))
  const vorher = ersterStart.mietverhaeltnisse()
  ersterStart.schliessen()

  const zweiterStart = vermietungAnwendung(datei)
  try {
    assert.deepEqual(zweiterStart.mietverhaeltnisse(), vorher)
  } finally {
    zweiterStart.schliessen()
  }
})
