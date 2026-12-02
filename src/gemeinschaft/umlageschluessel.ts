import type { DatabaseSync } from 'node:sqlite'

import {
  istSichereDezimalsumme,
  leseDezimalmenge,
  maximaleDezimalstellen,
} from '../eingaben/dezimal.ts'
import {
  Eingabefehler,
  pruefeForm,
  schluesseltypen,
  type Einheitsgewicht,
  type Personenzahl,
  type FesterEurobetrag,
  type Schluesseltyp,
  type UmlageschluesselEingabe,
  type Verbrauchsverteilung,
} from './begriffe.ts'
import { pruefeOffen } from './fassungen.ts'
import { fuehrtErhaltungsruecklage } from './bankkonten.ts'
import { pruefeAngelegt, schreibeInEinemZug } from './wirtschaftsperioden.ts'

/**
 * Wonach die Kosten einer Periode auf die Einheiten verteilt werden: der
 * Schlüssel je Kostenart und die Gewichte, die er braucht.
 *
 * Die Personenzahlen stehen deshalb hier und nicht bei der Wirtschaftsperiode:
 * sie sind kein Merkmal des Jahres, sondern das Gewicht eines Schlüssels — des
 * einen, der sich nicht aus den Stammdaten der Einheit rechnen lässt. Sie
 * werden mit dem Abschluss aus demselben Grund unveränderlich wie der Schlüssel
 * selbst.
 */

/**
 * Legt fest, wonach die Kosten einer Kostenart in einer Periode verteilt
 * werden. Die Auswahl gilt nur für diese Periode; eine abgeschlossene Fassung
 * wird nicht rückwirkend verändert (ADR-0005).
 */
export function festlegen(
  datenbank: DatabaseSync,
  jahr: number,
  kostenartId: number,
  eingabe: UmlageschluesselEingabe,
): void {
  pruefeAngelegt(datenbank, jahr)
  pruefeOffen(datenbank, jahr, 'Umlageschlüssel')
  pruefeForm('Umlageschlüssel', [['kostenartId', kostenartId, 'ganzzahlAbNull']])

  const kostenart = datenbank.prepare('SELECT id FROM kostenart WHERE id = ?').get(kostenartId)
  if (kostenart === undefined) throw new Eingabefehler(`Unbekannte Kostenart: ${kostenartId}`)

  const werte = pruefeSchluesselEingabe(eingabe)
  speichereSchluessel(datenbank, jahr, { art: 'kostenart', kostenartId }, werte)
}

/**
 * Legt für die Zuführung denselben Schlüssel und dieselben Gewichte wie für
 * eine Kostenart fest. Der eigene Speicherplatz folgt daraus, dass der Posten
 * keine Kostenart hat.
 */
export function erhaltungsruecklageSchluesselFestlegen(
  datenbank: DatabaseSync,
  jahr: number,
  eingabe: UmlageschluesselEingabe,
): void {
  pruefeAngelegt(datenbank, jahr)
  pruefeOffen(datenbank, jahr, 'Schlüssel der Erhaltungsrücklage')

  if (!fuehrtErhaltungsruecklage(datenbank)) {
    throw new Eingabefehler(
      'Schlüssel der Erhaltungsrücklage: zuerst ein Rücklagenkonto anlegen.',
    )
  }

  const werte = pruefeSchluesselEingabe(eingabe)
  speichereSchluessel(datenbank, jahr, { art: 'erhaltungsruecklage' }, werte)
}

type GepruefterSchluessel = {
  readonly typ: Schluesseltyp
  readonly festeAnteile?: UmlageschluesselEingabe['festeAnteile']
  readonly festeEurobetraege?: UmlageschluesselEingabe['festeEurobetraege']
  readonly verbrauch?: Verbrauchsverteilung
  readonly skalierteMengen?: readonly (number | null)[]
}

