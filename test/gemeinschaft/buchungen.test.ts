import assert from 'node:assert/strict'
import test from 'node:test'

import {
  Eingabefehler,
  gemeinschaftAnwendung,
  type BuchungEingabe,
  type GemeinschaftAnwendung,
} from '../../src/gemeinschaft/anwendung.ts'
import {
  beispielBankkonto,
  beispielEigentuemer,
  frischeAnwendung,
  frischeDatenbankdatei,
} from '../hilfen/anwendung.ts'

/**
 * Der Aufbau, den fast jeder Test hier braucht: ein Bewirtschaftungskonto, ein
 * Rücklagenkonto und eine Kostenart, auf die gebucht werden kann.
 */
function aufbau(anwendung: GemeinschaftAnwendung) {
  return {
    bewirtschaftung: anwendung.bankkontoAnlegen(beispielBankkonto),
    ruecklage: anwendung.bankkontoAnlegen({
      bezeichnung: 'Tagesgeld Erhaltungsrücklage',
      zweck: 'erhaltungsruecklage',
      anfangsbestandCent: 0,
      anfangsjahr: 1000,
    }),
    hausreinigung: anwendung.kostenartAnlegen({ bezeichnung: 'Hausreinigung' }),
    erhaltung: anwendung.kostenartAnlegen({ bezeichnung: 'Erhaltungsaufwand' }),
  }
}

/** Eine Buchung, von der ein Test nur einzelne Angaben wirklich meint. */
const beispielbuchung = (
  ergaenzung: Partial<BuchungEingabe> & Pick<BuchungEingabe, 'bankkontoId' | 'kostenartId'>,
): BuchungEingabe => {
  const datum = ergaenzung.datum ?? '2026-03-14'
  return {
    jahr: Number(datum.slice(0, 4)),
    datum,
    betragCent: -12500,
    text: 'Rechnung',
    ...ergaenzung,
  }
}

test('eine Rechnung zählt zum Zuordnungsjahr, auch ohne Zahlungstag und Beschreibung', () => {
  const anwendung = frischeAnwendung()
  const { bewirtschaftung, hausreinigung } = aufbau(anwendung)
  anwendung.wirtschaftsperiodeAnlegen(2025)
  anwendung.wirtschaftsperiodeAnlegen(2026)

  anwendung.buchungErfassen({
    jahr: 2025,
    datum: '2026-02-14',
    betragCent: -12500,
    bankkontoId: bewirtschaftung,
    kostenartId: hausreinigung,
    text: 'Im Text steht 2026',
  })
  anwendung.buchungErfassen({
    jahr: 2025,
    betragCent: -2500,
    bankkontoId: bewirtschaftung,
    kostenartId: hausreinigung,
  })

  const rechnungen2025 = anwendung.buchungsuebersicht({ jahr: 2025 })
  assert.equal(rechnungen2025.summeCent, -15000)
  assert.equal(rechnungen2025.bankkonten[0]?.standCent, -15000)
  assert.deepEqual(rechnungen2025.buchungen.map(({ jahr, datum, text }) => [jahr, datum, text]), [
    [2025, '2026-02-14', 'Im Text steht 2026'],
    [2025, null, ''],
  ])
  assert.equal(anwendung.buchungsuebersicht({ jahr: 2026 }).summeCent, 0)
})

test('Bankkonten sind mit Bezeichnung und Zweck anlegbar; mehrere sind möglich', () => {
  const anwendung = frischeAnwendung()

  anwendung.bankkontoAnlegen({ bezeichnung: 'Girokonto', zweck: 'bewirtschaftung', anfangsbestandCent: 0, anfangsjahr: 2026 })
  anwendung.bankkontoAnlegen({ bezeichnung: 'Tagesgeld', zweck: 'erhaltungsruecklage', anfangsbestandCent: 0, anfangsjahr: 2026 })

  assert.deepEqual(
    anwendung.buchungsuebersicht().bankkonten.map(({ bezeichnung, zweck, standCent }) => ({
      bezeichnung,
      zweck,
      standCent,
    })),
    [
      { bezeichnung: 'Girokonto', zweck: 'bewirtschaftung', standCent: 0 },
      { bezeichnung: 'Tagesgeld', zweck: 'erhaltungsruecklage', standCent: 0 },
    ],
  )
})

