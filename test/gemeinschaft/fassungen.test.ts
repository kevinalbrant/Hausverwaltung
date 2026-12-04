import assert from 'node:assert/strict'
import test from 'node:test'

import {
  Eingabefehler,
  gemeinschaftAnwendung,
  type GemeinschaftAnwendung,
} from '../../src/gemeinschaft/anwendung.ts'
import {
  beispielEigentuemer,
  frischeAnwendung,
  frischeDatenbankdatei,
} from '../hilfen/anwendung.ts'

/**
 * Zwei Einheiten, ein Konto, eine Kostenart, eine Periode — gerade genug, damit
 * eine Abrechnung Zahlen hat, an denen sich das Einfrieren zeigen lässt.
 *
 * Miteigentumsanteile 400 / 600: was auf sie entfällt, ist im Kopf nachzurechnen.
 */
function aufbau(anwendung: GemeinschaftAnwendung) {
  const vera = anwendung.eigentuemerAnlegen(beispielEigentuemer)
  const hendrik = anwendung.eigentuemerAnlegen({
    name: 'Hendrik Loos',
    anschrift: { strasse: 'Lindenstraße 7', plz: '30159', ort: 'Hannover' },
  })

  const einheiten = [
    anwendung.einheitAnlegen({
      bezeichnung: 'Wohnung 1',
      miteigentumsanteil: 400,
      wohnflaecheQuadratdezimeter: 5000,
      eigentuemerId: vera,
    }),
    anwendung.einheitAnlegen({
      bezeichnung: 'Wohnung 2',
      miteigentumsanteil: 600,
      wohnflaecheQuadratdezimeter: 5000,
      eigentuemerId: hendrik,
    }),
  ] as const

  const giro = anwendung.bankkontoAnlegen({
    bezeichnung: 'Girokonto Bewirtschaftung',
    zweck: 'bewirtschaftung',
    anfangsbestandCent: 0,
    anfangsjahr: 2026,
  })
  const versicherung = anwendung.kostenartAnlegen({ bezeichnung: 'Versicherung' })

  anwendung.wirtschaftsperiodeAnlegen(2026)
  anwendung.umlageschluesselFestlegen(2026, versicherung, { typ: 'miteigentumsanteil' })
  anwendung.buchungErfassen({
    jahr: 2026,
    datum: '2026-03-01',
    betragCent: -100000,
    bankkontoId: giro,
    kostenartId: versicherung,
    text: 'Gebäudeversicherung 2026',
  })
  anwendung.vorschussErfassen({
    zuordnungsjahr: 2026,
    datum: '2026-01-05',
    betragCent: 40000,
    eigentuemerId: vera,
    bankkontoId: giro,
  })

  return { vera, hendrik, einheiten, giro, versicherung }
}

/** Der Kostenanteil einer Einheit in der Abrechnung. */
function kostenVon(anwendung: GemeinschaftAnwendung, einheitId: number, fassung?: number): number {
  const abrechnung = anwendung.jahresabrechnung(2026, fassung)
  const eintrag = abrechnung.einzelabrechnungen.find(
    (kandidat) => kandidat.einheit.id === einheitId,
  )
  assert.ok(eintrag !== undefined, `Einheit ${einheitId} fehlt in der Jahresabrechnung`)
  return eintrag.kostenCent
}

test('eine offene Periode wird bei jedem Aufruf neu gerechnet', () => {
  const anwendung = frischeAnwendung()
  const teile = aufbau(anwendung)

  const abrechnung = anwendung.jahresabrechnung(2026)
  assert.equal(abrechnung.fassung, null)
  assert.equal(abrechnung.abgeschlossen, false)
  assert.deepEqual(abrechnung.fassungen, [])

  anwendung.buchungErfassen({
    jahr: 2026,
    datum: '2026-04-01',
    betragCent: -50000,
    bankkontoId: teile.giro,
    kostenartId: teile.versicherung,
    text: 'Nachtrag',
  })

  assert.equal(anwendung.jahresabrechnung(2026).kostenCent, -150000)
})

test('der Abschluss speichert das berechnete Ergebnis als Fassung 1', () => {
  const anwendung = frischeAnwendung()
  const teile = aufbau(anwendung)

  const vorher = anwendung.jahresabrechnung(2026)
  const nummer = anwendung.wirtschaftsperiodeAbschliessen(2026)
  assert.equal(nummer, 1)

  const nachher = anwendung.jahresabrechnung(2026)
  assert.equal(nachher.fassung, 1)
  assert.equal(nachher.abgeschlossen, true)

  // Dieselben Zahlen wie unmittelbar vor dem Abschluss — und zwar vollständig
  // und nicht nur in der Summe.
  assert.equal(nachher.kostenCent, vorher.kostenCent)
  assert.deepEqual(nachher.gesamtaufstellung, vorher.gesamtaufstellung)
  assert.deepEqual(nachher.einzelabrechnungen, vorher.einzelabrechnungen)
  assert.deepEqual(nachher.vermoegen, vorher.vermoegen)
  assert.equal(nachher.vorschuesseCent, vorher.vorschuesseCent)
  assert.equal(kostenVon(anwendung, teile.einheiten[0]), -40000)
})

