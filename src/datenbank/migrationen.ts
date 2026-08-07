/**
 * Versionierte Schema-Migrationen.
 *
 * Eine Migration wird nach ihrer Veröffentlichung nie mehr geändert und nie
 * entfernt — sonst wären bestehende Datenbanken entwertet. Eine Schema-Änderung
 * ist immer eine zusätzliche Migration mit der nächsten Version.
 */
export type Migration = {
  readonly version: number
  readonly name: string
  readonly sql: string
}

export const migrationen: readonly Migration[] = [
  {
    version: 1,
    name: 'gemeinschaft-stammdaten',
    sql: `
      CREATE TABLE gemeinschaft (
        id INTEGER PRIMARY KEY CHECK (id = 1),
        name TEXT NOT NULL,
        strasse TEXT NOT NULL,
        plz TEXT NOT NULL,
        ort TEXT NOT NULL,
        kreditinstitut TEXT NOT NULL,
        iban TEXT NOT NULL,
        bic TEXT NOT NULL
      );
    `,
  },
]
