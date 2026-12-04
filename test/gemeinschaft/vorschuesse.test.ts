import assert from 'node:assert/strict'
import test from 'node:test'

import {
  Eingabefehler,
  gemeinschaftAnwendung,
  type GemeinschaftAnwendung,
  type Vorschusszeile,
} from '../../src/gemeinschaft/anwendung.ts'
import {
  beispielBankkonto,
  beispielEigentuemer,
  frischeAnwendung,
  frischeDatenbankdatei,
} from '../hilfen/anwendung.ts'

/**
 * Der Aufbau, den fast jeder Test hier braucht: zwei Eigentümer, ein Bankkonto
 * und die Wirtschaftsperiode 2026. Einheiten spielen keine Rolle — ein Vorschuss
 * wird von einem Eigentümer gezahlt, nicht von einer Wohnung.
 */
function aufbau(anwendung: GemeinschaftAnwendung) {
  const vera = anwendung.eigentuemerAnlegen(beispielEigentuemer)
  const hendrik = anwendung.eigentuemerAnlegen({
    name: 'Hendrik Loos',
    anschrift: { strasse: 'Lindenstraße 7', plz: '30159', ort: 'Hannover' },
  })
  const konto = anwendung.bankkontoAnlegen(beispielBankkonto)
  anwendung.wirtschaftsperiodeAnlegen(2026)

  return { vera, hendrik, konto }
}

/** Der heutige Stand eines Bankkontos — die Summe seiner Bewegungen. */
function stand(anwendung: GemeinschaftAnwendung, bankkontoId: number): number {
  const konto = anwendung
    .buchungsuebersicht()
    .bankkonten.find((kandidat) => kandidat.id === bankkontoId)
  assert.ok(konto !== undefined, `Bankkonto ${bankkontoId} fehlt in der Übersicht`)
  return konto.standCent
}

/** Was ein Eigentümer in einer Periode gezahlt hat. */
function zeile(
  anwendung: GemeinschaftAnwendung,
  jahr: number,
  eigentuemerId: number,
): Vorschusszeile {
  const gefunden = anwendung
    .vorschuesse(jahr)
    .jeEigentuemer.find((kandidat) => kandidat.eigentuemer.id === eigentuemerId)
  assert.ok(gefunden !== undefined, `Eigentümer ${eigentuemerId} fehlt in der Übersicht`)
  return gefunden
}

test('ein Vorschuss ist je Eigentümer mit Zuordnungsjahr, Zahlungstag und Betrag erfassbar', () => {
  const anwendung = frischeAnwendung()
  const { vera, konto } = aufbau(anwendung)

  anwendung.vorschussErfassen({
    zuordnungsjahr: 2026,
    datum: '2026-01-03',
    betragCent: 24000,
    eigentuemerId: vera,
    bankkontoId: konto,
  })
  anwendung.vorschussErfassen({
    zuordnungsjahr: 2026,
    datum: '2026-02-02',
    betragCent: 24000,
    eigentuemerId: vera,
    bankkontoId: konto,
  })

  assert.deepEqual(
    zeile(anwendung, 2026, vera).vorschuesse.map(({ datum, betragCent }) => ({
      datum,
      betragCent,
    })),
    [
      { datum: '2026-01-03', betragCent: 24000 },
      { datum: '2026-02-02', betragCent: 24000 },
    ],
  )
})

test('ein Vorschuss ist änderbar', () => {
  const anwendung = frischeAnwendung()
  const { vera, hendrik, konto } = aufbau(anwendung)

  const id = anwendung.vorschussErfassen({
    zuordnungsjahr: 2026,
    datum: '2026-01-03',
    betragCent: 24000,
    eigentuemerId: vera,
    bankkontoId: konto,
  })
  // Auch der Eigentümer ist änderbar: eine Zahlung, die dem Falschen
  // zugeordnet wurde, ist genau der Fehler, den diese Seite finden soll.
  anwendung.vorschussAendern(id, {
    zuordnungsjahr: 2026,
    datum: '2026-01-05',
    betragCent: 25000,
    eigentuemerId: hendrik,
    bankkontoId: konto,
  })

  assert.deepEqual(zeile(anwendung, 2026, vera).vorschuesse, [])
  assert.deepEqual(
    zeile(anwendung, 2026, hendrik).vorschuesse.map(({ datum, betragCent }) => ({
      datum,
      betragCent,
    })),
    [{ datum: '2026-01-05', betragCent: 25000 }],
  )
})

test('ein Vorschuss ist löschbar', () => {
  const anwendung = frischeAnwendung()
  const { vera, konto } = aufbau(anwendung)

  const id = anwendung.vorschussErfassen({
    zuordnungsjahr: 2026,
    datum: '2026-01-03',
    betragCent: 24000,
    eigentuemerId: vera,
    bankkontoId: konto,
  })
  anwendung.vorschussLoeschen(id)

  assert.deepEqual(zeile(anwendung, 2026, vera).vorschuesse, [])
  assert.equal(anwendung.vorschuesse(2026).summeCent, 0)
})

