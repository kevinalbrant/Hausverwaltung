import assert from 'node:assert/strict'
import test from 'node:test'

import {
  Eingabefehler,
  type GemeinschaftAnwendung,
  type Schluesseltyp,
} from '../../src/gemeinschaft/anwendung.ts'
import {
  beispielBankkonto,
  beispielEigentuemer,
  frischeAnwendung,
  legeAchtEinheitenAn,
} from '../hilfen/anwendung.ts'

/**
 * Der Aufbau, den fast jeder Test hier braucht: die acht Einheiten des Hauses,
 * ein Bewirtschaftungskonto, zwei Kostenarten und die Wirtschaftsperiode 2026.
 */
function aufbau(anwendung: GemeinschaftAnwendung) {
  const einheiten = legeAchtEinheitenAn(anwendung)
  anwendung.wirtschaftsperiodeAnlegen(2026)

  return {
    einheiten,
    bankkonto: anwendung.bankkontoAnlegen(beispielBankkonto),
    hausreinigung: anwendung.kostenartAnlegen({ bezeichnung: 'Hausreinigung' }),
    wasser: anwendung.kostenartAnlegen({ bezeichnung: 'Wasserversorgung' }),
  }
}

/** Die Anteile einer Kostenart in der Reihenfolge der Einheiten. */
function anteile(
  anwendung: GemeinschaftAnwendung,
  jahr: number,
  kostenartId: number,
): readonly number[] {
  return posten(anwendung, jahr, kostenartId).anteile.map((anteil) => anteil.betragCent)
}

function posten(anwendung: GemeinschaftAnwendung, jahr: number, kostenartId: number) {
  const gefunden = anwendung
    .verteilung(jahr)
    .posten.find((kandidat) => kandidat.kostenart?.id === kostenartId)
  assert.ok(gefunden !== undefined, `Kostenart ${kostenartId} fehlt in der Verteilung`)
  return gefunden
}

/**
 * Verteilt einen Betrag nach vorgegebenen Gewichten — über die Anwendung und
 * nicht an ihr vorbei: feste Anteile sind die Gewichte, eine Buchung ist der
 * Betrag, und heraus kommen die Anteile je Einheit.
 *
 * So prüfen die Tests der Rundung dieselbe Funktion, die auch jede andere
 * Verteilung benutzt, ohne eine interne Funktion beim Namen zu nennen.
 */
function verteile(betragCent: number, gewichte: readonly number[]): readonly number[] {
  const anwendung = frischeAnwendung()
  const eigentuemer = anwendung.eigentuemerAnlegen(beispielEigentuemer)
  const einheiten = gewichte.map((_, nummer) =>
    anwendung.einheitAnlegen({
      bezeichnung: `Wohnung ${nummer + 1}`,
      miteigentumsanteil: 100,
      wohnflaecheQuadratdezimeter: 5000,
      eigentuemerId: eigentuemer,
    }),
  )

  const bankkonto = anwendung.bankkontoAnlegen(beispielBankkonto)
  const kostenart = anwendung.kostenartAnlegen({ bezeichnung: 'Sonderfall' })
  anwendung.wirtschaftsperiodeAnlegen(2026)
  anwendung.umlageschluesselFestlegen(2026, kostenart, {
    typ: 'festeAnteile',
    festeAnteile: einheiten.map((einheitId, nummer) => ({
      einheitId,
      gewicht: gewichte[nummer] ?? 0,
    })),
  })
  anwendung.buchungErfassen({
    datum: '2026-06-01',
    betragCent,
    bankkontoId: bankkonto,
    kostenartId: kostenart,
    text: 'Rechnung',
  })

  return anteile(anwendung, 2026, kostenart)
}

test('Wirtschaftsperioden sind anleg- und auflistbar', () => {
  const anwendung = frischeAnwendung()

  anwendung.wirtschaftsperiodeAnlegen(2026)
  anwendung.wirtschaftsperiodeAnlegen(2025)

  // Die jüngste zuerst — danach wird am häufigsten gefragt.
  assert.deepEqual(anwendung.verteilung().jahre, [2026, 2025])
  assert.equal(anwendung.verteilung().jahr, 2026)
})