function pruefeSchluesselEingabe(eingabe: UmlageschluesselEingabe): GepruefterSchluessel {
  if (typeof eingabe !== 'object' || eingabe === null) {
    throw new Eingabefehler('Umlageschlüssel: erwartet wird eine bewusste Schlüsselauswahl.')
  }

  if (!schluesseltypen.includes(eingabe?.typ)) {
    throw new Eingabefehler(
      `Umlageschlüssel: unbekannter Schlüssel „${String(eingabe?.typ)}“. Möglich sind ${schluesseltypen.join(', ')}.`,
    )
  }

  const festeAnteile = eingabe.festeAnteile
  if (festeAnteile !== undefined) {
    if (!Array.isArray(festeAnteile)) {
      throw new Eingabefehler('Umlageschlüssel: feste Anteile sind eine Liste je Einheit.')
    }
    for (const anteil of festeAnteile) {
      pruefeForm('Fester Anteil', [
        ['einheitId', anteil?.einheitId, 'ganzzahlAbNull'],
        ['gewicht', anteil?.gewicht, 'ganzzahlAbNull'],
      ])
    }
    pruefeKeineDoppeltenEinheiten(festeAnteile, 'Fester Anteil')
  }

  const festeEurobetraege = eingabe.festeEurobetraege
  if (festeEurobetraege !== undefined) {
    if (!Array.isArray(festeEurobetraege)) {
      throw new Eingabefehler('Feste Eurobeträge: erwartet wird eine Liste je Einheit.')
    }
    for (const eintrag of festeEurobetraege) {
      pruefeForm('Fester Eurobetrag', [['einheitId', eintrag?.einheitId, 'ganzzahlAbNull']])
      if (eintrag?.betragCent !== null) {
        pruefeForm('Fester Eurobetrag', [['betragCent', eintrag?.betragCent, 'ganzzahl']])
      }
    }
    pruefeKeineDoppeltenEinheiten(festeEurobetraege, 'Fester Eurobetrag')
  }

  const verbrauch = eingabe.verbrauch
  const skalierteMengen =
    verbrauch === undefined ? undefined : pruefeVerbrauchsverteilung(verbrauch)

  return {
    typ: eingabe.typ,
    ...(festeAnteile === undefined ? {} : { festeAnteile }),
    ...(festeEurobetraege === undefined ? {} : { festeEurobetraege }),
    ...(verbrauch === undefined ? {} : { verbrauch }),
    ...(skalierteMengen === undefined ? {} : { skalierteMengen }),
  }
}

type Schluesselziel =
  | { readonly art: 'kostenart'; readonly kostenartId: number }
  | { readonly art: 'erhaltungsruecklage' }

type SchluesselSpeicherplatz = {
  readonly tabellen: {
    readonly schluessel: string
    readonly anteile: string
    readonly eurobetraege: string
    readonly verbrauch: string
    readonly mengen: string
  }
  readonly zielspalten: string
  readonly platzhalter: string
  readonly schluesselwerte: readonly number[]
  readonly bedingung: string
}

/** Die Tabellen und Schlüsselspalten des jeweiligen fachlichen Postens. */
function speicherplatzFuerSchluessel(jahr: number, ziel: Schluesselziel): SchluesselSpeicherplatz {
  if (ziel.art === 'kostenart') {
    return {
      tabellen: {
        schluessel: 'umlageschluessel',
        anteile: 'fester_anteil',
        eurobetraege: 'fester_eurobetrag',
        verbrauch: 'verbrauchsverteilung',
        mengen: 'verbrauchsmenge',
      },
      zielspalten: 'jahr, kostenart_id',
      platzhalter: '?, ?',
      schluesselwerte: [jahr, ziel.kostenartId],
      bedingung: 'jahr = ? AND kostenart_id = ?',
    }
  }

  return {
    tabellen: {
      schluessel: 'erhaltungsruecklage_umlageschluessel',
      anteile: 'erhaltungsruecklage_fester_anteil',
      eurobetraege: 'erhaltungsruecklage_fester_eurobetrag',
      verbrauch: 'erhaltungsruecklage_verbrauchsverteilung',
      mengen: 'erhaltungsruecklage_verbrauchsmenge',
    },
    zielspalten: 'jahr',
    platzhalter: '?',
    schluesselwerte: [jahr],
    bedingung: 'jahr = ?',
  }
}

