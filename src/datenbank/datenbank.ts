import { DatabaseSync } from 'node:sqlite'

import { migrationen as alleMigrationen, type Migration } from './migrationen.ts'

/**
 * Öffnet die SQLite-Datei und bringt ihr Schema auf den aktuellen Stand.
 *
 * `:memory:` ist als Pfad erlaubt und liefert eine Datenbank, die nur so lange
 * lebt wie die Verbindung — das ist der Regelfall im Test.
 *
 * `migrationen` ist nur deshalb ein Parameter, damit ein Test einen künftigen
 * Schema-Schritt vorwegnehmen kann; im Betrieb gilt immer die vollständige Liste.
 */
export function oeffneDatenbank(
  pfad: string,
  migrationen: readonly Migration[] = alleMigrationen,
): DatabaseSync {
  const datenbank = new DatabaseSync(pfad)
  datenbank.exec('PRAGMA foreign_keys = ON')
  migriere(datenbank, migrationen)
  return datenbank
}

function migriere(datenbank: DatabaseSync, migrationen: readonly Migration[]): void {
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