test('ohne eine einzige Periode ist die Verteilung leer und nicht kaputt', () => {
  const anwendung = frischeAnwendung()
  legeAchtEinheitenAn(anwendung)

  const verteilung = anwendung.verteilung()

  assert.equal(verteilung.jahr, null)
  assert.deepEqual(verteilung.jahre, [])
  assert.deepEqual(verteilung.posten, [])
})

test('dieselbe Periode lässt sich nicht zweimal anlegen', () => {
  const anwendung = frischeAnwendung()
  anwendung.wirtschaftsperiodeAnlegen(2026)

  assert.throws(
    () => anwendung.wirtschaftsperiodeAnlegen(2026),
    (fehler: unknown) => fehler instanceof Eingabefehler,
  )
  assert.deepEqual(anwendung.verteilung().jahre, [2026])
})

test('was kein Kalenderjahr ist, wird als Periode abgewiesen', () => {
  const anwendung = frischeAnwendung()

  for (const jahr of [2026.5, 26, 12345, '2026' as never]) {
    assert.throws(
      () => anwendung.wirtschaftsperiodeAnlegen(jahr),
      (fehler: unknown) => fehler instanceof Eingabefehler,
      `angenommen, obwohl kein Kalenderjahr: ${String(jahr)}`,
    )
  }
})

test('eine unbekannte Periode ist kein leeres Ergebnis, sondern ein Fehler', () => {
  const anwendung = frischeAnwendung()
  anwendung.wirtschaftsperiodeAnlegen(2026)

  assert.throws(
    () => anwendung.verteilung(2025),
    (fehler: unknown) => fehler instanceof Eingabefehler,
  )
})

test('ohne eigene Festlegung gilt der Miteigentumsanteil', () => {
  const anwendung = frischeAnwendung()
  const { hausreinigung, wasser } = aufbau(anwendung)

  assert.deepEqual(
    anwendung.verteilung(2026).posten.map((eintrag) => eintrag.schluessel),
    ['miteigentumsanteil', 'miteigentumsanteil'],
  )

  // Auch eine Kostenart, die es beim Anlegen der Periode noch gar nicht gab,
  // beginnt beim Regelfall — die Vorbelegung ist keine einmal geschriebene Zeile.
  const versicherung = anwendung.kostenartAnlegen({ bezeichnung: 'Sach- und Haftpflichtversicherung' })
  assert.equal(posten(anwendung, 2026, versicherung).schluessel, 'miteigentumsanteil')
  assert.equal(posten(anwendung, 2026, hausreinigung).schluessel, 'miteigentumsanteil')
  assert.equal(posten(anwendung, 2026, wasser).schluessel, 'miteigentumsanteil')
})

test('jeder Schlüsseltyp verteilt nach seinem eigenen Maß', () => {
  const anwendung = frischeAnwendung()
  const { einheiten, bankkonto, hausreinigung } = aufbau(anwendung)

  anwendung.buchungErfassen({
    datum: '2026-06-01',
    betragCent: -800000,
    bankkontoId: bankkonto,
    kostenartId: hausreinigung,
    text: 'Treppenhausreinigung',
  })
  anwendung.personenzahlenFestlegen(
    2026,
    einheiten.map((einheitId, nummer) => ({ einheitId, anzahl: nummer < 4 ? 1 : 3 })),
  )

  // Miteigentumsanteile 118/132/125/131/120/128/122/124 von 1000,
  // Wohnflächen 6840/7650/7245/7590/6955/7420/7070/7180 von 57950 Quadratdezimetern.
  const erwartet: Record<Schluesseltyp, readonly number[]> = {
    miteigentumsanteil: [-94400, -105600, -100000, -104800, -96000, -102400, -97600, -99200],
    wohnflaeche: [-94426, -105608, -100017, -104780, -96014, -102433, -97602, -99120],
    einheitenzahl: [-100000, -100000, -100000, -100000, -100000, -100000, -100000, -100000],
    personenzahl: [-50000, -50000, -50000, -50000, -150000, -150000, -150000, -150000],
    festeAnteile: [-800000, 0, 0, 0, 0, 0, 0, 0],
  }

  for (const [typ, betraege] of Object.entries(erwartet) as [Schluesseltyp, readonly number[]][]) {
    anwendung.umlageschluesselFestlegen(2026, hausreinigung, {
      typ,
      // Nur der Sonderfall braucht eigene Gewichte: alles auf die erste Einheit.
      festeAnteile: einheiten.map((einheitId, nummer) => ({
        einheitId,
        gewicht: nummer === 0 ? 1 : 0,
      })),
    })

    assert.deepEqual(anteile(anwendung, 2026, hausreinigung), betraege, `Schlüssel ${typ}`)
    assert.equal(
      anteile(anwendung, 2026, hausreinigung).reduce((bisher, betrag) => bisher + betrag, 0),
      -800000,
      `Schlüssel ${typ}: die Summe geht nicht auf`,
    )
  }
})

