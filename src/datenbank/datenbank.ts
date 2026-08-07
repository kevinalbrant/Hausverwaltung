import { DatabaseSync } from 'node:sqlite'

import { migrationen } from './migrationen.ts'

/**
 * Öffnet die SQLite-Datei und bringt ihr Schema auf den aktuellen Stand.
 *
 * `:memory:` ist als Pfad erlaubt und liefert eine Datenbank, die nur so lange
 * lebt wie die Verbindung — das ist der Regelfall im Test.
 */
export function oeffneDatenbank(pfad: string): DatabaseSync {
  const datenbank = new DatabaseSync(pfad)
  datenbank.exec('PRAGMA foreign_keys = ON')
  migriere(datenbank)
  return datenbank
}

function migriere(datenbank: DatabaseSync): void {
  datenbank.exec('CREATE TABLE IF NOT EXISTS schema_migrationen (version INTEGER PRIMARY KEY, name TEXT NOT NULL, ausgefuehrt_am TEXT NOT NULL)')

  const angewendet = new Set(
    datenbank
      .prepare('SELECT version FROM schema_migrationen')
      .all()
      .map((zeile) => Number(zeile['version'])),
  )

  for (const migration of migrationen) {
    if (angewendet.has(migration.version)) continue

    datenbank.exec('BEGIN')
    try {
      datenbank.exec(migration.sql)
      datenbank
        .prepare('INSERT INTO schema_migrationen (version, name, ausgefuehrt_am) VALUES (?, ?, ?)')
        .run(migration.version, migration.name, new Date().toISOString())
      datenbank.exec('COMMIT')
    } catch (fehler) {
      datenbank.exec('ROLLBACK')
      throw new Error(`Migration ${migration.version} (${migration.name}) fehlgeschlagen`, { cause: fehler })
    }
  }
}