/** Speichert dieselben Schlüsselwerte für Kostenarten und den Rücklagenposten. */
function speichereSchluessel(
  datenbank: DatabaseSync,
  jahr: number,
  ziel: Schluesselziel,
  werte: GepruefterSchluessel,
): void {
  const speicherplatz = speicherplatzFuerSchluessel(jahr, ziel)
  const { tabellen, zielspalten, platzhalter, schluesselwerte, bedingung } = speicherplatz

  schreibeInEinemZug(
    datenbank,
    'Ein Betrag, Anteil oder Verbrauch verweist auf eine unbekannte Einheit.',
    () => {
      datenbank
        .prepare(
          'INSERT INTO ' + tabellen.schluessel + ' (' + zielspalten + ', typ) VALUES (' +
            platzhalter + ', ?) ON CONFLICT (' + zielspalten +
            ') DO UPDATE SET typ = excluded.typ',
        )
        .run(...schluesselwerte, werte.typ)

      // Ein Wechsel des Schlüssels behält die Werte der anderen Schlüsselarten.
      if (werte.festeAnteile !== undefined) {
        datenbank
          .prepare('DELETE FROM ' + tabellen.anteile + ' WHERE ' + bedingung)
          .run(...schluesselwerte)
        for (const anteil of werte.festeAnteile) {
          datenbank
            .prepare(
              'INSERT INTO ' + tabellen.anteile + ' (' + zielspalten +
                ', einheit_id, gewicht) VALUES (' + platzhalter + ', ?, ?)',
            )
            .run(...schluesselwerte, anteil.einheitId, anteil.gewicht)
        }
      }

      if (werte.festeEurobetraege !== undefined) {
        datenbank
          .prepare('DELETE FROM ' + tabellen.eurobetraege + ' WHERE ' + bedingung)
          .run(...schluesselwerte)
        for (const eintrag of werte.festeEurobetraege) {
          datenbank
            .prepare(
              'INSERT INTO ' + tabellen.eurobetraege + ' (' + zielspalten +
                ', einheit_id, betrag_cent) VALUES (' + platzhalter + ', ?, ?)',
            )
            .run(...schluesselwerte, eintrag.einheitId, eintrag.betragCent)
        }
      }

      if (werte.verbrauch === undefined || werte.skalierteMengen === undefined) return

      datenbank
        .prepare(
          'INSERT INTO ' + tabellen.verbrauch + ' (' + zielspalten +
            ', masseinheit, dezimalstellen) VALUES (' + platzhalter +
            ', ?, ?) ON CONFLICT (' + zielspalten +
            ') DO UPDATE SET masseinheit = excluded.masseinheit, ' +
            'dezimalstellen = excluded.dezimalstellen',
        )
        .run(...schluesselwerte, werte.verbrauch.masseinheit.trim(), werte.verbrauch.dezimalstellen)

      datenbank
        .prepare('DELETE FROM ' + tabellen.mengen + ' WHERE ' + bedingung)
        .run(...schluesselwerte)
      for (const [stelle, eintrag] of werte.verbrauch.mengen.entries()) {
        datenbank
          .prepare(
            'INSERT INTO ' + tabellen.mengen + ' (' + zielspalten +
              ', einheit_id, menge) VALUES (' + platzhalter + ', ?, ?)',
          )
          .run(...schluesselwerte, eintrag.einheitId, werte.skalierteMengen[stelle] ?? null)
      }
    },
  )
}

/**
 * Schreibt den alten, periodenbezogenen Personenzahlbestand weiter. Die
 * datierte Eingabe der Oberfläche liegt in `personenzahlen.ts`; dieser Pfad
 * bleibt für bestehende Schnittstellen und unveränderte Jahreswerte erhalten.
 */
