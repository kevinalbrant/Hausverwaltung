import type { DatabaseSync } from 'node:sqlite'

import { oeffneDatenbank } from '../datenbank/datenbank.ts'

/**
 * Eine Eingabe erfüllt nicht die Form, die die Anwendung erwartet. Die Prüfung
 * gehört hierher und nicht in die HTTP-Schicht, die nichts entscheidet.
 */
export class Eingabefehler extends Error {}

export type Anschrift = {
  readonly strasse: string
  readonly plz: string
  readonly ort: string
}

export type Bankverbindung = {
  readonly kreditinstitut: string
  readonly iban: string
  readonly bic: string
}

export type GemeinschaftStammdaten = {
  readonly name: string
  readonly anschrift: Anschrift
  readonly bankverbindung: Bankverbindung
}

/**
 * Die Anwendungsschnittstelle des Kontexts Gemeinschaft (Seam A).
 *
 * Sie ist der einzige Einstieg in die Fachlichkeit: Tests und die HTTP-Schicht
 * sprechen ausschließlich hierüber. Wer sie benutzt, kennt weder Tabellen noch
 * SQL.
 */
export type GemeinschaftAnwendung = {
  /** Legt die Stammdaten der einen Gemeinschaft an oder ändert sie. */
  stammdatenPflegen(stammdaten: GemeinschaftStammdaten): void
  /** Die Stammdaten der Gemeinschaft, oder `null`, solange nichts erfasst ist. */
  stammdaten(): GemeinschaftStammdaten | null
  schliessen(): void
}

/**
 * Öffnet die Anwendung auf der SQLite-Datei unter `datenbankpfad` und bringt
 * deren Schema auf den aktuellen Stand. `:memory:` ist erlaubt.
 */
export function gemeinschaftAnwendung(datenbankpfad: string): GemeinschaftAnwendung {
  const datenbank: DatabaseSync = oeffneDatenbank(datenbankpfad)

  return {
    stammdatenPflegen(stammdaten) {
      pruefeStammdaten(stammdaten)
      datenbank
        .prepare(
          `INSERT INTO gemeinschaft (id, name, strasse, plz, ort, kreditinstitut, iban, bic)
           VALUES (1, ?, ?, ?, ?, ?, ?, ?)
           ON CONFLICT (id) DO UPDATE SET
             name = excluded.name,
             strasse = excluded.strasse,
             plz = excluded.plz,
             ort = excluded.ort,
             kreditinstitut = excluded.kreditinstitut,
             iban = excluded.iban,
             bic = excluded.bic`,
        )
        .run(
          stammdaten.name,
          stammdaten.anschrift.strasse,
          stammdaten.anschrift.plz,
          stammdaten.anschrift.ort,
          stammdaten.bankverbindung.kreditinstitut,
          stammdaten.bankverbindung.iban,
          stammdaten.bankverbindung.bic,
        )
    },

    stammdaten() {
      const zeile = datenbank
        .prepare(
          'SELECT name, strasse, plz, ort, kreditinstitut, iban, bic FROM gemeinschaft WHERE id = 1',
        )
        .get()
      if (zeile === undefined) return null

      return {
        name: String(zeile['name']),
        anschrift: {
          strasse: String(zeile['strasse']),
          plz: String(zeile['plz']),
          ort: String(zeile['ort']),
        },
        bankverbindung: {
          kreditinstitut: String(zeile['kreditinstitut']),
          iban: String(zeile['iban']),
          bic: String(zeile['bic']),
        },
      }
    },

    schliessen() {
      datenbank.close()
    },
  }
}

/**
 * Prüft nur die Form, nicht den Inhalt: welche Angaben fachlich zwingend sind,
 * entscheidet die verwaltende Person beim Ausfüllen — ein leeres Feld ist
 * erlaubt, ein fehlendes Feld ist ein Fehler des Aufrufers.
 */
function pruefeStammdaten(stammdaten: GemeinschaftStammdaten): void {
  const felder: ReadonlyArray<[string, unknown]> = [
    ['name', stammdaten?.name],
    ['anschrift.strasse', stammdaten?.anschrift?.strasse],
    ['anschrift.plz', stammdaten?.anschrift?.plz],
    ['anschrift.ort', stammdaten?.anschrift?.ort],
    ['bankverbindung.kreditinstitut', stammdaten?.bankverbindung?.kreditinstitut],
    ['bankverbindung.iban', stammdaten?.bankverbindung?.iban],
    ['bankverbindung.bic', stammdaten?.bankverbindung?.bic],
  ]

  const fehlend = felder.filter(([, wert]) => typeof wert !== 'string').map(([feld]) => feld)
  if (fehlend.length > 0) {
    throw new Eingabefehler(`Stammdaten unvollständig: ${fehlend.join(', ')}`)
  }
}
