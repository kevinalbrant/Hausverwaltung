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
  {
    version: 4,
    name: 'bankkonten-und-buchungen',
    sql: `
      CREATE TABLE bankkonto (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        bezeichnung TEXT NOT NULL,
        -- Der Zweck belegt die Umlagerelevanz einer neuen Buchung vor. Er ist
        -- ein Aufzählungswert, damit diese Vorbelegung eine Regel hat und nicht
        -- an einer Schreibweise hängt.
        zweck TEXT NOT NULL CHECK (zweck IN ('bewirtschaftung', 'erhaltungsruecklage'))
      );

      CREATE TABLE buchung (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        -- Der Tag des Zu- oder Abflusses als JJJJ-MM-TT. In dieser Form ordnet
        -- SQLite Text wie Datum, und ein Zeitraum ist ein Vergleich zweier
        -- Zeichenketten.
        datum TEXT NOT NULL,
        -- Ganzzahlig in Cent, Zufluss positiv und Abfluss negativ. Der
        -- Kontostand ist damit eine Summe und keine Fallunterscheidung.
        betrag_cent INTEGER NOT NULL,
        bankkonto_id INTEGER NOT NULL REFERENCES bankkonto (id),
        kostenart_id INTEGER NOT NULL REFERENCES kostenart (id),
        buchungstext TEXT NOT NULL,
        -- Ob die Buchung in die Verteilung auf die Einheiten eingeht. Am
        -- Datensatz gespeichert und nicht aus dem Kontozweck abgeleitet: die
        -- Vorbelegung wirkt beim Erfassen, ein späterer Wechsel des Zwecks
        -- ändert eine erfasste Buchung nicht.
        umlagerelevant INTEGER NOT NULL CHECK (umlagerelevant IN (0, 1))
      );

      CREATE INDEX buchung_datum ON buchung (datum);
    `,
  },
]