test('die Übersicht weist die Vorschüsse je Eigentümer und in Summe aus', () => {
  const anwendung = frischeAnwendung()
  const { vera, hendrik, konto } = aufbau(anwendung)

  anwendung.vorschussErfassen({
    zuordnungsjahr: 2026,
    datum: '2026-01-03',
    betragCent: 24000,
    eigentuemerId: vera,
    bankkontoId: konto,
  })
  anwendung.vorschussErfassen({
    zuordnungsjahr: 2026,
    datum: '2026-02-02',
    betragCent: 24000,
    eigentuemerId: vera,
    bankkontoId: konto,
  })
  anwendung.vorschussErfassen({
    zuordnungsjahr: 2026,
    datum: '2026-01-04',
    betragCent: 31000,
    eigentuemerId: hendrik,
    bankkontoId: konto,
  })

  assert.equal(zeile(anwendung, 2026, vera).summeCent, 48000)
  assert.equal(zeile(anwendung, 2026, hendrik).summeCent, 31000)
  assert.equal(anwendung.vorschuesse(2026).summeCent, 79000)
})

test('ein Eigentümer ohne Zahlung steht mit null in der Übersicht', () => {
  const anwendung = frischeAnwendung()
  const { vera, hendrik, konto } = aufbau(anwendung)

  anwendung.vorschussErfassen({
    zuordnungsjahr: 2026,
    datum: '2026-01-03',
    betragCent: 24000,
    eigentuemerId: vera,
    bankkontoId: konto,
  })

  // Wer nichts gezahlt hat, ist die Nachricht — er darf nicht aus der
  // Aufstellung verschwinden, nur weil zu ihm keine Zeile existiert.
  assert.deepEqual(
    anwendung.vorschuesse(2026).jeEigentuemer.map((eintrag) => eintrag.summeCent),
    [24000, 0],
  )
  assert.deepEqual(zeile(anwendung, 2026, hendrik).vorschuesse, [])
})

test('ein verspätet eingegangener Vorschuss zählt zu seinem Zuordnungsjahr', () => {
  const anwendung = frischeAnwendung()
  const { vera, konto } = aufbau(anwendung)
  anwendung.wirtschaftsperiodeAnlegen(2025)

  // Ein Dezember-Vorschuss für 2025, der erst im Januar 2026 eingeht, bleibt
  // dem Zuordnungsjahr 2025 zugeordnet.
  anwendung.vorschussErfassen({
    zuordnungsjahr: 2025,
    datum: '2026-01-03',
    betragCent: 24000,
    eigentuemerId: vera,
    bankkontoId: konto,
  })
  anwendung.vorschussErfassen({
    zuordnungsjahr: 2025,
    datum: null,
    betragCent: 25000,
    eigentuemerId: vera,
    bankkontoId: konto,
  })

  assert.equal(anwendung.vorschuesse(2025).summeCent, 49000)
  assert.equal(anwendung.vorschuesse(2026).summeCent, 0)
  const erfasste = anwendung.vorschuesse(2025).jeEigentuemer[0]?.vorschuesse ?? []
  assert.equal(erfasste.find((vorschuss) => vorschuss.datum !== null)?.datum, '2026-01-03')
  assert.equal(erfasste.find((vorschuss) => vorschuss.datum === null)?.datum, null)
})

test('ohne Jahresangabe zeigt die Übersicht die jüngste Periode', () => {
  const anwendung = frischeAnwendung()
  const { vera, konto } = aufbau(anwendung)
  anwendung.wirtschaftsperiodeAnlegen(2025)

  anwendung.vorschussErfassen({
    zuordnungsjahr: 2025,
    datum: '2025-06-01',
    betragCent: 24000,
    eigentuemerId: vera,
    bankkontoId: konto,
  })
  anwendung.vorschussErfassen({
    zuordnungsjahr: 2026,
    datum: '2026-06-01',
    betragCent: 25000,
    eigentuemerId: vera,
    bankkontoId: konto,
  })

  const uebersicht = anwendung.vorschuesse()
  assert.equal(uebersicht.jahr, 2026)
  assert.deepEqual(uebersicht.jahre, [2026, 2025])
  assert.equal(uebersicht.summeCent, 25000)
})

test('ohne angelegte Periode bleibt die Übersicht leer, nennt aber die Eigentümer', () => {
  const anwendung = frischeAnwendung()
  const vera = anwendung.eigentuemerAnlegen(beispielEigentuemer)

  const uebersicht = anwendung.vorschuesse()
  assert.equal(uebersicht.jahr, null)
  assert.deepEqual(uebersicht.jahre, [])
  assert.equal(uebersicht.summeCent, 0)
  assert.deepEqual(
    uebersicht.jeEigentuemer.map((eintrag) => eintrag.eigentuemer.id),
    [vera],
  )
})