export function personenzahlenFestlegen(
  datenbank: DatabaseSync,
  jahr: number,
  personenzahlen: readonly Personenzahl[],
): void {
  pruefeAngelegt(datenbank, jahr)
  pruefeOffen(datenbank, jahr, 'Personenzahlen')

  if (!Array.isArray(personenzahlen)) {
    throw new Eingabefehler('Personenzahlen: erwartet wird eine Liste je Einheit.')
  }
  for (const eintrag of personenzahlen) {
    pruefeForm('Personenzahl', [
      ['einheitId', eintrag?.einheitId, 'ganzzahlAbNull'],
      ['anzahl', eintrag?.anzahl, 'ganzzahlAbNull'],
    ])
  }

  // Die Periode ist hier bereits geprüft; ein Verweis ins Leere kann deshalb
  // nur noch die Einheit meinen.
  schreibeInEinemZug(datenbank, 'Eine Personenzahl nennt eine Einheit, die es nicht gibt.', () => {
    datenbank.prepare('DELETE FROM personenzahl WHERE jahr = ?').run(jahr)
    for (const eintrag of personenzahlen) {
      datenbank
        .prepare('INSERT INTO personenzahl (jahr, einheit_id, anzahl) VALUES (?, ?, ?)')
        .run(jahr, eintrag.einheitId, eintrag.anzahl)
    }
  })
}

export function personenzahlen(datenbank: DatabaseSync, jahr: number): readonly Personenzahl[] {
  return datenbank
    .prepare('SELECT einheit_id, anzahl FROM personenzahl WHERE jahr = ? ORDER BY einheit_id')
    .all(jahr)
    .map((zeile) => ({ einheitId: Number(zeile['einheit_id']), anzahl: Number(zeile['anzahl']) }))
}

/**
 * Die ausdrücklich festgelegten Schlüssel der Periode. Eine fehlende Zeile
 * heißt bei neuen Verteilungen „noch nicht ausgewählt“; migrierte
 * Bestandsperioden haben ihre frühere MEA-Auswahl als eigene Zeile erhalten.
 */
type GespeicherteErhaltungsruecklageVerteilung = {
  readonly schluessel: Schluesseltyp | null
  readonly festeAnteile: ReadonlyMap<number, number>
  readonly festeEurobetraege: ReadonlyMap<number, number | null>
  readonly verbrauch: GespeicherteVerbrauchsverteilung | undefined
}

/** Der Schlüssel und die dazugehörigen Werte des Rücklagenpostens. */
export function gespeicherteErhaltungsruecklageVerteilung(
  datenbank: DatabaseSync,
  jahr: number,
): GespeicherteErhaltungsruecklageVerteilung {
  const schluessel = datenbank
    .prepare('SELECT typ FROM erhaltungsruecklage_umlageschluessel WHERE jahr = ?')
    .get(jahr)
  const festeAnteile = new Map<number, number>()
  for (const zeile of datenbank
    .prepare('SELECT einheit_id, gewicht FROM erhaltungsruecklage_fester_anteil WHERE jahr = ?')
    .all(jahr)) {
    festeAnteile.set(Number(zeile['einheit_id']), Number(zeile['gewicht']))
  }

  const festeEurobetraege = new Map<number, number | null>()
  for (const zeile of datenbank
    .prepare(
      'SELECT einheit_id, betrag_cent FROM erhaltungsruecklage_fester_eurobetrag WHERE jahr = ?',
    )
    .all(jahr)) {
    const betrag = zeile['betrag_cent']
    festeEurobetraege.set(
      Number(zeile['einheit_id']),
      betrag === null ? null : Number(betrag),
    )
  }

  const verbrauchZeile = datenbank
    .prepare(
      'SELECT masseinheit, dezimalstellen FROM erhaltungsruecklage_verbrauchsverteilung WHERE jahr = ?',
    )
    .get(jahr)
  let verbrauch: GespeicherteVerbrauchsverteilung | undefined
  if (verbrauchZeile !== undefined) {
    const mengen = new Map<number, number | null>()
    for (const zeile of datenbank
      .prepare('SELECT einheit_id, menge FROM erhaltungsruecklage_verbrauchsmenge WHERE jahr = ?')
      .all(jahr)) {
      const menge = zeile['menge']
      mengen.set(Number(zeile['einheit_id']), menge === null ? null : Number(menge))
    }
    verbrauch = {
      masseinheit: String(verbrauchZeile['masseinheit']),
      dezimalstellen: Number(verbrauchZeile['dezimalstellen']),
      mengen,
    }
  }

  return {
    schluessel: schluessel === undefined ? null : (schluessel['typ'] as Schluesseltyp),
    festeAnteile,
    festeEurobetraege,
    verbrauch,
  }
}