test('eine abgeschlossene Periode nimmt keine Buchung, keinen Vorschuss und keinen Schlüssel mehr an', () => {
  const anwendung = frischeAnwendung()
  const teile = aufbau(anwendung)

  const buchung = anwendung.buchungErfassen({
    jahr: 2026,
    datum: '2026-05-01',
    betragCent: -1000,
    bankkontoId: teile.giro,
    kostenartId: teile.versicherung,
    text: 'Kleinkram',
  })
  const vorschuss = anwendung.vorschussErfassen({
    zuordnungsjahr: 2026,
    datum: '2026-02-01',
    betragCent: 1000,
    eigentuemerId: teile.hendrik,
    bankkontoId: teile.giro,
  })
  const zweitesKonto = anwendung.bankkontoAnlegen({
    bezeichnung: 'Rücklagenkonto',
    zweck: 'erhaltungsruecklage',
    anfangsbestandCent: 0,
    anfangsjahr: 2026,
  })
  anwendung.erhaltungsruecklageSchluesselFestlegen(2026, { typ: 'miteigentumsanteil' })
  const umbuchung = anwendung.umbuchungErfassen({
    datum: '2026-06-01',
    betragCent: 5000,
    vonBankkontoId: teile.giro,
    nachBankkontoId: zweitesKonto,
    text: 'Zuführung',
  })

  anwendung.wirtschaftsperiodeAbschliessen(2026)

  const buchungseingabe = {
    jahr: 2026,
    datum: '2026-05-01',
    betragCent: -2000,
    bankkontoId: teile.giro,
    kostenartId: teile.versicherung,
    text: 'Kleinkram, korrigiert',
  }
  assert.throws(() => anwendung.buchungErfassen(buchungseingabe), Eingabefehler)
  assert.throws(() => anwendung.buchungAendern(buchung, buchungseingabe), Eingabefehler)
  assert.throws(() => anwendung.buchungLoeschen(buchung), Eingabefehler)

  const vorschusseingabe = {
    zuordnungsjahr: 2026,
    datum: '2026-02-01',
    betragCent: 2000,
    eigentuemerId: teile.hendrik,
    bankkontoId: teile.giro,
  }
  assert.throws(() => anwendung.vorschussErfassen(vorschusseingabe), Eingabefehler)
  assert.throws(() => anwendung.vorschussAendern(vorschuss, vorschusseingabe), Eingabefehler)
  assert.throws(() => anwendung.vorschussLoeschen(vorschuss), Eingabefehler)

  const umbuchungseingabe = {
    datum: '2026-06-01',
    betragCent: 9000,
    vonBankkontoId: teile.giro,
    nachBankkontoId: zweitesKonto,
    text: 'Zuführung, korrigiert',
  }
  assert.throws(() => anwendung.umbuchungErfassen(umbuchungseingabe), Eingabefehler)
  assert.throws(() => anwendung.umbuchungAendern(umbuchung, umbuchungseingabe), Eingabefehler)
  assert.throws(() => anwendung.umbuchungLoeschen(umbuchung), Eingabefehler)

  assert.throws(
    () => anwendung.umlageschluesselFestlegen(2026, teile.versicherung, { typ: 'wohnflaeche' }),
    Eingabefehler,
  )
  assert.throws(
    () => anwendung.personenzahlenFestlegen(2026, [{ einheitId: teile.einheiten[0], anzahl: 2 }]),
    Eingabefehler,
  )

  // Die Zahlen der Fassung sind davon unberührt geblieben: 1000 € Versicherung,
  // 10 € Kleinkram und die 50 € Zuführung zur Erhaltungsrücklage.
  assert.equal(anwendung.jahresabrechnung(2026).kostenCent, -106000)
})

