import type { DatabaseSync } from 'node:sqlite'

import {
  Eingabefehler,
  maximalePersonenzahl,
  personenzahlZuGrossMeldung,
  pruefeForm,
} from './begriffe.ts'
import { pruefeOffen, pruefeOffenAb } from './fassungen.ts'
import type { Einheit } from './einheiten-begriffe.ts'
import type {
  PersonenzahlAenderung,
  PersonenzahlGewicht,
  PersonenzahlZeitraum,
} from './verteilung-begriffe.ts'
import { grenzen, istKalenderjahr, pruefeAngelegt, schreibeInEinemZug } from './wirtschaftsperioden.ts'

/**
 * Erfasst eine Zahl ab einem einschließlich geltenden Tag.
 *
 * Derselbe Tag ist derselbe Sachverhalt: eine erneute Angabe berichtigt den
 * vorhandenen Wert und erzeugt keinen zweiten, gleichzeitigen Zeitraum. Weil
 * der Wert in jedes spätere Jahr hineinwirkt, darf keine betroffene
 * abgeschlossene Periode dadurch nachträglich anders aussehen.
 */
export function aenderungFestlegen(datenbank: DatabaseSync, eingabe: PersonenzahlAenderung): void {
  pruefeForm('Personenzahl', [
    ['einheitId', eingabe?.einheitId, 'ganzzahlAbNull'],
    ['gueltigAb', eingabe?.gueltigAb, 'datum'],
    ['anzahl', eingabe?.anzahl, 'ganzzahlAbNull'],
  ])

  if (!istKalenderjahr(Number(eingabe.gueltigAb.slice(0, 4)))) {
    throw new Eingabefehler(`Personenzahl: ${eingabe.gueltigAb} ist kein gültiger Gültigkeitsbeginn.`)
  }
  if (
    !Number.isSafeInteger(eingabe.anzahl) ||
    eingabe.anzahl > maximalePersonenzahl
  ) {
    throw new Eingabefehler(`Personenzahl: ${personenzahlZuGrossMeldung}`)
  }

  pruefeOffenAb(datenbank, eingabe.gueltigAb, 'Personenzahl')
  schreibeInEinemZug(datenbank, 'Personenzahl: die genannte Einheit gibt es nicht.', () => {
    datenbank
      .prepare(
        `INSERT INTO personenzahl_aenderung (einheit_id, gueltig_ab, anzahl)
         VALUES (?, ?, ?)
         ON CONFLICT (einheit_id, gueltig_ab) DO UPDATE SET anzahl = excluded.anzahl`,
      )
      .run(eingabe.einheitId, eingabe.gueltigAb, eingabe.anzahl)
  })
}

/** Entfernt einen datierten Wert oder einen alten Jahreswert einzeln. */
export function loeschen(
  datenbank: DatabaseSync,
  jahr: number,
  einheitId: number,
  gueltigAb?: string,
): void {
  pruefeAngelegt(datenbank, jahr)
  pruefeForm('Personenzahl', [['einheitId', einheitId, 'ganzzahlAbNull']])
  pruefeOffen(datenbank, jahr, 'Personenzahl')

  if (gueltigAb !== undefined) {
    pruefeForm('Personenzahl', [['gueltigAb', gueltigAb, 'datum']])
    if (!istKalenderjahr(Number(gueltigAb.slice(0, 4)))) {
      throw new Eingabefehler(`Personenzahl: ${gueltigAb} ist kein gültiger Gültigkeitsbeginn.`)
    }
    pruefeOffenAb(datenbank, gueltigAb, 'Personenzahl')
  }

  let geloescht = 0
  schreibeInEinemZug(datenbank, 'Personenzahl: die genannte Einheit gibt es nicht.', () => {
    geloescht = gueltigAb === undefined
      ? Number(datenbank.prepare('DELETE FROM personenzahl WHERE jahr = ? AND einheit_id = ?').run(jahr, einheitId).changes)
      : Number(datenbank.prepare('DELETE FROM personenzahl_aenderung WHERE einheit_id = ? AND gueltig_ab = ?').run(einheitId, gueltigAb).changes)
    if (geloescht === 0) throw new Eingabefehler('Personenzahl: Der Eintrag wurde nicht gefunden.')
  })
}

/**
 * Der Maßstab je Einheit: gültige Tage mal Personenzahl, begrenzt auf die
 * einschließlich geltenden Tage des Kalenderjahrs.
 *
 * Alte Periodenwerte bleiben in ihrer Jahrestabelle. Für genau ihr Jahr gelten
 * sie weiter als Jahresangabe; ein neuer datierter Eintrag gilt dagegen über
 * Jahresgrenzen hinaus. Wo weder ein früherer Stichtag noch ein alter
 * Jahreswert den Jahresanfang abdeckt, bleibt der Abschnitt ausdrücklich
 * unbekannt.
 */