test('ein unbekanntes Jahr wird abgewiesen', () => {
  const anwendung = frischeAnwendung()
  aufbau(anwendung)

  assert.throws(
    () => anwendung.vorschuesse(2019),
    (fehler: unknown) => fehler instanceof Eingabefehler,
  )
})

test('unbrauchbare Angaben werden abgewiesen', () => {
  const anwendung = frischeAnwendung()
  const { vera, konto } = aufbau(anwendung)

  // Ein Betrag mit Nachkommastellen ist kein Rundungsfall, sondern ein
  // Vertipper: Beträge sind Ganzzahlen in Cent.
  assert.throws(
    () => anwendung.vorschussErfassen({
      zuordnungsjahr: 2026,
      datum: '2026-01-03',
      betragCent: 240.5,
      eigentuemerId: vera,
      bankkontoId: konto,
    }),
    (fehler: unknown) => fehler instanceof Eingabefehler,
  )
  assert.throws(
    () => anwendung.vorschussErfassen({
      zuordnungsjahr: 2026,
      datum: '2026-02-30',
      betragCent: 24000,
      eigentuemerId: vera,
      bankkontoId: konto,
    }),
    (fehler: unknown) => fehler instanceof Eingabefehler,
  )
  assert.deepEqual(zeile(anwendung, 2026, vera).vorschuesse, [])
})

test('ein Vorschussjahr muss angelegt sein; ein späterer Zahlungstag muss es nicht sein', () => {
  const anwendung = frischeAnwendung()
  const { vera, konto } = aufbau(anwendung)

  // Jede Auskunft über Vorschüsse ist die einer Periode. Ein nicht angelegtes
  // Zuordnungsjahr ergäbe deshalb eine nicht mehr erreichbare Zahlung.
  assert.throws(
    () => anwendung.vorschussErfassen({
      zuordnungsjahr: 2025,
      datum: '2026-01-03',
      betragCent: 24000,
      eigentuemerId: vera,
      bankkontoId: konto,
    }),
    (fehler: unknown) => fehler instanceof Eingabefehler,
  )

  const id = anwendung.vorschussErfassen({
    zuordnungsjahr: 2026,
    datum: '2027-01-03',
    betragCent: 24000,
    eigentuemerId: vera,
    bankkontoId: konto,
  })
  assert.throws(
    () =>
      anwendung.vorschussAendern(id, {
        zuordnungsjahr: 2025,
        datum: '2026-01-03',
        betragCent: 24000,
        eigentuemerId: vera,
        bankkontoId: konto,
      }),
    (fehler: unknown) => fehler instanceof Eingabefehler,
  )
  assert.equal(zeile(anwendung, 2026, vera).vorschuesse.length, 1)
})

test('eine Zuordnungsänderung aus einer abgeschlossenen bisherigen Periode wird abgewiesen', () => {
  const anwendung = frischeAnwendung()
  const { vera, konto } = aufbau(anwendung)
  anwendung.wirtschaftsperiodeAnlegen(2025)
  const id = anwendung.vorschussErfassen({
    zuordnungsjahr: 2025,
    datum: '2026-01-03',
    betragCent: 24000,
    eigentuemerId: vera,
    bankkontoId: konto,
  })
  anwendung.wirtschaftsperiodeAbschliessen(2025)

  assert.throws(
    () =>
      anwendung.vorschussAendern(id, {
        zuordnungsjahr: 2026,
        datum: '2026-01-03',
        betragCent: 24000,
        eigentuemerId: vera,
        bankkontoId: konto,
      }),
    /Wirtschaftsperiode 2025 ist mit Fassung 1 abgeschlossen/,
  )
  assert.equal(anwendung.jahresabrechnung(2025).vorschuesseCent, 24000)
  assert.equal(anwendung.vorschuesse(2026).summeCent, 0)
})

test('zwölf bestätigte Monatsvorschüsse werden einzeln und mit richtiger Jahressumme erfasst', () => {
  const anwendung = frischeAnwendung()
  const { vera, konto } = aufbau(anwendung)
  const eingabe = {
    bestaetigt: true,
    idempotenzschluessel: 'stapel-vera-2026',
    zuordnungsjahr: 2026,
    eigentuemerId: vera,
    bankkontoId: konto,
    zahlungen: Array.from({ length: 12 }, (_, index) => ({
      zuordnungsmonat: index + 1,
      betragCent: 25000,
    })),
  }

  const ids = anwendung.vorschussStapelErfassen(eingabe)
  const zeile = zeileFuer(anwendung, 2026, vera)

  assert.equal(ids.length, 12)
  assert.equal(zeile.vorschuesse.length, 12)
  assert.deepEqual(
    zeile.vorschuesse.map(({ zuordnungsmonat, datum }) => ({ zuordnungsmonat, datum })),
    Array.from({ length: 12 }, (_, index) => ({ zuordnungsmonat: index + 1, datum: null })),
  )
  assert.equal(zeile.summeCent, 300000)
  assert.equal(anwendung.vorschuesse(2026).summeCent, 300000)
  assert.equal(anwendung.jahresabrechnung(2026).vorschuesseCent, 300000)
  assert.equal(stand(anwendung, konto), 300000)
})