test('die Summe der Anteile entspricht exakt dem verteilten Betrag', () => {
  const krummeFaelle: ReadonlyArray<readonly [number, readonly number[]]> = [
    [-100, [1, 1, 1]],
    [-123457, [118, 132, 125, 131, 120, 128, 122, 124]],
    [1, [1, 1, 1, 1, 1, 1, 1, 1]],
    [-1, [5, 3]],
    [-999999, [7, 11, 13]],
    [-1000000, [1, 0, 0, 0, 0, 0, 0, 999999]],
    [7, [3, 3, 3, 3, 3, 3, 3]],
    // Ein vertipptes Gewicht mit fünfzehn Stellen. Betrag mal Gewicht liegt
    // jenseits dessen, was eine Gleitkommazahl genau trifft — die Summe muss
    // trotzdem auf den Cent aufgehen, sonst wäre der Tippfehler nicht nur
    // falsch, sondern unbemerkt falsch.
    [-100000000, [1, 900719925474099]],
  ]

  for (const [betragCent, gewichte] of krummeFaelle) {
    const verteilt = verteile(betragCent, gewichte)
    assert.equal(
      verteilt.reduce((bisher, betrag) => bisher + betrag, 0),
      betragCent,
      `geht nicht auf: ${betragCent} auf ${gewichte.join('/')} ergab ${verteilt.join('/')}`,
    )
  }
})

test('die Summe geht auch dann auf, wenn mehrere Buchungen den Betrag ergeben', () => {
  const anwendung = frischeAnwendung()
  const { bankkonto, hausreinigung } = aufbau(anwendung)

  // Eine Rechnung, eine Gutschrift, eine Nachzahlung — verteilt wird, was unter
  // dem Strich übrig bleibt, und das ist keine glatte Zahl.
  for (const betragCent of [-123457, 4711, -98765]) {
    anwendung.buchungErfassen({
      datum: '2026-06-01',
      betragCent,
      bankkontoId: bankkonto,
      kostenartId: hausreinigung,
      text: 'Rechnung',
    })
  }

  const eintrag = posten(anwendung, 2026, hausreinigung)
  assert.equal(eintrag.betragCent, -217511)
  assert.equal(
    eintrag.anteile.reduce((bisher, anteil) => bisher + anteil.betragCent, 0),
    -217511,
  )
})

test('Rundungsreste gehen an den größten Rest', () => {
  // 100 auf 1/2/3: die Grundanteile 16/33/50 lassen einen Cent übrig, und der
  // größte Rest liegt bei der ersten Einheit (4/6 gegen 2/6 gegen 0/6).
  assert.deepEqual(verteile(100, [1, 2, 3]), [17, 33, 50])

  // Dasselbe mit umgekehrten Vorzeichen: eine Ausgabe wird nicht anders
  // gerundet als eine Einnahme.
  assert.deepEqual(verteile(-100, [1, 2, 3]), [-17, -33, -50])
})

test('bei Gleichstand der Reste entscheidet die Reihenfolge der Einheiten', () => {
  // Drei gleiche Reste, ein Cent zu vergeben: er geht an die erste Einheit —
  // und tut das bei jedem Aufruf wieder.
  assert.deepEqual(verteile(100, [1, 1, 1]), [34, 33, 33])
  assert.deepEqual(verteile(100, [1, 1, 1]), [34, 33, 33])

  // Zwei Cent, vier gleiche Reste: die ersten beiden Einheiten.
  assert.deepEqual(verteile(50, [1, 1, 1, 1]), [13, 13, 12, 12])
})