export function fuerPeriode(
  datenbank: DatabaseSync,
  jahr: number,
  einheiten: readonly Einheit[],
): readonly PersonenzahlGewicht[] {
  const [periodenbeginn, periodenende] = grenzen(jahr)
  const aenderungen = datenbank
    .prepare(
      `SELECT einheit_id, gueltig_ab, anzahl
       FROM personenzahl_aenderung
       WHERE gueltig_ab <= ?
       ORDER BY einheit_id, gueltig_ab`,
    )
    .all(periodenende)
  const jahreswerte = new Map(
    datenbank
      .prepare('SELECT einheit_id, anzahl FROM personenzahl WHERE jahr = ?')
      .all(jahr)
      .map((zeile) => [Number(zeile['einheit_id']), Number(zeile['anzahl'])]),
  )
  const nachEinheit = new Map<number, Array<{ gueltigAb: string; anzahl: number }>>()

  for (const zeile of aenderungen) {
    const einheitId = Number(zeile['einheit_id'])
    const bisher = nachEinheit.get(einheitId) ?? []
    bisher.push({ gueltigAb: String(zeile['gueltig_ab']), anzahl: Number(zeile['anzahl']) })
    nachEinheit.set(einheitId, bisher)
  }

  return einheiten.map((einheit) => {
    const ereignisse = nachEinheit.get(einheit.id) ?? []
    const fruehere = ereignisse.filter((eintrag) => eintrag.gueltigAb < periodenbeginn)
    const spaetere = ereignisse.filter((eintrag) => eintrag.gueltigAb >= periodenbeginn)
    const letzterStand = fruehere.at(-1)
    const jahreswert = jahreswerte.get(einheit.id)
    let gilt: GeltenderWert | null =
      letzterStand === undefined
        ? jahreswert === undefined
          ? null
          : { anzahl: jahreswert, gueltigAb: null, herkunft: 'jahreswert' }
        : {
            anzahl: letzterStand.anzahl,
            gueltigAb: letzterStand.gueltigAb,
            herkunft: 'zeitpunkt',
          }
    let cursor = periodenbeginn
    const zeitraeume: PersonenzahlZeitraum[] = []

    for (const ereignis of spaetere) {
      if (ereignis.gueltigAb > periodenende) break
      if (ereignis.gueltigAb > cursor) {
        zeitraeume.push(abschnitt(cursor, tagDavor(ereignis.gueltigAb), gilt))
      }
      gilt = { anzahl: ereignis.anzahl, gueltigAb: ereignis.gueltigAb, herkunft: 'zeitpunkt' }
      cursor = ereignis.gueltigAb
    }
    zeitraeume.push(abschnitt(cursor, periodenende, gilt))

    const fehlendeTage = zeitraeume.reduce(
      (summe, zeitraum) => summe + (zeitraum.anzahl === null ? zeitraum.tage : 0),
      0,
    )
    const personentage = zeitraeume.reduce(
      (summe, zeitraum) => summe + (zeitraum.personentage ?? 0),
      0,
    )
    if (!Number.isSafeInteger(personentage)) {
      throw new Eingabefehler(
        `Personenzahl: Personentage für ${einheit.bezeichnung} lassen sich nicht zuverlässig berechnen.`,
      )
    }

    return {
      einheitId: einheit.id,
      personentage: fehlendeTage === 0 ? personentage : null,
      fehlendeTage,
      zeitraeume,
    }
  })
}

type GeltenderWert = {
  readonly anzahl: number
  readonly gueltigAb: string | null
  readonly herkunft: 'zeitpunkt' | 'jahreswert'
}

function abschnitt(
  von: string,
  bis: string,
  gilt: GeltenderWert | null,
): PersonenzahlZeitraum {
  const tage = tageEinschliesslich(von, bis)
  const anzahl = gilt?.anzahl ?? null
  const personentage = anzahl === null ? null : anzahl * tage

  if (personentage !== null && !Number.isSafeInteger(personentage)) {
    throw new Eingabefehler('Personenzahl: Personentage sind zu groß, um sie zuverlässig zu berechnen.')
  }

  return {
    von,
    bis,
    tage,
    anzahl,
    personentage,
    gueltigAb: gilt?.gueltigAb ?? null,
    herkunft: gilt?.herkunft ?? 'fehlend',
  }
}

function tageEinschliesslich(von: string, bis: string): number {
  const start = Date.parse(`${von}T00:00:00Z`)
  const ende = Date.parse(`${bis}T00:00:00Z`)
  return (ende - start) / 86_400_000 + 1
}

function tagDavor(tag: string): string {
  const datum = new Date(`${tag}T00:00:00Z`)
  datum.setUTCDate(datum.getUTCDate() - 1)
  return datum.toISOString().slice(0, 10)
}
