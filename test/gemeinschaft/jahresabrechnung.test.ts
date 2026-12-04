import assert from 'node:assert/strict'
import test from 'node:test'

import {
  Eingabefehler,
  type Einzelabrechnung,
  type GemeinschaftAnwendung,
} from '../../src/gemeinschaft/anwendung.ts'
import { beispielEigentuemer, frischeAnwendung } from '../hilfen/anwendung.ts'

/**
 * Ein Haus, klein genug, um jede Zahl im Kopf nachzurechnen: drei Einheiten,
 * zwei Eigentümer — und einer davon besitzt zwei Einheiten, denn genau dort
 * entscheidet sich, wie seine eine Zahlung auf sie verteilt wird.
 *
 * Miteigentumsanteile 200 / 300 / 500, Wohnflächen 50 / 50 / 100 m².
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
      miteigentumsanteil: 200,
      wohnflaecheQuadratdezimeter: 5000,
      eigentuemerId: vera,
    }),
    anwendung.einheitAnlegen({
      bezeichnung: 'Wohnung 2',
      miteigentumsanteil: 300,
      wohnflaecheQuadratdezimeter: 5000,
      eigentuemerId: hendrik,
    }),
    anwendung.einheitAnlegen({
      bezeichnung: 'Wohnung 3',
      miteigentumsanteil: 500,
      wohnflaecheQuadratdezimeter: 10000,
      eigentuemerId: vera,
    }),
  ] as const

  const giro = anwendung.bankkontoAnlegen({
    bezeichnung: 'Girokonto Bewirtschaftung',
    zweck: 'bewirtschaftung',
    anfangsbestandCent: 0,
    anfangsjahr: 1000,
  })
  const ruecklage = anwendung.bankkontoAnlegen({
    bezeichnung: 'Rücklagenkonto',
    zweck: 'erhaltungsruecklage',
    anfangsbestandCent: 0,
    anfangsjahr: 1000,
  })

  const versicherung = anwendung.kostenartAnlegen({ bezeichnung: 'Versicherung' })
  const hausreinigung = anwendung.kostenartAnlegen({ bezeichnung: 'Hausreinigung' })
  const dachsanierung = anwendung.kostenartAnlegen({ bezeichnung: 'Dachsanierung' })

  anwendung.wirtschaftsperiodeAnlegen(2026)
  anwendung.umlageschluesselFestlegen(2026, versicherung, { typ: 'miteigentumsanteil' })
  anwendung.umlageschluesselFestlegen(2026, dachsanierung, { typ: 'miteigentumsanteil' })
  anwendung.umlageschluesselFestlegen(2026, hausreinigung, { typ: 'wohnflaeche' })
  anwendung.erhaltungsruecklageSchluesselFestlegen(2026, { typ: 'miteigentumsanteil' })

  return { vera, hendrik, einheiten, giro, ruecklage, versicherung, hausreinigung, dachsanierung }
}

/**
 * Der volle Bestand einer Wirtschaftsperiode: Kosten auf zwei Schlüsseln, eine
 * aus der Rücklage bezahlte Ausgabe, eine Buchung aus dem Vorjahr — und die
 * Vorschüsse beider Eigentümer.
 *
 * Verteilt ergibt das nach Miteigentumsanteil 200 / 300 / 500 Euro
 * Versicherung und nach Wohnfläche 125 / 125 / 250 Euro Hausreinigung.
 */
function bestand(anwendung: GemeinschaftAnwendung, teile: ReturnType<typeof aufbau>) {
  anwendung.buchungErfassen({
    jahr: 2026,
    datum: '2026-03-01',
    betragCent: -100000,
    bankkontoId: teile.giro,
    kostenartId: teile.versicherung,
    text: 'Gebäudeversicherung 2026',
  })
  anwendung.buchungErfassen({
    jahr: 2026,
    datum: '2026-06-01',
    betragCent: -50000,
    bankkontoId: teile.giro,
    kostenartId: teile.hausreinigung,
    text: 'Treppenhausreinigung',
  })
  // Aus der Rücklage bezahlt: bereits aufgebracht und deshalb nicht noch
  // einmal auf die Eigentümer zu verteilen.
  anwendung.buchungErfassen({
    jahr: 2026,
    datum: '2026-05-01',
    betragCent: -80000,
    bankkontoId: teile.ruecklage,
    kostenartId: teile.dachsanierung,
    text: 'Abschlag Dachdecker',
  })
  // Dem Jahr 2025 zugeordnet: Die Jahresabrechnung 2026 lässt die Kosten
  // unabhängig von der Jahreszahl im Beschreibungstext außen vor.
  anwendung.buchungErfassen({
    jahr: 2025,
    datum: '2025-12-15',
    betragCent: -99999,
    bankkontoId: teile.giro,
    kostenartId: teile.versicherung,
    text: 'Gebäudeversicherung, Vorjahresrate',
  })

  anwendung.vorschussErfassen({
    zuordnungsjahr: 2026,
    datum: '2026-01-05',
    betragCent: 100000,
    eigentuemerId: teile.vera,
    bankkontoId: teile.giro,
  })
  anwendung.vorschussErfassen({
    zuordnungsjahr: 2026,
    datum: '2026-01-05',
    betragCent: 45000,
    eigentuemerId: teile.hendrik,
    bankkontoId: teile.giro,
  })
}