test('ohne Gewicht keine Verteilung — der Betrag bleibt ausgewiesen stehen', () => {
  const anwendung = frischeAnwendung()
  const { bankkonto, hausreinigung } = aufbau(anwendung)

  anwendung.buchungErfassen({
    datum: '2026-06-01',
    betragCent: -800000,
    bankkontoId: bankkonto,
    kostenartId: hausreinigung,
    text: 'Treppenhausreinigung',
  })
  // Die Personenzahlen sind noch nicht erfasst: es gibt nichts, wonach verteilt
  // werden könnte.
  anwendung.umlageschluesselFestlegen(2026, hausreinigung, { typ: 'personenzahl' })

  const eintrag = posten(anwendung, 2026, hausreinigung)
  assert.equal(eintrag.verteilbar, false)
  assert.equal(eintrag.betragCent, -800000)
  assert.deepEqual(
    eintrag.anteile.map((anteil) => anteil.betragCent),
    [0, 0, 0, 0, 0, 0, 0, 0],
  )
})

test('die Verteilung weist je Kostenart und Einheit Gewicht und Betrag aus', () => {
  const anwendung = frischeAnwendung()
  const { einheiten, bankkonto, hausreinigung, wasser } = aufbau(anwendung)

  anwendung.buchungErfassen({
    datum: '2026-02-01',
    betragCent: -800000,
    bankkontoId: bankkonto,
    kostenartId: hausreinigung,
    text: 'Treppenhausreinigung',
  })
  anwendung.buchungErfassen({
    datum: '2026-03-01',
    betragCent: -160000,
    bankkontoId: bankkonto,
    kostenartId: wasser,
    text: 'Abschlag Wasserwerk',
  })

  const verteilung = anwendung.verteilung(2026)

  assert.deepEqual(
    verteilung.einheiten.map((einheit) => einheit.id),
    einheiten,
  )
  assert.deepEqual(
    verteilung.posten.map((eintrag) => [eintrag.bezeichnung, eintrag.betragCent]),
    [
      ['Hausreinigung', -800000],
      ['Wasserversorgung', -160000],
    ],
  )
  assert.equal(verteilung.summeCent, -960000)

  const [erster] = posten(anwendung, 2026, hausreinigung).anteile
  assert.equal(erster?.einheitId, einheiten[0])
  assert.equal(erster?.gewicht, 118)
  assert.equal(erster?.betragCent, -94400)
})

test('Buchungen ohne Umlage-Merkmal gehen nicht in die Verteilung ein', () => {
  const anwendung = frischeAnwendung()
  const { bankkonto, hausreinigung } = aufbau(anwendung)
  const ruecklage = anwendung.bankkontoAnlegen({
    bezeichnung: 'Tagesgeld Erhaltungsrücklage',
    zweck: 'erhaltungsruecklage',
  })

  anwendung.buchungErfassen({
    datum: '2026-06-01',
    betragCent: -800000,
    bankkontoId: bankkonto,
    kostenartId: hausreinigung,
    text: 'Treppenhausreinigung',
  })
  // Aus der Rücklage bezahlt und damit bereits aufgebracht — verteilte man sie
  // noch einmal, zahlten die Eigentümer sie zweimal.
  anwendung.buchungErfassen({
    datum: '2026-07-01',
    betragCent: -4500000,
    bankkontoId: ruecklage,
    kostenartId: hausreinigung,
    text: 'Dachsanierung',
  })

  assert.equal(posten(anwendung, 2026, hausreinigung).betragCent, -800000)
})

test('nur die Buchungen des Kalenderjahres gehen in dessen Verteilung ein', () => {
  const anwendung = frischeAnwendung()
  const { bankkonto, hausreinigung } = aufbau(anwendung)
  anwendung.wirtschaftsperiodeAnlegen(2027)

  for (const datum of ['2025-12-31', '2026-01-01', '2026-12-31', '2027-01-01']) {
    anwendung.buchungErfassen({
      datum,
      betragCent: -800,
      bankkontoId: bankkonto,
      kostenartId: hausreinigung,
      text: 'Rechnung',
    })
  }

  assert.equal(posten(anwendung, 2026, hausreinigung).betragCent, -1600)
  assert.equal(posten(anwendung, 2027, hausreinigung).betragCent, -800)
})