test('ausgelassene Monate und abweichende Monatsbeträge stimmen in der Vorschau-Summe', () => {
  const anwendung = frischeAnwendung()
  const { vera, hendrik, konto } = aufbau(anwendung)

  anwendung.vorschussStapelErfassen({
    bestaetigt: true,
    idempotenzschluessel: 'stapel-vera-2026',
    zuordnungsjahr: 2026,
    eigentuemerId: vera,
    bankkontoId: konto,
    zahlungen: Array.from({ length: 12 }, (_, index) => ({
      zuordnungsmonat: index + 1,
      betragCent: 25000,
    })).filter((zahlung) => zahlung.zuordnungsmonat !== 8),
  })
  anwendung.vorschussStapelErfassen({
    bestaetigt: true,
    idempotenzschluessel: 'stapel-hendrik-2026',
    zuordnungsjahr: 2026,
    eigentuemerId: hendrik,
    bankkontoId: konto,
    zahlungen: Array.from({ length: 12 }, (_, index) => ({
      zuordnungsmonat: index + 1,
      betragCent: index === 3 ? 30000 : 25000,
    })).filter((zahlung) => zahlung.zuordnungsmonat !== 8),
  })

  assert.equal(zeileFuer(anwendung, 2026, vera).vorschuesse.length, 11)
  assert.equal(zeileFuer(anwendung, 2026, vera).summeCent, 275000)
  assert.equal(zeileFuer(anwendung, 2026, hendrik).summeCent, 280000)
  assert.equal(anwendung.vorschuesse(2026).summeCent, 555000)
})

test('ein identischer Monatsstapel bleibt nach Neustart idempotent', () => {
  const datei = frischeDatenbankdatei()
  let anwendung = gemeinschaftAnwendung(datei)
  const { vera, konto } = aufbau(anwendung)
  const eingabe = {
    bestaetigt: true,
    idempotenzschluessel: 'restart-stapel-2026',
    zuordnungsjahr: 2026,
    eigentuemerId: vera,
    bankkontoId: konto,
    zahlungen: Array.from({ length: 12 }, (_, index) => ({
      zuordnungsmonat: index + 1,
      betragCent: 25000,
    })),
  }

  try {
    const ersteKennungen = anwendung.vorschussStapelErfassen(eingabe)
    anwendung.vorschussAendern(ersteKennungen[0]!, {
      zuordnungsjahr: 2026,
      zuordnungsmonat: 1,
      datum: '2026-01-03',
      betragCent: 25000,
      eigentuemerId: vera,
      bankkontoId: konto,
    })
    anwendung.schliessen()
    anwendung = gemeinschaftAnwendung(datei)

    const zweiteKennungen = anwendung.vorschussStapelErfassen(eingabe)
    assert.deepEqual(zweiteKennungen, ersteKennungen)
    assert.equal(zeileFuer(anwendung, 2026, vera).vorschuesse.length, 12)
    assert.equal(anwendung.vorschuesse(2026).summeCent, 300000)
    assert.equal(
      zeileFuer(anwendung, 2026, vera).vorschuesse.find(({ zuordnungsmonat }) => zuordnungsmonat === 1)
        ?.datum,
      '2026-01-03',
    )
  } finally {
    anwendung.schliessen()
  }
})

test('ein vorhandener Monatsvorschuss weist den ganzen Stapel ohne Teilübernahme ab', () => {
  const anwendung = frischeAnwendung()
  const { vera, konto } = aufbau(anwendung)
  anwendung.vorschussErfassen({
    zuordnungsjahr: 2026,
    zuordnungsmonat: 6,
    datum: null,
    betragCent: 25000,
    eigentuemerId: vera,
    bankkontoId: konto,
  })

  assert.throws(
    () =>
      anwendung.vorschussStapelErfassen({
        bestaetigt: true,
        idempotenzschluessel: 'existing-month-conflict',
        zuordnungsjahr: 2026,
        eigentuemerId: vera,
        bankkontoId: konto,
        zahlungen: [
          { zuordnungsmonat: 1, betragCent: 25000 },
          { zuordnungsmonat: 6, betragCent: 30000 },
        ],
      }),
    /Monatsstapel wurde nicht übernommen/,
  )

  assert.equal(zeileFuer(anwendung, 2026, vera).vorschuesse.length, 1)
  assert.equal(anwendung.vorschuesse(2026).summeCent, 25000)
})