/** Die Einzelabrechnung einer Einheit. */
function fuer(abrechnungen: readonly Einzelabrechnung[], einheitId: number): Einzelabrechnung {
  const gefunden = abrechnungen.find((kandidat) => kandidat.einheit.id === einheitId)
  assert.ok(gefunden !== undefined, `Einheit ${einheitId} fehlt in der Jahresabrechnung`)
  return gefunden
}

test('die Gesamtaufstellung zeigt je Kostenart Betrag und Umlageschlüssel', () => {
  const anwendung = frischeAnwendung()
  const teile = aufbau(anwendung)
  bestand(anwendung, teile)

  const abrechnung = anwendung.jahresabrechnung(2026)

  assert.equal(abrechnung.jahr, 2026)
  assert.deepEqual(
    abrechnung.gesamtaufstellung.map((posten) => ({
      bezeichnung: posten.bezeichnung,
      schluessel: posten.schluessel,
      betragCent: posten.betragCent,
    })),
    [
      { bezeichnung: 'Versicherung', schluessel: 'miteigentumsanteil', betragCent: -100000 },
      { bezeichnung: 'Hausreinigung', schluessel: 'wohnflaeche', betragCent: -50000 },
      // Aus der Rücklage bezahlt: die Kostenart steht da, der Betrag geht
      // nicht in die Verteilung ein.
      { bezeichnung: 'Dachsanierung', schluessel: 'miteigentumsanteil', betragCent: 0 },
      // Solange ein Rücklagenkonto geführt wird, steht die Zuführung als
      // eigener Posten da — hier auf null, weil in diesem Jahr keine
      // umgebucht wurde. Eine ausgefallene Zuführung ist eine Nachricht.
      {
        bezeichnung: 'Zuführung zur Erhaltungsrücklage',
        schluessel: 'miteigentumsanteil',
        betragCent: 0,
      },
    ],
  )
  assert.equal(abrechnung.kostenCent, -150000)
})

test('je Einheit gibt es eine Einzelabrechnung mit den Anteilen je Kostenart', () => {
  const anwendung = frischeAnwendung()
  const teile = aufbau(anwendung)
  bestand(anwendung, teile)

  const abrechnung = anwendung.jahresabrechnung(2026)
  const [erste, zweite, dritte] = teile.einheiten

  assert.deepEqual(
    abrechnung.einzelabrechnungen.map((eintrag) => eintrag.einheit.id),
    [erste, zweite, dritte],
  )
  assert.deepEqual(
    fuer(abrechnung.einzelabrechnungen, dritte).anteile.map((anteil) => ({
      bezeichnung: anteil.bezeichnung,
      betragCent: anteil.betragCent,
    })),
    [
      { bezeichnung: 'Versicherung', betragCent: -50000 },
      { bezeichnung: 'Hausreinigung', betragCent: -25000 },
      { bezeichnung: 'Dachsanierung', betragCent: 0 },
      { bezeichnung: 'Zuführung zur Erhaltungsrücklage', betragCent: 0 },
    ],
  )
  assert.equal(fuer(abrechnung.einzelabrechnungen, erste).kostenCent, -32500)
  assert.equal(fuer(abrechnung.einzelabrechnungen, zweite).kostenCent, -42500)
  assert.equal(fuer(abrechnung.einzelabrechnungen, dritte).kostenCent, -75000)
})