test('ein unbekannter Zweck wird abgewiesen', () => {
  const anwendung = frischeAnwendung()

  assert.throws(
    () => anwendung.bankkontoAnlegen({ bezeichnung: 'Sparbuch', zweck: 'sparen' as never, anfangsbestandCent: 0, anfangsjahr: 2026 }),
    (fehler: unknown) => fehler instanceof Eingabefehler,
  )
  assert.deepEqual(anwendung.buchungsuebersicht().bankkonten, [])
})

test('eine Buchung ist mit allen Angaben erfassbar und erscheint in der Übersicht', () => {
  const anwendung = frischeAnwendung()
  const { bewirtschaftung, hausreinigung } = aufbau(anwendung)

  anwendung.buchungErfassen({
    jahr: 2026,
    datum: '2026-03-14',
    betragCent: -12500,
    bankkontoId: bewirtschaftung,
    kostenartId: hausreinigung,
    text: 'Treppenhausreinigung Februar',
  })

  const [buchung] = anwendung.buchungsuebersicht().buchungen
  assert.equal(buchung?.jahr, 2026)
  assert.equal(buchung?.datum, '2026-03-14')
  assert.equal(buchung?.betragCent, -12500)
  assert.equal(buchung?.text, 'Treppenhausreinigung Februar')
  assert.equal(buchung?.bankkonto.id, bewirtschaftung)
  assert.equal(buchung?.kostenart.bezeichnung, 'Hausreinigung')
})

test('das Umlage-Merkmal ist aus dem Zweck des gewählten Bankkontos vorbelegt', () => {
  const anwendung = frischeAnwendung()
  const { bewirtschaftung, ruecklage, hausreinigung, erhaltung } = aufbau(anwendung)

  anwendung.buchungErfassen(
    beispielbuchung({ bankkontoId: bewirtschaftung, kostenartId: hausreinigung }),
  )
  // Eine aus der Rücklage bezahlte Dachsanierung darf nicht ein zweites Mal
  // auf die Eigentümer verteilt werden.
  anwendung.buchungErfassen(beispielbuchung({ bankkontoId: ruecklage, kostenartId: erhaltung }))

  assert.deepEqual(
    anwendung.buchungsuebersicht().buchungen.map((buchung) => buchung.umlagerelevant),
    [true, false],
  )
})

test('das Umlage-Merkmal ist je Buchung überschreibbar', () => {
  const anwendung = frischeAnwendung()
  const { bewirtschaftung, ruecklage, hausreinigung, erhaltung } = aufbau(anwendung)

  const ausnahme = anwendung.buchungErfassen(
    beispielbuchung({ bankkontoId: ruecklage, kostenartId: erhaltung, umlagerelevant: true }),
  )
  const nichtUmzulegen = anwendung.buchungErfassen(
    beispielbuchung({
      bankkontoId: bewirtschaftung,
      kostenartId: hausreinigung,
      umlagerelevant: false,
    }),
  )

  assert.deepEqual(
    anwendung.buchungsuebersicht().buchungen.map((buchung) => buchung.umlagerelevant),
    [true, false],
  )

  // Und die Entscheidung bleibt umkehrbar.
  anwendung.buchungAendern(
    ausnahme,
    beispielbuchung({ bankkontoId: ruecklage, kostenartId: erhaltung, umlagerelevant: false }),
  )
  anwendung.buchungAendern(
    nichtUmzulegen,
    beispielbuchung({ bankkontoId: bewirtschaftung, kostenartId: hausreinigung, umlagerelevant: true }),
  )

  assert.deepEqual(
    anwendung.buchungsuebersicht().buchungen.map((buchung) => buchung.umlagerelevant),
    [false, true],
  )
})

test('ein späterer Wechsel des Kontozwecks lässt erfasste Buchungen unverändert', () => {
  const anwendung = frischeAnwendung()
  const { ruecklage, erhaltung } = aufbau(anwendung)
  const buchung = anwendung.buchungErfassen(
    beispielbuchung({ bankkontoId: ruecklage, kostenartId: erhaltung, umlagerelevant: true }),
  )

  // Der Zweck belegt beim Erfassen vor; er leitet das Merkmal nicht dauerhaft ab.
  anwendung.bankkontoAendern(ruecklage, {
    bezeichnung: 'Tagesgeld, jetzt Bewirtschaftung',
    zweck: 'bewirtschaftung',
  })

  const gespeichert = anwendung.buchungsuebersicht().buchungen.find((kandidat) => kandidat.id === buchung)
  assert.equal(gespeichert?.umlagerelevant, true)
})

