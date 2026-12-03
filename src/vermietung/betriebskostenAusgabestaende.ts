import type { DatabaseSync } from 'node:sqlite'

import { Eingabefehler, pruefeForm } from '../eingaben/pruefung.ts'
import type {
  Betriebskostenabrechnung,
  BetriebskostenAusgabestand,
} from './begriffe.ts'

/**
 * Friert die Gemeinschaftsgrundlage, die verwendeten Nutzungsmengen und
 * externen Beträge eines erzeugten Betriebskosten-PDFs ein, ohne Layout oder
 * Drucktag mitzuschreiben. Ein unveränderter Nachdruck verwendet denselben
 * Stand; geänderte Zahlen oder Angaben erzeugen eine neue Nummer.
 */
export function sichern(
  datenbank: DatabaseSync,
  abrechnung: Betriebskostenabrechnung,
): number {
  const json = JSON.stringify(abrechnung)
  const letzter = datenbank
    .prepare(
      `SELECT nummer, zahlen FROM betriebskosten_ausgabestand
       WHERE jahr = ? AND mietverhaeltnis_id = ?
       ORDER BY nummer DESC LIMIT 1`,
    )
    .get(abrechnung.jahr, abrechnung.mietverhaeltnis.id)

  if (letzter !== undefined && String(letzter['zahlen']) === json) {
    return Number(letzter['nummer'])
  }

  const nummer = letzter === undefined ? 1 : Number(letzter['nummer']) + 1
  datenbank
    .prepare(
      `INSERT INTO betriebskosten_ausgabestand (
         jahr, mietverhaeltnis_id, nummer, fassung, erstellt_am, zahlen
       ) VALUES (?, ?, ?, ?, ?, ?)`,
    )
    .run(
      abrechnung.jahr,
      abrechnung.mietverhaeltnis.id,
      nummer,
      abrechnung.fassung,
      new Date().toISOString(),
      json,
    )

  return nummer
}

/** Die früheren Ausgabestände einer Periode, neueste zuerst. */
export function liste(
  datenbank: DatabaseSync,
  jahr: number,
): readonly BetriebskostenAusgabestand[] {
  return datenbank
    .prepare(
      `SELECT mietverhaeltnis_id, nummer, fassung, erstellt_am, zahlen
       FROM betriebskosten_ausgabestand
       WHERE jahr = ?
       ORDER BY mietverhaeltnis_id, nummer DESC`,
    )
    .all(jahr)
    .map((zeile) => {
      const abrechnung = JSON.parse(String(zeile['zahlen'])) as Betriebskostenabrechnung
      return {
        jahr,
        mietverhaeltnisId: Number(zeile['mietverhaeltnis_id']),
        nummer: Number(zeile['nummer']),
        fassung: Number(zeile['fassung']),
        erstelltAm: String(zeile['erstellt_am']),
        mieterName: abrechnung.mietverhaeltnis.mieter.name,
        einheitBezeichnung: abrechnung.einheit.bezeichnung,
        zeitraumVon: abrechnung.mietverhaeltnis.nutzungszeitraum.von,
        zeitraumBis: abrechnung.mietverhaeltnis.nutzungszeitraum.bis,
      }
    })
}

/** Liest genau den gespeicherten Stand, der zuvor als Dokument ausgegeben wurde. */
export function lesen(
  datenbank: DatabaseSync,
  jahr: number,
  mietverhaeltnisId: number,
  nummer: number,
): Betriebskostenabrechnung {
  pruefeForm('Betriebskosten-Ausgabestand', [
    ['jahr', jahr, 'ganzzahlAbNull'],
    ['mietverhaeltnisId', mietverhaeltnisId, 'ganzzahlAbNull'],
    ['nummer', nummer, 'ganzzahlAbNull'],
  ])
  if (nummer < 1) {
    throw new Eingabefehler('Betriebskosten-Ausgabestand: die Nummer muss mindestens 1 sein.')
  }

  const zeile = datenbank
    .prepare(
      `SELECT zahlen FROM betriebskosten_ausgabestand
       WHERE jahr = ? AND mietverhaeltnis_id = ? AND nummer = ?`,
    )
    .get(jahr, mietverhaeltnisId, nummer)
  if (zeile === undefined) {
    throw new Eingabefehler(
      'Betriebskosten-Ausgabestand ' +
        nummer +
        ' für Mietverhältnis ' +
        mietverhaeltnisId +
        ' aus ' +
        jahr +
        ' ist unbekannt.',
    )
  }

  const gespeichert = JSON.parse(String(zeile['zahlen'])) as Omit<
    Betriebskostenabrechnung,
    'alteHeizkostenAusgewiesen' | 'klaerungsbedarf'
  > &
    Partial<Pick<Betriebskostenabrechnung, 'alteHeizkostenAusgewiesen' | 'klaerungsbedarf'>>

  // Alte Ausgabestände enthalten keine Klärungsliste und weisen den damaligen
  // separaten Heizkostenbetrag aus. Ergänzungen am gespeicherten JSON müssen
  // bestehende, bereits herausgegebene Dokumente nachdruckbar lassen.
  return {
    ...gespeichert,
    klaerungsbedarf: gespeichert.klaerungsbedarf ?? [],
    alteHeizkostenAusgewiesen:
      gespeichert.alteHeizkostenAusgewiesen ?? gespeichert.heizkostenCent !== null,
  }
}