test('die Einzelabrechnung weist geleistete Vorschüsse und Zahlungssaldo aus', () => {
  const anwendung = frischeAnwendung()
  const teile = aufbau(anwendung)
  bestand(anwendung, teile)

  const abrechnung = anwendung.jahresabrechnung(2026)
  const [erste, zweite, dritte] = teile.einheiten

  // Hendrik gehört nur die zweite Einheit; seine 450 Euro stehen dort ganz.
  assert.equal(fuer(abrechnung.einzelabrechnungen, zweite).vorschuesseCent, 45000)
  // Er hat 425 Euro Kosten getragen und 450 gezahlt: 25 Euro Zahlungsüberschuss.
  assert.equal(fuer(abrechnung.einzelabrechnungen, zweite).zahlungssaldoCent, 2500)

  // Veras eine Zahlung über 1000 Euro teilt sich im Verhältnis der Kosten
  // ihrer beiden Einheiten — 325 zu 750 Euro.
  assert.equal(fuer(abrechnung.einzelabrechnungen, erste).vorschuesseCent, 30233)
  assert.equal(fuer(abrechnung.einzelabrechnungen, dritte).vorschuesseCent, 69767)
  assert.equal(fuer(abrechnung.einzelabrechnungen, erste).zahlungssaldoCent, -2267)
  assert.equal(fuer(abrechnung.einzelabrechnungen, dritte).zahlungssaldoCent, -5233)

  assert.equal(abrechnung.vorschuesseCent, 145000)
  assert.equal(abrechnung.nichtZugeordneteVorschuesseCent, 0)
})

test('Jahresübersicht und Jahresabrechnung verwenden dasselbe Vorschussjahr', () => {
  const anwendung = frischeAnwendung()
  const teile = aufbau(anwendung)
  bestand(anwendung, teile)
  anwendung.wirtschaftsperiodeAnlegen(2025)
  anwendung.vorschussErfassen({
    zuordnungsjahr: 2025,
    datum: '2026-01-03',
    betragCent: 25000,
    eigentuemerId: teile.vera,
    bankkontoId: teile.giro,
  })

  assert.equal(anwendung.vorschuesse(2025).summeCent, 25000)
  assert.equal(anwendung.vorschuesse(2026).summeCent, 145000)

  const abrechnung2025 = anwendung.jahresabrechnung(2025)
  const abrechnung2026 = anwendung.jahresabrechnung(2026)
  assert.equal(abrechnung2025.vorschuesseCent, 25000)
  assert.equal(abrechnung2026.vorschuesseCent, 145000)
  assert.equal(
    abrechnung2025.einzelabrechnungen.reduce(
      (summe, eintrag) => summe + eintrag.zahlungssaldoCent,
      0,
    ),
    25000,
  )
})

test('die Summe aller Einzelabrechnungen entspricht exakt der verteilten Gesamtsumme', () => {
  const anwendung = frischeAnwendung()
  const teile = aufbau(anwendung)
  bestand(anwendung, teile)
  // Ein krummer Betrag, der sich nach Wohnfläche nicht glatt teilen lässt:
  // gerade daran muss die Summe aufgehen.
  anwendung.buchungErfassen({
    jahr: 2026,
    datum: '2026-08-08',
    betragCent: -1000001,
    bankkontoId: teile.giro,
    kostenartId: teile.hausreinigung,
    text: 'Grundreinigung',
  })

  const abrechnung = anwendung.jahresabrechnung(2026)

  // Gegen die Gesamtaufstellung geprüft und nicht gegen `verteiltCent`: das
  // ist selbst diese Summe, und ein Vergleich mit ihr prüfte nichts.
  const summeDerGesamtaufstellung = abrechnung.gesamtaufstellung.reduce(
    (bisher, posten) => bisher + (posten.verteilbar ? posten.betragCent : 0),
    0,
  )
  const summeDerEinzelabrechnungen = abrechnung.einzelabrechnungen.reduce(
    (bisher, eintrag) => bisher + eintrag.kostenCent,
    0,
  )
  assert.equal(summeDerEinzelabrechnungen, summeDerGesamtaufstellung)
  assert.equal(summeDerEinzelabrechnungen, abrechnung.kostenCent)

  // Auch die Vorschüsse gehen restlos auf die Einheiten auf.
  assert.equal(
    abrechnung.einzelabrechnungen.reduce((bisher, eintrag) => bisher + eintrag.vorschuesseCent, 0) +
      abrechnung.nichtZugeordneteVorschuesseCent,
    abrechnung.vorschuesseCent,
  )
})