test('mehrere tatsächliche Teilzahlungen desselben Monats bleiben einzeln erfassbar', () => {
  const anwendung = frischeAnwendung()
  const { vera, konto } = aufbau(anwendung)
  anwendung.vorschussErfassen({
    zuordnungsjahr: 2026,
    zuordnungsmonat: 6,
    datum: null,
    betragCent: 10000,
    eigentuemerId: vera,
    bankkontoId: konto,
  })
  anwendung.vorschussErfassen({
    zuordnungsjahr: 2026,
    zuordnungsmonat: 6,
    datum: null,
    betragCent: 15000,
    eigentuemerId: vera,
    bankkontoId: konto,
  })

  assert.equal(zeileFuer(anwendung, 2026, vera).vorschuesse.length, 2)
  assert.equal(anwendung.vorschuesse(2026).summeCent, 25000)
})

test('ein wiederverwendeter Idempotenzschlüssel weist einen anderen Stapel ab', () => {
  const anwendung = frischeAnwendung()
  const { vera, konto } = aufbau(anwendung)
  const eingabe = {
    bestaetigt: true,
    idempotenzschluessel: 'wiederverwendeter-schluessel',
    zuordnungsjahr: 2026,
    eigentuemerId: vera,
    bankkontoId: konto,
    zahlungen: [{ zuordnungsmonat: 1, betragCent: 25000 }],
  }
  anwendung.vorschussStapelErfassen(eingabe)

  assert.throws(
    () =>
      anwendung.vorschussStapelErfassen({
        ...eingabe,
        zahlungen: [{ zuordnungsmonat: 1, betragCent: 30000 }],
      }),
    /für einen anderen Monatsstapel verwendet/,
  )
  assert.equal(zeileFuer(anwendung, 2026, vera).vorschuesse.length, 1)
  assert.equal(anwendung.vorschuesse(2026).summeCent, 25000)
})

test('Zahlungen ohne Monatszuordnung müssen vor der Sammelerfassung geklärt werden', () => {
  const anwendung = frischeAnwendung()
  const { vera, konto } = aufbau(anwendung)
  anwendung.vorschussErfassen({
    zuordnungsjahr: 2026,
    datum: null,
    betragCent: 25000,
    eigentuemerId: vera,
    bankkontoId: konto,
  })

  assert.throws(
    () =>
      anwendung.vorschussStapelErfassen({
        bestaetigt: true,
        idempotenzschluessel: 'monthless-stapel',
        zuordnungsjahr: 2026,
        eigentuemerId: vera,
        bankkontoId: konto,
        zahlungen: [{ zuordnungsmonat: 1, betragCent: 25000 }],
      }),
    /Zahlungen sind noch keinem Monat zugeordnet/,
  )
  assert.equal(zeileFuer(anwendung, 2026, vera).vorschuesse.length, 1)
})

test('ein fehlerhafter oder gesperrter Monatsstapel hinterlässt keine Teilzahlungen', () => {
  const anwendung = frischeAnwendung()
  const { vera, konto } = aufbau(anwendung)

  assert.throws(
    () =>
      anwendung.vorschussStapelErfassen({
        bestaetigt: false,
        idempotenzschluessel: 'unconfirmed-stapel',
        zuordnungsjahr: 2026,
        eigentuemerId: vera,
        bankkontoId: konto,
        zahlungen: [{ zuordnungsmonat: 1, betragCent: 25000 }],
      }),
    /ausdrücklich bestätigt werden/,
  )

  assert.throws(
    () =>
      anwendung.vorschussStapelErfassen({
        bestaetigt: true,
        idempotenzschluessel: 'invalid-stapel',
        zuordnungsjahr: 2026,
        eigentuemerId: vera,
        bankkontoId: konto,
        zahlungen: [
          { zuordnungsmonat: 1, betragCent: 25000 },
          { zuordnungsmonat: 13, betragCent: 25000 },
        ],
      }),
    (fehler: unknown) => fehler instanceof Eingabefehler,
  )
  assert.deepEqual(zeileFuer(anwendung, 2026, vera).vorschuesse, [])

  anwendung.wirtschaftsperiodeAbschliessen(2026)
  assert.throws(
    () =>
      anwendung.vorschussStapelErfassen({
        bestaetigt: true,
        idempotenzschluessel: 'closed-stapel',
        zuordnungsjahr: 2026,
        eigentuemerId: vera,
        bankkontoId: konto,
        zahlungen: [{ zuordnungsmonat: 1, betragCent: 25000 }],
      }),
    /Wirtschaftsperiode 2026 ist mit Fassung 1 abgeschlossen/,
  )
  assert.deepEqual(zeileFuer(anwendung, 2026, vera).vorschuesse, [])
})