test('eine Rechnung lässt sich nicht aus einer abgeschlossenen Periode heraus- oder hineinschieben', () => {
  const anwendung = frischeAnwendung()
  const teile = aufbau(anwendung)
  anwendung.wirtschaftsperiodeAnlegen(2027)

  const spaeter = anwendung.buchungErfassen({
    jahr: 2027,
    datum: '2027-03-01',
    betragCent: -1000,
    bankkontoId: teile.giro,
    kostenartId: teile.versicherung,
    text: 'Im Folgejahr',
  })
  const faelligesJahr = anwendung.buchungErfassen({
    jahr: 2026,
    datum: '2027-01-01',
    betragCent: -1000,
    bankkontoId: teile.giro,
    kostenartId: teile.versicherung,
    text: 'Zahlung im Folgejahr, Kosten 2026',
  })
  anwendung.wirtschaftsperiodeAbschliessen(2026)

  // Aus 2027 nach 2026 hinein: der Zahlungstag passt bereits zu 2026, aber die
  // geschlossene Zielperiode darf nicht verändert werden.
  assert.throws(
    () =>
      anwendung.buchungAendern(spaeter, {
        jahr: 2026,
        datum: '2026-03-01',
        betragCent: -1000,
        bankkontoId: teile.giro,
        kostenartId: teile.versicherung,
        text: 'Umdatiert',
      }),
    Eingabefehler,
  )

  // Auch eine bereits dem abgeschlossenen Quelljahr zugeordnete Rechnung
  // lässt sich nicht durch Verschieben in ein offenes Jahr daran vorbeibringen.
  assert.throws(
    () =>
      anwendung.buchungAendern(faelligesJahr, {
        jahr: 2027,
        datum: '2027-01-01',
        betragCent: -1000,
        bankkontoId: teile.giro,
        kostenartId: teile.versicherung,
        text: 'Kosten 2027',
      }),
    Eingabefehler,
  )

  // In der offenen Periode bleibt alles erlaubt.
  assert.doesNotThrow(() =>
    anwendung.buchungAendern(spaeter, {
      jahr: 2027,
      datum: '2027-04-01',
      betragCent: -1000,
      bankkontoId: teile.giro,
      kostenartId: teile.versicherung,
      text: 'Umdatiert in 2027',
    }),
  )
})

test('eine offene Periode neben einer abgeschlossenen bleibt änderbar', () => {
  const anwendung = frischeAnwendung()
  const teile = aufbau(anwendung)
  anwendung.wirtschaftsperiodeAnlegen(2027)
  anwendung.wirtschaftsperiodeAbschliessen(2026)

  assert.doesNotThrow(() =>
    anwendung.buchungErfassen({
      jahr: 2027,
      datum: '2027-03-01',
      betragCent: -1000,
      bankkontoId: teile.giro,
      kostenartId: teile.versicherung,
      text: 'Im Folgejahr',
    }),
  )
  assert.doesNotThrow(() =>
    anwendung.umlageschluesselFestlegen(2027, teile.versicherung, { typ: 'wohnflaeche' }),
  )
})

test('eine abgeschlossene Periode ist nur mit Kommentar wieder öffenbar', () => {
  const anwendung = frischeAnwendung()
  aufbau(anwendung)
  anwendung.wirtschaftsperiodeAbschliessen(2026)

  assert.throws(() => anwendung.wirtschaftsperiodeOeffnen(2026, ''), Eingabefehler)
  assert.throws(() => anwendung.wirtschaftsperiodeOeffnen(2026, '   '), Eingabefehler)
  assert.equal(anwendung.jahresabrechnung(2026).abgeschlossen, true)

  anwendung.wirtschaftsperiodeOeffnen(2026, 'Versicherungsrate war doppelt erfasst.')

  const abrechnung = anwendung.jahresabrechnung(2026)
  assert.equal(abrechnung.abgeschlossen, false)
  // Ohne geltende Fassung wird wieder gerechnet.
  assert.equal(abrechnung.fassung, null)
})

test('eine offene Periode lässt sich nicht öffnen und eine abgeschlossene nicht erneut abschließen', () => {
  const anwendung = frischeAnwendung()
  aufbau(anwendung)

  assert.throws(() => anwendung.wirtschaftsperiodeOeffnen(2026, 'Grundlos'), Eingabefehler)

  anwendung.wirtschaftsperiodeAbschliessen(2026)
  assert.throws(() => anwendung.wirtschaftsperiodeAbschliessen(2026), Eingabefehler)
})

test('der erneute Abschluss erzeugt die nächste Fassung und lässt die vorherige stehen', () => {
  const anwendung = frischeAnwendung()
  const teile = aufbau(anwendung)

  anwendung.wirtschaftsperiodeAbschliessen(2026)
  assert.equal(kostenVon(anwendung, teile.einheiten[0]), -40000)

  anwendung.wirtschaftsperiodeOeffnen(2026, 'Hausreinigung fehlte.')
  anwendung.buchungErfassen({
    jahr: 2026,
    datum: '2026-07-01',
    betragCent: -50000,
    bankkontoId: teile.giro,
    kostenartId: teile.versicherung,
    text: 'Nachgetragen',
  })

  assert.equal(anwendung.wirtschaftsperiodeAbschliessen(2026), 2)

  const abrechnung = anwendung.jahresabrechnung(2026)
  assert.equal(abrechnung.fassung, 2)
  assert.equal(abrechnung.kostenCent, -150000)
  assert.equal(kostenVon(anwendung, teile.einheiten[0]), -60000)

  // Die erste Fassung ist unverändert lesbar — beide Stände lassen sich
  // nebeneinanderlegen.
  const erste = anwendung.jahresabrechnung(2026, 1)
  assert.equal(erste.fassung, 1)
  assert.equal(erste.kostenCent, -100000)
  assert.equal(kostenVon(anwendung, teile.einheiten[0], 1), -40000)
})