test('ein unverteilbarer Posten steht sichtbar neben der verteilten Summe', () => {
  const anwendung = frischeAnwendung()
  const teile = aufbau(anwendung)
  bestand(anwendung, teile)
  // Nach Personenzahl, und erfasst ist noch keine: der Betrag bleibt stehen,
  // statt aus der Aufstellung zu verschwinden.
  anwendung.umlageschluesselFestlegen(2026, teile.hausreinigung, { typ: 'personenzahl' })

  const abrechnung = anwendung.jahresabrechnung(2026)

  assert.equal(abrechnung.kostenCent, -150000)
  assert.equal(abrechnung.verteiltCent, -100000)
  assert.equal(
    abrechnung.einzelabrechnungen.reduce((bisher, eintrag) => bisher + eintrag.kostenCent, 0),
    -100000,
  )
})

test('die Vermögensübersicht zeigt den Stand jedes Bankkontos zum Ende der Periode', () => {
  const anwendung = frischeAnwendung()
  const teile = aufbau(anwendung)
  bestand(anwendung, teile)
  // Nach dem Stichtag und deshalb nicht mehr im Vermögen dieser Periode.
  anwendung.buchungErfassen({
    jahr: 2027,
    datum: '2027-01-05',
    betragCent: -12345,
    bankkontoId: teile.giro,
    kostenartId: teile.versicherung,
    text: 'Versicherung 2027',
  })

  const vermoegen = anwendung.jahresabrechnung(2026).vermoegen
  assert.ok(vermoegen !== null)

  assert.equal(vermoegen.stichtag, '2026-12-31')
  assert.deepEqual(
    vermoegen.bankkonten.map((konto) => ({
      bezeichnung: konto.bezeichnung,
      standCent: konto.standCent,
    })),
    [
      // Die Vorjahresbuchung ist Teil des Bestands, den die Periode vorfindet;
      // die beiden Vorschüsse über zusammen 1450 € zählen mit, weil ein
      // Vorschuss eine Geldbewegung ist (ADR-0011).
      { bezeichnung: 'Girokonto Bewirtschaftung', standCent: -104999 },
      { bezeichnung: 'Rücklagenkonto', standCent: -80000 },
    ],
  )
  assert.equal(vermoegen.summeCent, -184999)
})

test('Buchungen außerhalb des Periodenzeitraums gehen nicht in die Verteilung ein', () => {
  const anwendung = frischeAnwendung()
  const teile = aufbau(anwendung)
  bestand(anwendung, teile)

  // Die Vorjahresrate über 999,99 Euro liegt auf derselben Kostenart wie die
  // Rate des Jahres — verteilt wird allein die des Jahres.
  const versicherung = anwendung
    .jahresabrechnung(2026)
    .gesamtaufstellung.find((posten) => posten.kostenart?.id === teile.versicherung)
  assert.equal(versicherung?.betragCent, -100000)
})

test('ein Vorschuss, dem keine Einheit gegenübersteht, wird ausgewiesen statt verschwiegen', () => {
  const anwendung = frischeAnwendung()
  const teile = aufbau(anwendung)
  bestand(anwendung, teile)
  const ohneEinheit = anwendung.eigentuemerAnlegen({
    name: 'Marlene Kupfer',
    anschrift: { strasse: 'Kurze Straße 12', plz: '30159', ort: 'Hannover' },
  })
  anwendung.vorschussErfassen({
    zuordnungsjahr: 2026,
    datum: '2026-02-01',
    betragCent: 7000,
    eigentuemerId: ohneEinheit,
    bankkontoId: teile.giro,
  })

  const abrechnung = anwendung.jahresabrechnung(2026)

  assert.equal(abrechnung.nichtZugeordneteVorschuesseCent, 7000)
  assert.equal(abrechnung.vorschuesseCent, 152000)
  assert.equal(
    abrechnung.einzelabrechnungen.reduce((bisher, eintrag) => bisher + eintrag.vorschuesseCent, 0),
    145000,
  )
})

