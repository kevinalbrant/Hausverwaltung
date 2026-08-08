import type { DatabaseSync } from 'node:sqlite'

import {
  Eingabefehler,
  pruefeForm,
  schluesseltypen,
  type Schluesseltyp,
  type UmlageschluesselEingabe,
} from './begriffe.ts'
import { pruefeAngelegt, schreibeInEinemZug } from './wirtschaftsperioden.ts'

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
  pruefeForm('Umlageschlüssel', [['kostenartId', kostenartId, 'ganzzahlAbNull']])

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
  }

  // Periode und Kostenart sind hier bereits geprüft; ein Verweis ins Leere kann
  // deshalb nur noch die Einheit eines festen Anteils meinen.
  schreibeInEinemZug(datenbank, 'Ein fester Anteil verweist auf eine Einheit, die es nicht gibt.', () => {
    datenbank
      .prepare(
        `INSERT INTO umlageschluessel (jahr, kostenart_id, typ) VALUES (?, ?, ?)
         ON CONFLICT (jahr, kostenart_id) DO UPDATE SET typ = excluded.typ`,
      )
      .run(jahr, kostenartId, eingabe.typ)

    // Was mitkommt, ersetzt die bisherigen Anteile vollständig; was nicht
    // mitkommt, lässt sie stehen. Ein Wechsel des Typs und wieder zurück soll
    // eine mühsam eingetragene Liste nicht verwerfen.
    if (festeAnteile === undefined) return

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
  })
}

/**
 * Die festgelegten Schlüssel der Periode. Wer hier fehlt, hat keinen — dann
 * gilt die Vorbelegung, und zwar heute wie in fünf Jahren.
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
