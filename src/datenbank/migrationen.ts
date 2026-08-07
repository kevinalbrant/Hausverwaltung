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
  {
    version: 2,
    name: 'einheiten-und-eigentuemer',
    sql: `
      -- 1000 ist der übliche Gesamtwert der Miteigentumsanteile und deshalb die
      -- Vorbelegung. Er ist Vergleichsmaßstab, keine Regel: eine abweichende
      -- Summe wird ausgewiesen, nicht verhindert.
      ALTER TABLE gemeinschaft ADD COLUMN miteigentumsanteile_gesamt INTEGER NOT NULL DEFAULT 1000;

      CREATE TABLE eigentuemer (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL,
        strasse TEXT NOT NULL,
        plz TEXT NOT NULL,
        ort TEXT NOT NULL
      );

      CREATE TABLE einheit (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        bezeichnung TEXT NOT NULL,
        miteigentumsanteil INTEGER NOT NULL,
        wohnflaeche_quadratdezimeter INTEGER NOT NULL,
        eigentuemer_id INTEGER NOT NULL REFERENCES eigentuemer (id)
      );
    `,
  },
  {
    version: 3,
    name: 'kostenarten',
    sql: `
      CREATE TABLE kostenart (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        bezeichnung TEXT NOT NULL UNIQUE,
        -- Ob ein vermietender Eigentümer diese Kosten an seinen Mieter
        -- weitergeben darf. Der Betriebskostenkatalog belegt das Merkmal beim
        -- Anlegen vor; gespeichert wird die Entscheidung der verwaltenden
        -- Person, nicht der Katalogeintrag.
        umlagefaehig INTEGER NOT NULL CHECK (umlagefaehig IN (0, 1))
      );
    `,
  },
]