test('ohne verteilte Kosten teilt sich ein Vorschuss nach Miteigentumsanteil', () => {
  const anwendung = frischeAnwendung()
  const teile = aufbau(anwendung)
  // Vorschüsse im Januar, die erste Rechnung kommt später: ohne Kosten gibt es
  // kein Verhältnis, in dem sich Veras Zahlung teilen ließe — der
  // Miteigentumsanteil ist dann der Maßstab, nach dem sie ohnehin bemessen war.
  anwendung.vorschussErfassen({
    zuordnungsjahr: 2026,
    datum: '2026-01-05',
    betragCent: 70000,
    eigentuemerId: teile.vera,
    bankkontoId: teile.giro,
  })

  const abrechnung = anwendung.jahresabrechnung(2026)
  const [erste, , dritte] = teile.einheiten

  assert.equal(fuer(abrechnung.einzelabrechnungen, erste).vorschuesseCent, 20000)
  assert.equal(fuer(abrechnung.einzelabrechnungen, dritte).vorschuesseCent, 50000)
  assert.equal(abrechnung.nichtZugeordneteVorschuesseCent, 0)
})

test('ohne Jahresangabe zeigt die Abrechnung die jüngste Periode', () => {
  const anwendung = frischeAnwendung()
  const teile = aufbau(anwendung)
  bestand(anwendung, teile)
  anwendung.wirtschaftsperiodeAnlegen(2027)

  const abrechnung = anwendung.jahresabrechnung()

  assert.equal(abrechnung.jahr, 2027)
  assert.deepEqual(abrechnung.jahre, [2027, 2026])
  assert.equal(abrechnung.kostenCent, 0)
})

test('ohne angelegte Periode bleibt die Abrechnung leer', () => {
  const anwendung = frischeAnwendung()

  const abrechnung = anwendung.jahresabrechnung()

  assert.equal(abrechnung.jahr, null)
  assert.deepEqual(abrechnung.jahre, [])
  assert.deepEqual(abrechnung.gesamtaufstellung, [])
  assert.deepEqual(abrechnung.einzelabrechnungen, [])
  assert.equal(abrechnung.vermoegen, null)
})

test('ein unbekanntes Jahr wird abgewiesen', () => {
  const anwendung = frischeAnwendung()
  aufbau(anwendung)

  assert.throws(
    () => anwendung.jahresabrechnung(2019),
    (fehler: unknown) => fehler instanceof Eingabefehler,
  )
})

test('eine Erstattung mindert den Zahlungssaldo und teilt sich wie jeder Vorschuss', () => {
  const anwendung = frischeAnwendung()
  const teile = aufbau(anwendung)
  bestand(anwendung, teile)
  const [erste, , dritte] = teile.einheiten

  const ohneErstattung = anwendung.jahresabrechnung(2026)

  // Vera bekommt im März das Guthaben des Vorjahres zurück. Es teilt sich nach
  // ADR-0006 auf ihre beiden Einheiten wie jeder Vorschuss — nach den Kosten,
  // die auf sie entfielen —, nur mit umgekehrtem Vorzeichen.
  anwendung.vorschussErfassen({
    zuordnungsjahr: 2026,
    datum: '2026-03-15',
    betragCent: -32500,
    eigentuemerId: teile.vera,
    bankkontoId: teile.giro,
  })

  const abrechnung = anwendung.jahresabrechnung(2026)
  assert.equal(abrechnung.vorschuesseCent, ohneErstattung.vorschuesseCent - 32500)
  assert.equal(abrechnung.nichtZugeordneteVorschuesseCent, 0)

  // Veras Kosten stehen 325 zu 750 Euro. Verteilt wird nicht die Erstattung für
  // sich, sondern was von ihr nach Abzug übrig ist — 675 statt 1000 Euro — und
  // zwar in demselben Verhältnis, ohne eigene Fallunterscheidung.
  assert.equal(fuer(ohneErstattung.einzelabrechnungen, erste).vorschuesseCent, 30233)
  assert.equal(fuer(ohneErstattung.einzelabrechnungen, dritte).vorschuesseCent, 69767)
  assert.equal(fuer(abrechnung.einzelabrechnungen, erste).vorschuesseCent, 20407)
  assert.equal(fuer(abrechnung.einzelabrechnungen, dritte).vorschuesseCent, 47093)

  // Und die Spitze fällt um genau das, was der Einheit weniger angerechnet wird.
  assert.equal(
    fuer(abrechnung.einzelabrechnungen, erste).zahlungssaldoCent,
    fuer(ohneErstattung.einzelabrechnungen, erste).zahlungssaldoCent - 9826,
  )
})
