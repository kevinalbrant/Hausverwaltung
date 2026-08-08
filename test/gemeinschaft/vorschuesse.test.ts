import assert from 'node:assert/strict'
import test from 'node:test'

import {
  Eingabefehler,
  gemeinschaftAnwendung,
  type GemeinschaftAnwendung,
  type Vorschusszeile,
} from '../../src/gemeinschaft/anwendung.ts'
import {
  beispielEigentuemer,
  frischeAnwendung,
  frischeDatenbankdatei,
} from '../hilfen/anwendung.ts'

/**
 * Der Aufbau, den fast jeder Test hier braucht: zwei Eigentümer und die
 * Wirtschaftsperiode 2026. Einheiten spielen keine Rolle — ein Vorschuss wird
 * von einem Eigentümer gezahlt, nicht von einer Wohnung.
 */
function aufbau(anwendung: GemeinschaftAnwendung) {
  const vera = anwendung.eigentuemerAnlegen(beispielEigentuemer)
  const hendrik = anwendung.eigentuemerAnlegen({
    name: 'Hendrik Loos',
    anschrift: { strasse: 'Lindenstraße 7', plz: '30159', ort: 'Hannover' },
  })
  anwendung.wirtschaftsperiodeAnlegen(2026)

  return { vera, hendrik }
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

test('ein Vorschuss ist je Eigentümer mit Datum und Betrag erfassbar', () => {
  const anwendung = frischeAnwendung()
  const { vera } = aufbau(anwendung)

  anwendung.vorschussErfassen({ datum: '2026-01-03', betragCent: 24000, eigentuemerId: vera })
  anwendung.vorschussErfassen({ datum: '2026-02-02', betragCent: 24000, eigentuemerId: vera })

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
  const { vera, hendrik } = aufbau(anwendung)

  const id = anwendung.vorschussErfassen({
    datum: '2026-01-03',
    betragCent: 24000,
    eigentuemerId: vera,
  })
  // Auch der Eigentümer ist änderbar: eine Zahlung, die dem Falschen
  // zugeordnet wurde, ist genau der Fehler, den diese Seite finden soll.
  anwendung.vorschussAendern(id, {
    datum: '2026-01-05',
    betragCent: 25000,
    eigentuemerId: hendrik,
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
  const { vera } = aufbau(anwendung)

  const id = anwendung.vorschussErfassen({
    datum: '2026-01-03',
    betragCent: 24000,
    eigentuemerId: vera,
  })
  anwendung.vorschussLoeschen(id)

  assert.deepEqual(zeile(anwendung, 2026, vera).vorschuesse, [])
  assert.equal(anwendung.vorschuesse(2026).summeCent, 0)
})

test('die Übersicht weist die Vorschüsse je Eigentümer und in Summe aus', () => {
  const anwendung = frischeAnwendung()
  const { vera, hendrik } = aufbau(anwendung)

  anwendung.vorschussErfassen({ datum: '2026-01-03', betragCent: 24000, eigentuemerId: vera })
  anwendung.vorschussErfassen({ datum: '2026-02-02', betragCent: 24000, eigentuemerId: vera })
  anwendung.vorschussErfassen({ datum: '2026-01-04', betragCent: 31000, eigentuemerId: hendrik })

  assert.equal(zeile(anwendung, 2026, vera).summeCent, 48000)
  assert.equal(zeile(anwendung, 2026, hendrik).summeCent, 31000)
  assert.equal(anwendung.vorschuesse(2026).summeCent, 79000)
})

test('ein Eigentümer ohne Zahlung steht mit null in der Übersicht', () => {
  const anwendung = frischeAnwendung()
  const { vera, hendrik } = aufbau(anwendung)

  anwendung.vorschussErfassen({ datum: '2026-01-03', betragCent: 24000, eigentuemerId: vera })

  // Wer nichts gezahlt hat, ist die Nachricht — er darf nicht aus der
  // Aufstellung verschwinden, nur weil zu ihm keine Zeile existiert.
  assert.deepEqual(
    anwendung.vorschuesse(2026).jeEigentuemer.map((eintrag) => eintrag.summeCent),
    [24000, 0],
  )
  assert.deepEqual(zeile(anwendung, 2026, hendrik).vorschuesse, [])
})

test('ein Vorschuss zählt in die Periode, in die sein Zahlungsdatum fällt', () => {
  const anwendung = frischeAnwendung()
  const { vera } = aufbau(anwendung)
  anwendung.wirtschaftsperiodeAnlegen(2025)

  // Der Dezember-Vorschuss, der erst am Silvestertag ankommt, gehört noch in
  // 2025; der am Neujahrstag gebuchte gehört schon in 2026.
  anwendung.vorschussErfassen({ datum: '2025-12-31', betragCent: 24000, eigentuemerId: vera })
  anwendung.vorschussErfassen({ datum: '2026-01-01', betragCent: 25000, eigentuemerId: vera })

  assert.equal(anwendung.vorschuesse(2025).summeCent, 24000)
  assert.equal(anwendung.vorschuesse(2026).summeCent, 25000)
})

test('ohne Jahresangabe zeigt die Übersicht die jüngste Periode', () => {
  const anwendung = frischeAnwendung()
  const { vera } = aufbau(anwendung)
  anwendung.wirtschaftsperiodeAnlegen(2025)

  anwendung.vorschussErfassen({ datum: '2025-06-01', betragCent: 24000, eigentuemerId: vera })
  anwendung.vorschussErfassen({ datum: '2026-06-01', betragCent: 25000, eigentuemerId: vera })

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
  const { vera } = aufbau(anwendung)

  // Ein Betrag mit Nachkommastellen ist kein Rundungsfall, sondern ein
  // Vertipper: Beträge sind Ganzzahlen in Cent.
  assert.throws(
    () => anwendung.vorschussErfassen({ datum: '2026-01-03', betragCent: 240.5, eigentuemerId: vera }),
    (fehler: unknown) => fehler instanceof Eingabefehler,
  )
  assert.throws(
    () => anwendung.vorschussErfassen({ datum: '2026-02-30', betragCent: 24000, eigentuemerId: vera }),
    (fehler: unknown) => fehler instanceof Eingabefehler,
  )
  // Ein Vorschuss fließt der Gemeinschaft zu und kennt nur diese eine Richtung.
  assert.throws(
    () => anwendung.vorschussErfassen({ datum: '2026-01-03', betragCent: -24000, eigentuemerId: vera }),
    (fehler: unknown) => fehler instanceof Eingabefehler,
  )
  assert.deepEqual(zeile(anwendung, 2026, vera).vorschuesse, [])
})

test('ein Zahlungsdatum außerhalb jeder angelegten Periode wird abgewiesen', () => {
  const anwendung = frischeAnwendung()
  const { vera } = aufbau(anwendung)

  // Jede Auskunft über Vorschüsse ist die einer Periode: angenommen wäre der
  // Vorschuss danach in keiner Aufstellung mehr zu sehen und nicht mehr zu
  // ändern.
  assert.throws(
    () => anwendung.vorschussErfassen({ datum: '2025-12-30', betragCent: 24000, eigentuemerId: vera }),
    (fehler: unknown) => fehler instanceof Eingabefehler,
  )

  const id = anwendung.vorschussErfassen({
    datum: '2026-01-03',
    betragCent: 24000,
    eigentuemerId: vera,
  })
  assert.throws(
    () => anwendung.vorschussAendern(id, { datum: '2025-12-30', betragCent: 24000, eigentuemerId: vera }),
    (fehler: unknown) => fehler instanceof Eingabefehler,
  )
  assert.equal(zeile(anwendung, 2026, vera).vorschuesse.length, 1)
})

test('ein unbekannter Eigentümer wird abgewiesen', () => {
  const anwendung = frischeAnwendung()
  const { vera } = aufbau(anwendung)

  assert.throws(
    () => anwendung.vorschussErfassen({ datum: '2026-01-03', betragCent: 24000, eigentuemerId: 999 }),
    (fehler: unknown) => fehler instanceof Eingabefehler,
  )
  assert.throws(
    () =>
      anwendung.vorschussAendern(
        anwendung.vorschussErfassen({
          datum: '2026-01-03',
          betragCent: 24000,
          eigentuemerId: vera,
        }),
        { datum: '2026-01-03', betragCent: 24000, eigentuemerId: 999 },
      ),
    (fehler: unknown) => fehler instanceof Eingabefehler,
  )
})

test('eine unbekannte Kennung wird beim Ändern und Löschen abgewiesen', () => {
  const anwendung = frischeAnwendung()
  const { vera } = aufbau(anwendung)

  assert.throws(
    () =>
      anwendung.vorschussAendern(999, {
        datum: '2026-01-03',
        betragCent: 24000,
        eigentuemerId: vera,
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
  const { vera } = aufbau(vorher)
  vorher.vorschussErfassen({ datum: '2026-01-03', betragCent: 24000, eigentuemerId: vera })
  vorher.schliessen()

  const nachher = gemeinschaftAnwendung(datei)
  try {
    assert.equal(nachher.vorschuesse(2026).summeCent, 24000)
  } finally {
    nachher.schliessen()
  }
})