test('ein Schlüsselwechsel wirkt nur in seiner eigenen Periode', () => {
  const anwendung = frischeAnwendung()
  const { bankkonto, hausreinigung } = aufbau(anwendung)
  anwendung.wirtschaftsperiodeAnlegen(2027)

  for (const jahr of [2026, 2027]) {
    anwendung.buchungErfassen({
      datum: `${jahr}-06-01`,
      betragCent: -800000,
      bankkontoId: bankkonto,
      kostenartId: hausreinigung,
      text: 'Treppenhausreinigung',
    })
  }

  // Ab 2027 wird nach Einheitenzahl geteilt. 2026 ist damit nicht rückwirkend
  // eine andere Abrechnung geworden.
  anwendung.umlageschluesselFestlegen(2027, hausreinigung, { typ: 'einheitenzahl' })

  assert.equal(posten(anwendung, 2026, hausreinigung).schluessel, 'miteigentumsanteil')
  assert.deepEqual(anteile(anwendung, 2026, hausreinigung)[0], -94400)
  assert.equal(posten(anwendung, 2027, hausreinigung).schluessel, 'einheitenzahl')
  assert.deepEqual(anteile(anwendung, 2027, hausreinigung)[0], -100000)
})

test('feste Anteile bleiben je Kostenart und Periode für sich', () => {
  const anwendung = frischeAnwendung()
  const { einheiten, bankkonto, hausreinigung, wasser } = aufbau(anwendung)

  for (const kostenartId of [hausreinigung, wasser]) {
    anwendung.buchungErfassen({
      datum: '2026-06-01',
      betragCent: -80000,
      bankkontoId: bankkonto,
      kostenartId,
      text: 'Rechnung',
    })
  }

  anwendung.umlageschluesselFestlegen(2026, hausreinigung, {
    typ: 'festeAnteile',
    festeAnteile: [{ einheitId: einheiten[0] ?? 0, gewicht: 1 }],
  })
  anwendung.umlageschluesselFestlegen(2026, wasser, {
    typ: 'festeAnteile',
    festeAnteile: [{ einheitId: einheiten[1] ?? 0, gewicht: 1 }],
  })

  assert.deepEqual(anteile(anwendung, 2026, hausreinigung), [-80000, 0, 0, 0, 0, 0, 0, 0])
  assert.deepEqual(anteile(anwendung, 2026, wasser), [0, -80000, 0, 0, 0, 0, 0, 0])
})

test('feste Anteile werden ersetzt und nicht ergänzt', () => {
  const anwendung = frischeAnwendung()
  const { einheiten, bankkonto, hausreinigung } = aufbau(anwendung)
  anwendung.buchungErfassen({
    datum: '2026-06-01',
    betragCent: -80000,
    bankkontoId: bankkonto,
    kostenartId: hausreinigung,
    text: 'Rechnung',
  })

  anwendung.umlageschluesselFestlegen(2026, hausreinigung, {
    typ: 'festeAnteile',
    festeAnteile: [{ einheitId: einheiten[0] ?? 0, gewicht: 1 }],
  })
  anwendung.umlageschluesselFestlegen(2026, hausreinigung, {
    typ: 'festeAnteile',
    festeAnteile: [{ einheitId: einheiten[1] ?? 0, gewicht: 1 }],
  })

  assert.deepEqual(anteile(anwendung, 2026, hausreinigung), [0, -80000, 0, 0, 0, 0, 0, 0])
})

test('Personenzahlen sind je Periode erfassbar und werden ersetzt', () => {
  const anwendung = frischeAnwendung()
  const { einheiten } = aufbau(anwendung)

  anwendung.personenzahlenFestlegen(
    2026,
    einheiten.map((einheitId) => ({ einheitId, anzahl: 2 })),
  )
  anwendung.personenzahlenFestlegen(2026, [{ einheitId: einheiten[0] ?? 0, anzahl: 4 }])

  assert.deepEqual(anwendung.verteilung(2026).personenzahlen, [
    { einheitId: einheiten[0] ?? 0, anzahl: 4 },
  ])
})