function zeileFuer(
  anwendung: GemeinschaftAnwendung,
  jahr: number,
  eigentuemerId: number,
): Vorschusszeile {
  return zeile(anwendung, jahr, eigentuemerId)
}

test('eine Zuordnungsänderung in eine abgeschlossene Zielperiode wird abgewiesen', () => {
  const anwendung = frischeAnwendung()
  const { vera, konto } = aufbau(anwendung)
  anwendung.wirtschaftsperiodeAnlegen(2025)
  const id = anwendung.vorschussErfassen({
    zuordnungsjahr: 2025,
    datum: '2026-01-03',
    betragCent: 24000,
    eigentuemerId: vera,
    bankkontoId: konto,
  })
  anwendung.wirtschaftsperiodeAbschliessen(2026)

  assert.throws(
    () =>
      anwendung.vorschussAendern(id, {
        zuordnungsjahr: 2026,
        datum: '2026-01-03',
        betragCent: 24000,
        eigentuemerId: vera,
        bankkontoId: konto,
      }),
    /Wirtschaftsperiode 2026 ist mit Fassung 1 abgeschlossen/,
  )
  assert.equal(anwendung.vorschuesse(2025).summeCent, 24000)
  assert.equal(anwendung.jahresabrechnung(2026).vorschuesseCent, 0)
})

test('ein unbekannter Eigentümer wird abgewiesen', () => {
  const anwendung = frischeAnwendung()
  const { vera, konto } = aufbau(anwendung)

  assert.throws(
    () => anwendung.vorschussErfassen({
      zuordnungsjahr: 2026,
      datum: '2026-01-03',
      betragCent: 24000,
      eigentuemerId: 999,
      bankkontoId: konto,
    }),
    (fehler: unknown) => fehler instanceof Eingabefehler,
  )
  assert.throws(
    () =>
      anwendung.vorschussAendern(
        anwendung.vorschussErfassen({
          zuordnungsjahr: 2026,
          datum: '2026-01-03',
          betragCent: 24000,
          eigentuemerId: vera,
          bankkontoId: konto,
        }),
        {
          zuordnungsjahr: 2026,
          datum: '2026-01-03',
          betragCent: 24000,
          eigentuemerId: 999,
          bankkontoId: konto,
        },
      ),
    (fehler: unknown) => fehler instanceof Eingabefehler,
  )
})

test('eine unbekannte Kennung wird beim Ändern und Löschen abgewiesen', () => {
  const anwendung = frischeAnwendung()
  const { vera, konto } = aufbau(anwendung)

  assert.throws(
    () =>
      anwendung.vorschussAendern(999, {
        zuordnungsjahr: 2026,
        datum: '2026-01-03',
        betragCent: 24000,
        eigentuemerId: vera,
        bankkontoId: konto,
      }),
    (fehler: unknown) => fehler instanceof Eingabefehler,
  )
  assert.throws(
    () => anwendung.vorschussLoeschen(999),
    (fehler: unknown) => fehler instanceof Eingabefehler,
  )
})

test('erfasste Vorschüsse überdauern einen Neustart', () => {
  const datei = frischeDatenbankdatei()

  const vorher = gemeinschaftAnwendung(datei)
  const { vera, konto } = aufbau(vorher)
  vorher.wirtschaftsperiodeAnlegen(2025)
  vorher.vorschussErfassen({
    zuordnungsjahr: 2025,
    datum: '2026-01-03',
    betragCent: 24000,
    eigentuemerId: vera,
    bankkontoId: konto,
  })
  vorher.schliessen()

  const nachher = gemeinschaftAnwendung(datei)
  try {
    const vorschuss = nachher.vorschuesse(2025).jeEigentuemer[0]?.vorschuesse[0]
    assert.equal(nachher.vorschuesse(2025).summeCent, 24000)
    assert.equal(vorschuss?.zuordnungsjahr, 2025)
    assert.equal(vorschuss?.datum, '2026-01-03')
  } finally {
    nachher.schliessen()
  }
})

test('ein erfasster Vorschuss erhöht den Stand seines Bankkontos', () => {
  const anwendung = frischeAnwendung()
  const { vera, hendrik, konto } = aufbau(anwendung)

  anwendung.vorschussErfassen({
    zuordnungsjahr: 2026,
    datum: '2026-01-03',
    betragCent: 24000,
    eigentuemerId: vera,
    bankkontoId: konto,
  })
  anwendung.vorschussErfassen({
    zuordnungsjahr: 2026,
    datum: '2026-01-04',
    betragCent: 31000,
    eigentuemerId: hendrik,
    bankkontoId: konto,
  })

  // Dasselbe Geld wird nicht zweimal eingetippt: der Vorschuss ist die
  // Geldbewegung und braucht keine Buchung daneben (ADR-0011).
  assert.equal(stand(anwendung, konto), 55000)
})