test('das Ändern einer Buchung ohne Angabe des Merkmals lässt es stehen', () => {
  const anwendung = frischeAnwendung()
  const { bewirtschaftung, hausreinigung } = aufbau(anwendung)
  const buchung = anwendung.buchungErfassen(
    beispielbuchung({ bankkontoId: bewirtschaftung, kostenartId: hausreinigung, umlagerelevant: false }),
  )

  // Nur der Text ändert sich. Die Vorbelegung des Kontozwecks würde hier auf
  // „umlagerelevant" zurückfallen — die Entscheidung der verwaltenden Person
  // darf ihr niemand stillschweigend abnehmen.
  anwendung.buchungAendern(buchung, {
    jahr: 2026,
    datum: '2026-03-14',
    betragCent: -12500,
    bankkontoId: bewirtschaftung,
    kostenartId: hausreinigung,
    text: 'Korrigierter Text',
  })

  const [gespeichert] = anwendung.buchungsuebersicht().buchungen
  assert.equal(gespeichert?.umlagerelevant, false)
  assert.equal(gespeichert?.text, 'Korrigierter Text')
})

test('eine Buchung ist korrigierbar und löschbar', () => {
  const anwendung = frischeAnwendung()
  const { bewirtschaftung, ruecklage, hausreinigung, erhaltung } = aufbau(anwendung)
  const vertippt = anwendung.buchungErfassen(
    beispielbuchung({ bankkontoId: bewirtschaftung, kostenartId: hausreinigung, betragCent: -1250000 }),
  )
  const versehentlich = anwendung.buchungErfassen(
    beispielbuchung({ bankkontoId: bewirtschaftung, kostenartId: hausreinigung }),
  )

  anwendung.buchungAendern(vertippt, {
    jahr: 2026,
    datum: '2026-04-01',
    betragCent: -12500,
    bankkontoId: ruecklage,
    kostenartId: erhaltung,
    text: 'Doch aus der Rücklage bezahlt',
  })
  anwendung.buchungLoeschen(versehentlich)

  const buchungen = anwendung.buchungsuebersicht().buchungen
  assert.equal(buchungen.length, 1)
  assert.equal(buchungen[0]?.datum, '2026-04-01')
  assert.equal(buchungen[0]?.betragCent, -12500)
  assert.equal(buchungen[0]?.bankkonto.id, ruecklage)
  assert.equal(buchungen[0]?.kostenart.bezeichnung, 'Erhaltungsaufwand')
})

test('eine unbekannte Buchung ist weder änderbar noch löschbar', () => {
  const anwendung = frischeAnwendung()
  const { bewirtschaftung, hausreinigung } = aufbau(anwendung)

  assert.throws(
    () =>
      anwendung.buchungAendern(999, beispielbuchung({ bankkontoId: bewirtschaftung, kostenartId: hausreinigung })),
    (fehler: unknown) => fehler instanceof Eingabefehler,
  )
  assert.throws(
    () => anwendung.buchungLoeschen(999),
    (fehler: unknown) => fehler instanceof Eingabefehler,
  )
})

test('Buchungen sind nach Zeitraum filterbar, die Grenzen eingeschlossen', () => {
  const anwendung = frischeAnwendung()
  const { bewirtschaftung, hausreinigung } = aufbau(anwendung)
  for (const datum of ['2025-12-31', '2026-01-01', '2026-07-15', '2026-12-31', '2027-01-01']) {
    anwendung.buchungErfassen(
      beispielbuchung({ bankkontoId: bewirtschaftung, kostenartId: hausreinigung, datum, betragCent: -100 }),
    )
  }

  const periode = anwendung.buchungsuebersicht({ von: '2026-01-01', bis: '2026-12-31' })

  assert.deepEqual(
    periode.buchungen.map((buchung) => buchung.datum),
    ['2026-01-01', '2026-07-15', '2026-12-31'],
  )
  assert.equal(periode.summeCent, -300)
})