export function gespeicherteSchluessel(
  datenbank: DatabaseSync,
  jahr: number,
): ReadonlyMap<number, Schluesseltyp> {
  return new Map(
    datenbank
      .prepare('SELECT kostenart_id, typ FROM umlageschluessel WHERE jahr = ?')
      .all(jahr)
      .map((zeile) => [Number(zeile['kostenart_id']), zeile['typ'] as Schluesseltyp]),
  )
}

/** Die festen Anteile der Periode, je Kostenart das Gewicht je Einheit. */
export function gespeicherteAnteile(
  datenbank: DatabaseSync,
  jahr: number,
): ReadonlyMap<number, ReadonlyMap<number, number>> {
  const nachKostenart = new Map<number, Map<number, number>>()

  for (const zeile of datenbank
    .prepare('SELECT kostenart_id, einheit_id, gewicht FROM fester_anteil WHERE jahr = ?')
    .all(jahr)) {
    const kostenartId = Number(zeile['kostenart_id'])
    const gewichte = nachKostenart.get(kostenartId) ?? new Map<number, number>()
    gewichte.set(Number(zeile['einheit_id']), Number(zeile['gewicht']))
    nachKostenart.set(kostenartId, gewichte)
  }

  return nachKostenart
}

/** Die festen Eurobeträge einer Periode, je Kostenart und Einheit. */
export function gespeicherteEurobetraege(
  datenbank: DatabaseSync,
  jahr: number,
): ReadonlyMap<number, ReadonlyMap<number, number | null>> {
  const nachKostenart = new Map<number, Map<number, number | null>>()

  for (const zeile of datenbank
    .prepare(
      'SELECT kostenart_id, einheit_id, betrag_cent FROM fester_eurobetrag WHERE jahr = ?',
    )
    .all(jahr)) {
    const kostenartId = Number(zeile['kostenart_id'])
    const betraege = nachKostenart.get(kostenartId) ?? new Map<number, number | null>()
    const betrag = zeile['betrag_cent']
    betraege.set(Number(zeile['einheit_id']), betrag === null ? null : Number(betrag))
    nachKostenart.set(kostenartId, betraege)
  }

  return nachKostenart
}

/** Die Mengen der Periode als ganzzahlige Gewichte in ihrer gemeinsamen Genauigkeit. */
export type GespeicherteVerbrauchsverteilung = {
  readonly masseinheit: string
  readonly dezimalstellen: number
  /** Eine fehlende Tabellenzeile bedeutet eine nicht erfasste Menge. */
  readonly mengen: ReadonlyMap<number, number | null>
}

export function gespeicherteVerbrauchsverteilungen(
  datenbank: DatabaseSync,
  jahr: number,
): ReadonlyMap<number, GespeicherteVerbrauchsverteilung> {
  const nachKostenart = new Map<number, {
    masseinheit: string
    dezimalstellen: number
    mengen: Map<number, number | null>
  }>()

  for (const zeile of datenbank
    .prepare(
      'SELECT kostenart_id, masseinheit, dezimalstellen FROM verbrauchsverteilung WHERE jahr = ?',
    )
    .all(jahr)) {
    nachKostenart.set(Number(zeile['kostenart_id']), {
      masseinheit: String(zeile['masseinheit']),
      dezimalstellen: Number(zeile['dezimalstellen']),
      mengen: new Map(),
    })
  }

  for (const zeile of datenbank
    .prepare('SELECT kostenart_id, einheit_id, menge FROM verbrauchsmenge WHERE jahr = ?')
    .all(jahr)) {
    const verteilung = nachKostenart.get(Number(zeile['kostenart_id']))
    if (verteilung === undefined) continue
    const menge = zeile['menge']
    verteilung.mengen.set(
      Number(zeile['einheit_id']),
      menge === null ? null : Number(menge),
    )
  }

  return nachKostenart
}

/** Formatiert eine skalierte Ganzzahl exakt mit der gemeinsamen Genauigkeit. */
export function alsVerbrauchsmenge(menge: number, dezimalstellen: number): string {
  const zahl = BigInt(menge)
  if (dezimalstellen === 0) return String(zahl)
  const skala = 10n ** BigInt(dezimalstellen)
  const ganz = zahl / skala
  const nachkomma = String(zahl % skala).padStart(dezimalstellen, '0')
  return `${ganz},${nachkomma}`
}