test('ein erfasster Vorschuss erhöht die Vermögensübersicht der Periode', () => {
  const anwendung = frischeAnwendung()
  const { vera, konto } = aufbau(anwendung)

  anwendung.vorschussErfassen({
    zuordnungsjahr: 2026,
    datum: '2026-01-03',
    betragCent: 24000,
    eigentuemerId: vera,
    bankkontoId: konto,
  })

  const vermoegen = anwendung.jahresabrechnung(2026).vermoegen
  assert.ok(vermoegen !== null)
  assert.equal(vermoegen.summeCent, 24000)
  assert.deepEqual(
    vermoegen.bankkonten.map((eintrag) => eintrag.standCent),
    [24000],
  )
})

test('der Kontostand zählt den Vorschuss nur bis zu seinem Stichtag', () => {
  const anwendung = frischeAnwendung()
  const { vera, konto } = aufbau(anwendung)
  anwendung.wirtschaftsperiodeAnlegen(2027)

  anwendung.vorschussErfassen({
    zuordnungsjahr: 2026,
    datum: '2026-12-30',
    betragCent: 24000,
    eigentuemerId: vera,
    bankkontoId: konto,
  })
  anwendung.vorschussErfassen({
    zuordnungsjahr: 2027,
    datum: '2027-01-02',
    betragCent: 25000,
    eigentuemerId: vera,
    bankkontoId: konto,
  })

  // Die Vermögensübersicht einer Periode zeigt, was am 31. Dezember da war —
  // und nicht, was heute da ist.
  assert.equal(anwendung.jahresabrechnung(2026).vermoegen?.summeCent, 24000)
  assert.equal(anwendung.jahresabrechnung(2027).vermoegen?.summeCent, 49000)
})

test('ein Vorschuss auf ein zweites Bankkonto zählt nur dort', () => {
  const anwendung = frischeAnwendung()
  const { vera, konto } = aufbau(anwendung)
  const ruecklage = anwendung.bankkontoAnlegen({
    bezeichnung: 'Rücklagenkonto',
    zweck: 'erhaltungsruecklage',
    anfangsbestandCent: 0,
    anfangsjahr: 1000,
  })

  anwendung.vorschussErfassen({
    zuordnungsjahr: 2026,
    datum: '2026-01-03',
    betragCent: 24000,
    eigentuemerId: vera,
    bankkontoId: ruecklage,
  })

  assert.equal(stand(anwendung, konto), 0)
  assert.equal(stand(anwendung, ruecklage), 24000)
})

test('ein Vorschuss ohne Bankkonto wird abgewiesen', () => {
  const anwendung = frischeAnwendung()
  const { vera, konto } = aufbau(anwendung)

  // Ohne Bankkonto wäre der Vorschuss keine Geldbewegung, sondern wieder eine
  // Behauptung daneben — und das Geld fehlte im ausgewiesenen Vermögen.
  assert.throws(
    () =>
      anwendung.vorschussErfassen({
        zuordnungsjahr: 2026,
        datum: '2026-01-03',
        betragCent: 24000,
        eigentuemerId: vera,
      } as never),
    (fehler: unknown) => fehler instanceof Eingabefehler,
  )
  assert.throws(
    () =>
      anwendung.vorschussErfassen({
        zuordnungsjahr: 2026,
        datum: '2026-01-03',
        betragCent: 24000,
        eigentuemerId: vera,
        bankkontoId: 999,
      }),
    (fehler: unknown) => fehler instanceof Eingabefehler,
  )
  assert.deepEqual(zeile(anwendung, 2026, vera).vorschuesse, [])
  assert.equal(stand(anwendung, konto), 0)
})

test('das Bankkonto eines Vorschusses ist änderbar, und der Stand folgt ihm', () => {
  const anwendung = frischeAnwendung()
  const { vera, konto } = aufbau(anwendung)
  const zweites = anwendung.bankkontoAnlegen({
    bezeichnung: 'Tagesgeldkonto',
    zweck: 'bewirtschaftung',
    anfangsbestandCent: 0,
    anfangsjahr: 2026,
  })

  const id = anwendung.vorschussErfassen({
    zuordnungsjahr: 2026,
    datum: '2026-01-03',
    betragCent: 24000,
    eigentuemerId: vera,
    bankkontoId: konto,
  })
  anwendung.vorschussAendern(id, {
    zuordnungsjahr: 2026,
    datum: '2026-01-03',
    betragCent: 24000,
    eigentuemerId: vera,
    bankkontoId: zweites,
  })

  assert.equal(stand(anwendung, konto), 0)
  assert.equal(stand(anwendung, zweites), 24000)
})

