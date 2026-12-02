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
 * werden.
 *
 * Die Festlegung gilt für diese Periode und keine andere — das ist der Grund,
 * aus dem der Schlüssel überhaupt ein eigener Datensatz ist und kein Feld an
 * der Kostenart.
 */
export function festlegen(
  datenbank: DatabaseSync,
  jahr: number,
  kostenartId: number,
  eingabe: UmlageschluesselEingabe,
): void {
  pruefeAngelegt(datenbank, jahr)
  // Eine Schlüsseländerung wirkt nie rückwirkend auf eine abgeschlossene
  // Periode (ADR-0005) — die Fassung hielte sonst einen Stand fest, den ihre
  // Periode nicht mehr hätte.
  pruefeOffen(datenbank, jahr, 'Umlageschlüssel')
  pruefeForm('Umlageschlüssel', [['kostenartId', kostenartId, 'ganzzahlAbNull']])

  if (typeof eingabe !== 'object' || eingabe === null) {
    throw new Eingabefehler('Umlageschlüssel: erwartet wird eine bewusste Schlüsselauswahl.')
  }

  if (!schluesseltypen.includes(eingabe?.typ)) {
    throw new Eingabefehler(
      `Umlageschlüssel: unbekannter Schlüssel „${String(eingabe?.typ)}". Möglich sind ${schluesseltypen.join(', ')}.`,
    )
  }

  const kostenart = datenbank.prepare('SELECT id FROM kostenart WHERE id = ?').get(kostenartId)
  if (kostenart === undefined) throw new Eingabefehler(`Unbekannte Kostenart: ${kostenartId}`)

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

  // Periode und Kostenart sind hier bereits geprüft; ein Verweis ins Leere kann
  // deshalb nur noch eine Einheit in einer der Eingabelisten meinen.
  schreibeInEinemZug(datenbank, 'Ein Betrag, Anteil oder Verbrauch verweist auf eine unbekannte Einheit.', () => {
    datenbank
      .prepare(
        `INSERT INTO umlageschluessel (jahr, kostenart_id, typ) VALUES (?, ?, ?)
         ON CONFLICT (jahr, kostenart_id) DO UPDATE SET typ = excluded.typ`,
      )
      .run(jahr, kostenartId, eingabe.typ)

    // Jede mitgegebene Liste ersetzt nur ihre eigene Werteart vollständig;
    // ein Wechsel des Schlüssels soll die zuvor eingetragenen Werte behalten.
    if (festeAnteile !== undefined) {
      datenbank
        .prepare('DELETE FROM fester_anteil WHERE jahr = ? AND kostenart_id = ?')
        .run(jahr, kostenartId)
      for (const anteil of festeAnteile) {
        datenbank
          .prepare(
            `INSERT INTO fester_anteil (jahr, kostenart_id, einheit_id, gewicht)
             VALUES (?, ?, ?, ?)`,
          )
          .run(jahr, kostenartId, anteil.einheitId, anteil.gewicht)
      }
    }

    if (festeEurobetraege !== undefined) {
      datenbank
        .prepare('DELETE FROM fester_eurobetrag WHERE jahr = ? AND kostenart_id = ?')
        .run(jahr, kostenartId)
      for (const eintrag of festeEurobetraege) {
        datenbank
          .prepare(
            `INSERT INTO fester_eurobetrag (jahr, kostenart_id, einheit_id, betrag_cent)
             VALUES (?, ?, ?, ?)`,
          )
          .run(jahr, kostenartId, eintrag.einheitId, eintrag.betragCent)
      }
    }

    if (verbrauch === undefined || skalierteMengen === undefined) return

    datenbank
      .prepare(
        `INSERT INTO verbrauchsverteilung (jahr, kostenart_id, masseinheit, dezimalstellen)
         VALUES (?, ?, ?, ?)
         ON CONFLICT (jahr, kostenart_id) DO UPDATE SET
           masseinheit = excluded.masseinheit,
           dezimalstellen = excluded.dezimalstellen`,
      )
      .run(jahr, kostenartId, verbrauch.masseinheit.trim(), verbrauch.dezimalstellen)

    datenbank
      .prepare('DELETE FROM verbrauchsmenge WHERE jahr = ? AND kostenart_id = ?')
      .run(jahr, kostenartId)
    for (const [stelle, eintrag] of verbrauch.mengen.entries()) {
      datenbank
        .prepare(
          `INSERT INTO verbrauchsmenge (jahr, kostenart_id, einheit_id, menge)
           VALUES (?, ?, ?, ?)`,
        )
        .run(jahr, kostenartId, eintrag.einheitId, skalierteMengen[stelle] ?? null)
    }
  })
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