test('Buchungen sind nach Kostenart und Bankkonto filterbar', () => {
  const anwendung = frischeAnwendung()
  const { bewirtschaftung, ruecklage, hausreinigung, erhaltung } = aufbau(anwendung)
  anwendung.buchungErfassen(
    beispielbuchung({ bankkontoId: bewirtschaftung, kostenartId: hausreinigung, betragCent: -100 }),
  )
  anwendung.buchungErfassen(
    beispielbuchung({ bankkontoId: bewirtschaftung, kostenartId: erhaltung, betragCent: -200 }),
  )
  anwendung.buchungErfassen(
    beispielbuchung({ bankkontoId: ruecklage, kostenartId: erhaltung, betragCent: -400 }),
  )

  assert.equal(anwendung.buchungsuebersicht({ kostenartId: erhaltung }).summeCent, -600)
  assert.equal(anwendung.buchungsuebersicht({ bankkontoId: bewirtschaftung }).summeCent, -300)
  assert.equal(
    anwendung.buchungsuebersicht({ kostenartId: erhaltung, bankkontoId: bewirtschaftung }).summeCent,
    -200,
  )
})

test('der Kontostand ergibt sich je Bankkonto aus dessen Buchungen', () => {
  const anwendung = frischeAnwendung()
  const { bewirtschaftung, ruecklage, hausreinigung, erhaltung } = aufbau(anwendung)

  anwendung.buchungErfassen(
    beispielbuchung({ bankkontoId: bewirtschaftung, kostenartId: hausreinigung, betragCent: 250000 }),
  )
  anwendung.buchungErfassen(
    beispielbuchung({ bankkontoId: bewirtschaftung, kostenartId: hausreinigung, betragCent: -12500 }),
  )
  anwendung.buchungErfassen(
    beispielbuchung({ bankkontoId: ruecklage, kostenartId: erhaltung, betragCent: 80000 }),
  )

  // Der Stand gehört dem Konto, nicht der Anzeige: ein Filter engt die Liste
  // ein, den Stand nicht.
  const staende = anwendung
    .buchungsuebersicht({ bankkontoId: ruecklage })
    .bankkonten.map((bankkonto) => bankkonto.standCent)
  assert.deepEqual(staende, [237500, 80000])
})

test('Beträge und Daten, die keine sind, werden abgewiesen', () => {
  const anwendung = frischeAnwendung()
  const { bewirtschaftung, hausreinigung } = aufbau(anwendung)
  const gemeinsam = { bankkontoId: bewirtschaftung, kostenartId: hausreinigung }

  const unbrauchbar: readonly BuchungEingabe[] = [
    beispielbuchung({ ...gemeinsam, betragCent: -125.5 }),
    beispielbuchung({ ...gemeinsam, betragCent: '12500' as never }),
    beispielbuchung({ ...gemeinsam, datum: '14.03.2026' }),
    beispielbuchung({ ...gemeinsam, datum: '2026-02-30' }),
    beispielbuchung({ ...gemeinsam, jahr: 1800 }),
    beispielbuchung({ ...gemeinsam, jahr: 2026.5 }),
    beispielbuchung({ ...gemeinsam, jahr: undefined as never }),
    beispielbuchung({ ...gemeinsam, bankkontoId: 999 }),
    beispielbuchung({ ...gemeinsam, kostenartId: 999 }),
    // Fehlen darf das Merkmal — das heißt „nimm die Vorbelegung". Etwas
    // anderes als ja oder nein darf es nicht sein: ein durchgereichtes „nein"
    // als Text würde sonst als Ja gespeichert und die Buchung ein zweites Mal
    // verteilt.
    beispielbuchung({ ...gemeinsam, umlagerelevant: 'nein' as never }),
  ]

  for (const eingabe of unbrauchbar) {
    assert.throws(
      () => anwendung.buchungErfassen(eingabe),
      (fehler: unknown) => fehler instanceof Eingabefehler,
      `angenommen, obwohl unbrauchbar: ${JSON.stringify(eingabe)}`,
    )
  }
  assert.deepEqual(anwendung.buchungsuebersicht().buchungen, [])
})