test('ein gelöschter Vorschuss verschwindet auch aus dem Kontostand', () => {
  const anwendung = frischeAnwendung()
  const { vera, konto } = aufbau(anwendung)

  const id = anwendung.vorschussErfassen({
    zuordnungsjahr: 2026,
    datum: '2026-01-03',
    betragCent: 24000,
    eigentuemerId: vera,
    bankkontoId: konto,
  })
  anwendung.vorschussLoeschen(id)

  assert.equal(stand(anwendung, konto), 0)
})

test('die Übersicht nennt die Bankkonten, auf denen ein Vorschuss eingehen kann', () => {
  const anwendung = frischeAnwendung()
  const { konto } = aufbau(anwendung)

  // Die Oberfläche soll das Konto zur Auswahl stellen können, ohne eine zweite
  // Auskunft dafür zu holen.
  assert.deepEqual(
    anwendung.vorschuesse(2026).bankkonten.map((eintrag) => eintrag.id),
    [konto],
  )
})

test('eine Erstattung ist ein Vorschuss mit negativem Betrag und mindert den Kontostand', () => {
  const anwendung = frischeAnwendung()
  const { vera, konto } = aufbau(anwendung)

  anwendung.vorschussErfassen({
    zuordnungsjahr: 2026,
    datum: '2026-01-03',
    betragCent: 24000,
    eigentuemerId: vera,
    bankkontoId: konto,
  })
  // Das Guthaben des Vorjahres geht im März zurück an den Eigentümer.
  anwendung.vorschussErfassen({
    zuordnungsjahr: 2026,
    datum: '2026-03-15',
    betragCent: -34000,
    eigentuemerId: vera,
    bankkontoId: konto,
  })

  assert.equal(stand(anwendung, konto), -10000)
  assert.equal(anwendung.jahresabrechnung(2026).vermoegen?.summeCent, -10000)
})

test('eine Erstattung mindert, was ein Eigentümer in ihrer Periode geleistet hat', () => {
  const anwendung = frischeAnwendung()
  const { vera, konto } = aufbau(anwendung)

  anwendung.vorschussErfassen({
    zuordnungsjahr: 2026,
    datum: '2026-03-15',
    betragCent: -34000,
    eigentuemerId: vera,
    bankkontoId: konto,
  })
  anwendung.vorschussErfassen({
    zuordnungsjahr: 2026,
    datum: '2026-04-01',
    betragCent: 24000,
    eigentuemerId: vera,
    bankkontoId: konto,
  })

  assert.equal(zeile(anwendung, 2026, vera).summeCent, -10000)
  assert.equal(anwendung.vorschuesse(2026).summeCent, -10000)
})

test('eine Erstattung ist änderbar und löschbar wie jeder Vorschuss', () => {
  const anwendung = frischeAnwendung()
  const { vera, konto } = aufbau(anwendung)

  const id = anwendung.vorschussErfassen({
    zuordnungsjahr: 2026,
    datum: '2026-03-15',
    betragCent: -34000,
    eigentuemerId: vera,
    bankkontoId: konto,
  })
  anwendung.vorschussAendern(id, {
    zuordnungsjahr: 2026,
    datum: '2026-03-15',
    betragCent: -30000,
    eigentuemerId: vera,
    bankkontoId: konto,
  })
  assert.equal(stand(anwendung, konto), -30000)

  anwendung.vorschussLoeschen(id)
  assert.equal(stand(anwendung, konto), 0)
})

test('das Bankkonto eines Vorschusses ist nach dem Abschluss nicht mehr änderbar', () => {
  const anwendung = frischeAnwendung()
  const { vera, konto } = aufbau(anwendung)
  const zweites = anwendung.bankkontoAnlegen({
    bezeichnung: 'Tagesgeldkonto',
    zweck: 'bewirtschaftung',
    anfangsbestandCent: 0,
    anfangsjahr: 2026,
  })

  const id = anwendung.vorschussErfassen({
    zuordnungsjahr: 2026,
    datum: '2026-01-03',
    betragCent: 24000,
    eigentuemerId: vera,
    bankkontoId: konto,
  })
  anwendung.wirtschaftsperiodeAbschliessen(2026)

  // Das Bankkonto ist eine Geldbewegung geworden: es zu verschieben veränderte
  // den Kontostand, den die Fassung festgeschrieben hat.
  assert.throws(
    () =>
      anwendung.vorschussAendern(id, {
        zuordnungsjahr: 2026,
        datum: '2026-01-03',
        betragCent: 24000,
        eigentuemerId: vera,
        bankkontoId: zweites,
      }),
    (fehler: unknown) => fehler instanceof Eingabefehler,
  )
  assert.equal(stand(anwendung, konto), 24000)
  assert.equal(stand(anwendung, zweites), 0)
})