test('die Fassungshistorie nennt jede Fassung samt dem Kommentar zu ihrem Öffnen', () => {
  const anwendung = frischeAnwendung()
  aufbau(anwendung)

  anwendung.wirtschaftsperiodeAbschliessen(2026)
  anwendung.wirtschaftsperiodeOeffnen(2026, 'Hausreinigung fehlte.')
  anwendung.wirtschaftsperiodeAbschliessen(2026)
  anwendung.wirtschaftsperiodeOeffnen(2026, 'Wohnfläche der Wohnung 2 war falsch.')
  anwendung.wirtschaftsperiodeAbschliessen(2026)

  const { fassungen } = anwendung.jahresabrechnung(2026)
  assert.deepEqual(
    fassungen.map((eintrag) => [eintrag.nummer, eintrag.geoeffnet?.kommentar ?? null]),
    [
      [3, null],
      [2, 'Wohnfläche der Wohnung 2 war falsch.'],
      [1, 'Hausreinigung fehlte.'],
    ],
  )
  for (const eintrag of fassungen) {
    assert.match(eintrag.abgeschlossenAm, /^\d{4}-\d{2}-\d{2}T/)
  }
})

test('eine Fassung liefert die damaligen Zahlen, auch wenn sich die Stammdaten geändert haben', () => {
  const anwendung = frischeAnwendung()
  const teile = aufbau(anwendung)

  anwendung.wirtschaftsperiodeAbschliessen(2026)
  const damals = anwendung.jahresabrechnung(2026)

  // Nach dem Abschluss ändert sich die Welt: ein Eigentümerwechsel, eine
  // umbenannte Kostenart, eine andere Wohnfläche.
  anwendung.einheitAendern(teile.einheiten[0], {
    bezeichnung: 'Wohnung 1, umbenannt',
    miteigentumsanteil: 100,
    wohnflaecheQuadratdezimeter: 9999,
    eigentuemerId: teile.hendrik,
  })
  anwendung.kostenartAendern(teile.versicherung, { bezeichnung: 'Gebäudeversicherung' })

  assert.deepEqual(anwendung.jahresabrechnung(2026), damals)
  assert.equal(kostenVon(anwendung, teile.einheiten[0]), -40000)
  assert.equal(
    anwendung.jahresabrechnung(2026).einzelabrechnungen[0]?.einheit.bezeichnung,
    'Wohnung 1',
  )
})

test('eine unbekannte Fassung wird abgewiesen', () => {
  const anwendung = frischeAnwendung()
  aufbau(anwendung)
  anwendung.wirtschaftsperiodeAbschliessen(2026)

  assert.throws(() => anwendung.jahresabrechnung(2026, 2), Eingabefehler)
  assert.throws(() => anwendung.jahresabrechnung(2026, 0), Eingabefehler)
})

test('Abschluss und Öffnen einer unbekannten Periode werden abgewiesen', () => {
  const anwendung = frischeAnwendung()
  aufbau(anwendung)

  assert.throws(() => anwendung.wirtschaftsperiodeAbschliessen(2030), Eingabefehler)
  assert.throws(() => anwendung.wirtschaftsperiodeOeffnen(2030, 'Grund'), Eingabefehler)
})

test('Fassungen überdauern einen Neustart', () => {
  const datei = frischeDatenbankdatei()

  const vorher = gemeinschaftAnwendung(datei)
  const teile = aufbau(vorher)
  vorher.wirtschaftsperiodeAbschliessen(2026)
  vorher.wirtschaftsperiodeOeffnen(2026, 'Nachtrag nötig.')
  vorher.buchungErfassen({
    jahr: 2026,
    datum: '2026-08-01',
    betragCent: -20000,
    bankkontoId: teile.giro,
    kostenartId: teile.versicherung,
    text: 'Nachtrag',
  })
  vorher.wirtschaftsperiodeAbschliessen(2026)
  vorher.schliessen()

  const nachher = gemeinschaftAnwendung(datei)
  try {
    const abrechnung = nachher.jahresabrechnung(2026)
    assert.equal(abrechnung.fassung, 2)
    assert.equal(abrechnung.kostenCent, -120000)
    assert.equal(abrechnung.fassungen.length, 2)
    assert.equal(nachher.jahresabrechnung(2026, 1).kostenCent, -100000)
  } finally {
    nachher.schliessen()
  }
})
