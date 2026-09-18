import { DatabaseSync } from 'node:sqlite'

import { Eingabefehler } from '../eingaben/pruefung.ts'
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

/**
 * Löscht eine Zeile, solange nichts darauf verweist. Was verweist, weiß allein
 * die Datenbank — ihre Fremdschlüssel kennen auch die Verweise späterer
 * Migrationen, eine hier gepflegte Liste veraltete genau dann, wenn sie gebraucht
 * würde. Ein Anstoß wird zum `Eingabefehler`.
 *
 * `vorher` löscht, was mit dem Gegenstand stirbt und kein Verweis ist; es läuft
 * im selben Zug und wird mit zurückgerollt, wenn der Gegenstand bleibt.
 */
export function loescheOhneVerweis(
  datenbank: DatabaseSync,
  tabelle: 'einheit' | 'eigentuemer' | 'mietverhaeltnis' | 'bankkonto',
  id: number,
  was: string,
  vorher?: string,
): void {
  datenbank.exec('BEGIN')
  try {
    if (vorher !== undefined) datenbank.prepare(vorher).run(id)
    const ergebnis = datenbank.prepare(`DELETE FROM ${tabelle} WHERE id = ?`).run(id)
    if (ergebnis.changes === 0) throw new Eingabefehler(`Unbekannt: ${was} ${id}`)
    datenbank.exec('COMMIT')
  } catch (fehler) {
    datenbank.exec('ROLLBACK')
    if (fehler instanceof Error && fehler.message.includes('FOREIGN KEY constraint failed')) {
      throw new Eingabefehler(
        `${was} ${id} ist nicht löschbar, weil noch etwas darauf verweist.`,
      )
    }
    throw fehler
  }
}
