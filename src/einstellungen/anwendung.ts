import type { DatabaseSync } from 'node:sqlite'

import { oeffneDatenbank } from '../datenbank/datenbank.ts'
import { Eingabefehler } from '../eingaben/pruefung.ts'

/** Oberflächeneinstellung, getrennt von Gemeinschafts- und Vermietungsfachlichkeit. */
export type Anwendungseinstellungen = {
  vermietungsbereichAktiv(): boolean
  vermietungsbereichAktivSetzen(aktiviert: boolean): void
}

/** Öffnet die dauerhaft in der gemeinsamen Datenbank gespeicherten Oberflächeinstellungen. */
export function anwendungseinstellungenAnwendung(
  datenbankpfad: string,
): Anwendungseinstellungen & { schliessen(): void } {
  const datenbank: DatabaseSync = oeffneDatenbank(datenbankpfad)

  return {
    vermietungsbereichAktiv: () => {
      const zeile = datenbank
        .prepare('SELECT vermietungsbereich_aktiv FROM anwendungseinstellungen WHERE id = 1')
        .get()
      if (zeile === undefined) throw new Error('Die Oberflächeneinstellung fehlt im Datenbestand.')
      return Number(zeile['vermietungsbereich_aktiv']) === 1
    },
    vermietungsbereichAktivSetzen: (aktiviert) => {
      if (typeof aktiviert !== 'boolean') {
        throw new Eingabefehler('Vermietungsbereich: aktiviert muss Ja oder Nein sein.')
      }
      const ergebnis = datenbank
        .prepare('UPDATE anwendungseinstellungen SET vermietungsbereich_aktiv = ? WHERE id = 1')
        .run(aktiviert ? 1 : 0)
      if (ergebnis.changes === 0) throw new Error('Die Oberflächeneinstellung fehlt im Datenbestand.')
    },
    schliessen: () => datenbank.close(),
  }
}