test('eine Beschreibung darf fehlen, ein Betrag von 0,00 € aber nicht', () => {
  const anwendung = frischeAnwendung()
  const { bewirtschaftung, hausreinigung } = aufbau(anwendung)
  const gemeinsam = { bankkontoId: bewirtschaftung, kostenartId: hausreinigung }

  const id = anwendung.buchungErfassen(beispielbuchung({ ...gemeinsam, text: '' }))
  const gespeichert = anwendung.buchungsuebersicht().buchungen.find((buchung) => buchung.id === id)
  assert.equal(gespeichert?.text, '')

  assert.throws(
    () => anwendung.buchungErfassen(beispielbuchung({ ...gemeinsam, betragCent: 0 })),
    (fehler: unknown) => fehler instanceof Eingabefehler,
  )

  // Ein negativer Betrag (ein Abfluss) bleibt zulässig — die Berichtigung
  // schränkt nur die Null ein.
  assert.doesNotThrow(() =>
    anwendung.buchungAendern(id, beispielbuchung({ ...gemeinsam, text: '', betragCent: -500 })),
  )
  assert.throws(
    () => anwendung.buchungAendern(id, beispielbuchung({ ...gemeinsam, betragCent: 0 })),
    (fehler: unknown) => fehler instanceof Eingabefehler,
  )
})

test('Bankkonten und Buchungen überstehen einen Neustart der Anwendung', () => {
  const datei = frischeDatenbankdatei()

  const ersterStart = gemeinschaftAnwendung(datei)
  const { ruecklage, erhaltung } = aufbau(ersterStart)
  ersterStart.buchungErfassen(
    beispielbuchung({ bankkontoId: ruecklage, kostenartId: erhaltung, betragCent: -450000 }),
  )
  const vorher = ersterStart.buchungsuebersicht()
  ersterStart.schliessen()

  const zweiterStart = gemeinschaftAnwendung(datei)
  try {
    assert.deepEqual(zweiterStart.buchungsuebersicht(), vorher)
  } finally {
    zweiterStart.schliessen()
  }
})

test('der erste Januar des Jahres eins ist der Eigentumszuordnung vorbehalten', () => {
  const anwendung = frischeAnwendung()
  const konto = anwendung.bankkontoAnlegen(beispielBankkonto)
  const kostenart = anwendung.kostenartAnlegen({ bezeichnung: 'Hausreinigung' })
  const eigentuemer = anwendung.eigentuemerAnlegen(beispielEigentuemer)
  const zweitkonto = anwendung.bankkontoAnlegen({ ...beispielBankkonto, bezeichnung: 'Zweit' })
  const tag = '0001-01-01'
  anwendung.wirtschaftsperiodeAnlegen(2026)

  assert.throws(
    () =>
      anwendung.buchungErfassen({
        jahr: 2026,
        datum: tag,
        betragCent: -100,
        bankkontoId: konto,
        kostenartId: kostenart,
        text: 'x',
      }),
    /vorbehalten/,
  )
  assert.throws(
    () =>
      anwendung.umbuchungErfassen({
        datum: tag,
        betragCent: 100,
        vonBankkontoId: konto,
        nachBankkontoId: zweitkonto,
        text: 'x',
      }),
    /vorbehalten/,
  )
  assert.throws(
    () =>
      anwendung.vorschussErfassen({
        zuordnungsjahr: 2026,
        datum: tag,
        betragCent: 100,
        eigentuemerId: eigentuemer,
        bankkontoId: konto,
      }),
    /vorbehalten/,
  )

  // Beim Ändern ebenso; ein anderer weit entfernter Tag bleibt erfassbar.
  const id = anwendung.buchungErfassen({
    jahr: 2026,
    datum: '2026-03-01',
    betragCent: -100,
    bankkontoId: konto,
    kostenartId: kostenart,
    text: 'x',
  })
  assert.throws(
    () =>
      anwendung.buchungAendern(id, {
        jahr: 2026,
        datum: tag,
        betragCent: -100,
        bankkontoId: konto,
        kostenartId: kostenart,
        text: 'x',
      }),
    /vorbehalten/,
  )
  assert.doesNotThrow(() =>
    anwendung.buchungErfassen({
      jahr: 2026,
      datum: '0001-01-02',
      betragCent: -100,
      bankkontoId: konto,
      kostenartId: kostenart,
      text: 'x',
    }),
  )
})