function pruefeKeineDoppeltenEinheiten(
  eintraege: readonly (Einheitsgewicht | FesterEurobetrag)[],
  was: string,
): void {
  const einheiten = new Set<number>()
  for (const eintrag of eintraege) {
    if (einheiten.has(eintrag.einheitId)) {
      throw new Eingabefehler(`${was}: eine Einheit darf nur einmal vorkommen.`)
    }
    einheiten.add(eintrag.einheitId)
  }
}

/** Prüft alle Verbräuche und liefert dieselben Mengen als exakt skalierte Integer. */
function pruefeVerbrauchsverteilung(eingabe: Verbrauchsverteilung): readonly (number | null)[] {
  if (typeof eingabe !== 'object' || eingabe === null) {
    throw new Eingabefehler('Verbrauch: erwartet wird eine Einheit, Genauigkeit und Menge je Einheit.')
  }
  pruefeForm('Verbrauch', [
    ['masseinheit', eingabe.masseinheit, 'name'],
    ['dezimalstellen', eingabe.dezimalstellen, 'ganzzahlAbNull'],
  ])
  if (eingabe.masseinheit.trim().length > 40) {
    throw new Eingabefehler('Verbrauch: die Maßeinheit darf höchstens 40 Zeichen lang sein.')
  }
  if (eingabe.dezimalstellen > maximaleDezimalstellen) {
    throw new Eingabefehler(
      `Verbrauch: höchstens ${maximaleDezimalstellen} Nachkommastellen sind zulässig.`,
    )
  }
  if (!Array.isArray(eingabe.mengen)) {
    throw new Eingabefehler('Verbrauch: erwartet wird eine Liste der Mengen je Einheit.')
  }

  const einheiten = new Set<number>()
  const mengen = eingabe.mengen.map((eintrag) => {
    if (typeof eintrag !== 'object' || eintrag === null) {
      throw new Eingabefehler('Verbrauch: jeder Eintrag braucht eine Einheit und eine Menge.')
    }
    pruefeForm('Verbrauch', [['einheitId', eintrag?.einheitId, 'ganzzahlAbNull']])
    const mitMasseinheit = eintrag as Verbrauchsverteilung['mengen'][number] & {
      readonly masseinheit?: unknown
    }
    if (
      mitMasseinheit.masseinheit !== undefined &&
      mitMasseinheit.masseinheit !== eingabe.masseinheit
    ) {
      throw new Eingabefehler('Verbrauch: alle Einheiten einer Verteilung müssen dieselbe Maßeinheit haben.')
    }
    if (einheiten.has(eintrag.einheitId)) {
      throw new Eingabefehler('Verbrauch: eine Einheit darf nur einmal vorkommen.')
    }
    einheiten.add(eintrag.einheitId)

    if (eintrag.menge === null) return null
    if (typeof eintrag.menge !== 'string') {
      throw new Eingabefehler('Verbrauch: Mengen müssen als lesbare, nicht negative Dezimalzahlen eingegeben werden.')
    }
    const gelesen = leseDezimalmenge(eintrag.menge, eingabe.dezimalstellen)
    if (gelesen.fehler === 'zu-genau') {
      throw new Eingabefehler(
        `Verbrauch: jede Menge muss nicht negativ sein und höchstens ${eingabe.dezimalstellen} Nachkommastellen haben.`,
      )
    }
    if (gelesen.fehler === 'zu-gross') {
      throw new Eingabefehler('Verbrauch: die Menge ist zu groß, um sie zuverlässig zu verteilen.')
    }
    if (gelesen.fehler !== null) {
      throw new Eingabefehler(
        'Verbrauch: Mengen müssen als lesbare, nicht negative Dezimalzahlen eingegeben werden.',
      )
    }
    return gelesen.menge
  })

  if (!istSichereDezimalsumme(mengen)) {
    throw new Eingabefehler('Verbrauch: die Summe der Mengen ist zu groß, um sie zuverlässig zu verteilen.')
  }
  return mengen
}