test('unbrauchbare Festlegungen werden abgewiesen', () => {
  const anwendung = frischeAnwendung()
  const { einheiten, hausreinigung } = aufbau(anwendung)
  const einheitId = einheiten[0] ?? 0

  const abzuweisen: ReadonlyArray<readonly [string, () => void]> = [
    ['unbekannter Schlüsseltyp', () =>
      anwendung.umlageschluesselFestlegen(2026, hausreinigung, { typ: 'losverfahren' as never })],
    ['unbekannte Periode', () =>
      anwendung.umlageschluesselFestlegen(2025, hausreinigung, { typ: 'einheitenzahl' })],
    ['unbekannte Kostenart', () =>
      anwendung.umlageschluesselFestlegen(2026, 999, { typ: 'einheitenzahl' })],
    ['unbekannte Einheit im festen Anteil', () =>
      anwendung.umlageschluesselFestlegen(2026, hausreinigung, {
        typ: 'festeAnteile',
        festeAnteile: [{ einheitId: 999, gewicht: 1 }],
      })],
    ['negativer fester Anteil', () =>
      anwendung.umlageschluesselFestlegen(2026, hausreinigung, {
        typ: 'festeAnteile',
        festeAnteile: [{ einheitId, gewicht: -1 }],
      })],
    ['gebrochener fester Anteil', () =>
      anwendung.umlageschluesselFestlegen(2026, hausreinigung, {
        typ: 'festeAnteile',
        festeAnteile: [{ einheitId, gewicht: 1.5 }],
      })],
    ['negative Personenzahl', () =>
      anwendung.personenzahlenFestlegen(2026, [{ einheitId, anzahl: -1 }])],
    ['Personenzahl in unbekannter Periode', () =>
      anwendung.personenzahlenFestlegen(2025, [{ einheitId, anzahl: 1 }])],
    ['Personenzahl einer unbekannten Einheit', () =>
      anwendung.personenzahlenFestlegen(2026, [{ einheitId: 999, anzahl: 1 }])],
  ]

  for (const [was, versuch] of abzuweisen) {
    assert.throws(versuch, (fehler: unknown) => fehler instanceof Eingabefehler, `angenommen: ${was}`)
  }

  // Und nichts davon hat etwas hinterlassen.
  assert.equal(posten(anwendung, 2026, hausreinigung).schluessel, 'miteigentumsanteil')
  assert.deepEqual(anwendung.verteilung(2026).personenzahlen, [])
})

test('die Verteilung sagt, ob ihre Periode abgeschlossen und damit eingefroren ist', () => {
  const anwendung = frischeAnwendung()
  aufbau(anwendung)

  assert.equal(anwendung.verteilung(2026).abgeschlossen, false)

  anwendung.wirtschaftsperiodeAbschliessen(2026)
  assert.equal(anwendung.verteilung(2026).abgeschlossen, true)

  anwendung.wirtschaftsperiodeOeffnen(2026, 'Korrektur')
  assert.equal(anwendung.verteilung(2026).abgeschlossen, false)
})

test('ein Posten ohne Gewicht bleibt in der Jahresabrechnung als Abweichung stehen', () => {
  const anwendung = frischeAnwendung()
  const { bankkonto, hausreinigung } = aufbau(anwendung)
  anwendung.umlageschluesselFestlegen(2026, hausreinigung, { typ: 'personenzahl' })
  anwendung.buchungErfassen({
    datum: '2026-03-01',
    betragCent: -10001,
    bankkontoId: bankkonto,
    kostenartId: hausreinigung,
    text: 'Reinigung',
  })

  const uebersicht = anwendung.verteilung(2026)
  assert.equal(uebersicht.summeCent, -10001)
  assert.equal(uebersicht.verteiltCent, 0)

  const { kostenCent, verteiltCent } = anwendung.jahresabrechnung(2026)
  assert.equal(kostenCent, -10001)
  assert.equal(verteiltCent, 0)
})
